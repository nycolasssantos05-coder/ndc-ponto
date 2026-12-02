-- =====================================================================
-- NDC Ponto · base de dados
-- Colar TUDO no Supabase → SQL Editor → New query → Run.
-- Pode ser executado mais de uma vez sem estragar nada.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Tabelas ---------------------------------------------------

create table if not exists public.settings (
  id               int primary key default 1 check (id = 1),
  company_name     text not null default 'NDC',
  company_sub      text not null default 'Nycolas de Castro Unipessoal',
  sched_in         time(0) not null default '08:00',
  sched_lunch_out  time(0) not null default '12:00',
  sched_lunch_in   time(0) not null default '13:00',
  sched_out        time(0) not null default '17:00',
  updated_at       timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.employees (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  auth_id     uuid unique references auth.users(id) on delete set null,
  name        text not null default '',
  role        text not null default 'func' check (role in ('admin','func')),
  job         text not null default '',
  birth       date,
  phone       text not null default '',
  color       text not null default '#2C6F67',
  photo_path  text,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- valor à hora: só os administradores conseguem ler esta tabela
create table if not exists public.rates (
  employee_id uuid primary key references public.employees(id) on delete cascade,
  hourly      numeric(8,2) not null default 0
);

create table if not exists public.obras (
  id         bigint generated always as identity primary key,
  name       text not null unique,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Funções de apoio (quem sou eu, sou admin?) ---------------

create or replace function public.my_employee_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.employees where auth_id = auth.uid() and active
$$;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.employees where auth_id = auth.uid() and active)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.employees where auth_id = auth.uid() and active and role = 'admin')
$$;

create or replace function public.lisbon_today() returns date
language sql stable as $$ select (now() at time zone 'Europe/Lisbon')::date $$;

-- ---------- Restantes tabelas -----------------------------------------

create table if not exists public.punches (
  id          bigint generated always as identity primary key,
  employee_id uuid not null references public.employees(id) on delete cascade,
  day         date not null,
  type        smallint not null check (type between 0 and 3), -- 0 entrada, 1 saída almoço, 2 volta, 3 saída
  at          time(0) not null,
  obra        text not null,
  photo_path  text,
  edited_by   uuid references public.employees(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (employee_id, day, type)
);
create index if not exists punches_day_idx on public.punches (day);

create table if not exists public.events (
  id         bigint generated always as identity primary key,
  day        date not null,
  at         time(0),
  title      text not null,
  kind       text not null default 'reuniao' check (kind in ('reuniao','evento','feriado')),
  place      text not null default '',
  created_by uuid default public.my_employee_id() references public.employees(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.notices (
  id         bigint generated always as identity primary key,
  kind       text not null default 'aviso' check (kind in ('reclamacao','evento','aviso')),
  title      text not null,
  body       text not null,
  author_id  uuid default public.my_employee_id() references public.employees(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.notice_reads (
  notice_id   bigint not null references public.notices(id) on delete cascade,
  employee_id uuid not null default public.my_employee_id() references public.employees(id) on delete cascade,
  read_at     timestamptz not null default now(),
  primary key (notice_id, employee_id)
);

create table if not exists public.messages (
  id          bigint generated always as identity primary key,
  channel     text not null default 'geral' check (channel in ('geral','direcao')),
  employee_id uuid default public.my_employee_id() references public.employees(id) on delete set null,
  body        text not null check (char_length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index if not exists messages_created_idx on public.messages (created_at desc);

create table if not exists public.congrats (
  target_id uuid not null references public.employees(id) on delete cascade,
  from_id   uuid not null default public.my_employee_id() references public.employees(id) on delete cascade,
  day       date not null default public.lisbon_today(),
  primary key (target_id, from_id, day)
);

-- ---------- Primeiro acesso: o funcionário liga a conta ao código ----

create or replace function public.claim_employee(p_code text, p_name text, p_birth date)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'Sem sessão iniciada'; end if;
  select id into v from public.employees where auth_id = auth.uid();
  if v is not null then return v; end if;
  update public.employees
     set auth_id = auth.uid(),
         name  = case when coalesce(trim(p_name), '') <> '' then trim(p_name) else name end,
         birth = coalesce(p_birth, birth)
   where upper(code) = upper(trim(p_code)) and auth_id is null and active
  returning id into v;
  if v is null then raise exception 'Código inválido ou já utilizado'; end if;
  return v;
end $$;

create or replace function public.set_my_photo(p_path text) returns void
language sql security definer set search_path = public as $$
  update public.employees set photo_path = p_path where auth_id = auth.uid()
$$;

revoke execute on function public.claim_employee(text, text, date) from anon, public;
revoke execute on function public.set_my_photo(text) from anon, public;
grant execute on function public.claim_employee(text, text, date) to authenticated;
grant execute on function public.set_my_photo(text) to authenticated;

-- ---------- Ponto: hora e dia vêm SEMPRE do servidor ------------------
-- O funcionário não consegue escolher a hora. Só o admin, ao corrigir
-- ou ao acrescentar um registo em falta, envia dia e hora.

create or replace function public.punch_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
declare me uuid := public.my_employee_id(); nxt int;
begin
  if me is null then raise exception 'Sem permissão'; end if;

  if public.is_admin() and new.day is not null and new.at is not null and new.employee_id is not null then
    new.edited_by := me;               -- registo manual feito pelo admin
    return new;
  end if;

  new.employee_id := me;
  new.day := public.lisbon_today();
  new.at  := date_trunc('minute', now() at time zone 'Europe/Lisbon')::time(0);
  select min(t) into nxt from generate_series(0, 3) t
   where not exists (select 1 from public.punches p where p.employee_id = me and p.day = new.day and p.type = t);
  if nxt is null then raise exception 'Os 4 registos de hoje já estão feitos'; end if;
  new.type := nxt;
  new.edited_by := null;
  return new;
end $$;

drop trigger if exists punches_before_insert on public.punches;
create trigger punches_before_insert before insert on public.punches
  for each row execute function public.punch_defaults();

-- ---------- Segurança (Row Level Security) ----------------------------

alter table public.settings     enable row level security;
alter table public.employees    enable row level security;
alter table public.rates        enable row level security;
alter table public.obras        enable row level security;
alter table public.punches      enable row level security;
alter table public.events       enable row level security;
alter table public.notices      enable row level security;
alter table public.notice_reads enable row level security;
alter table public.messages     enable row level security;
alter table public.congrats     enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
           and tablename in ('settings','employees','rates','obras','punches','events','notices','notice_reads','messages','congrats')
  loop execute format('drop policy %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

create policy settings_read  on public.settings for select to authenticated using (public.is_member());
create policy settings_write on public.settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy employees_read  on public.employees for select to authenticated using (public.is_member());
create policy employees_ins   on public.employees for insert to authenticated with check (public.is_admin());
create policy employees_upd   on public.employees for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy employees_del   on public.employees for delete to authenticated using (public.is_admin());

create policy rates_admin on public.rates for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy obras_read  on public.obras for select to authenticated using (public.is_member());
create policy obras_ins   on public.obras for insert to authenticated with check (public.is_member());
create policy obras_upd   on public.obras for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy obras_del   on public.obras for delete to authenticated using (public.is_admin());

-- cada um vê os seus registos; o admin vê tudo; todos veem quem está em obra HOJE
create policy punches_read on public.punches for select to authenticated using (
  public.is_admin() or employee_id = public.my_employee_id()
  or (day = public.lisbon_today() and public.is_member()));
create policy punches_ins on public.punches for insert to authenticated with check (
  public.is_admin() or employee_id = public.my_employee_id());
create policy punches_upd on public.punches for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy punches_del on public.punches for delete to authenticated using (public.is_admin());

create policy events_read  on public.events for select to authenticated using (public.is_member());
create policy events_write on public.events for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy notices_read  on public.notices for select to authenticated using (public.is_member());
create policy notices_write on public.notices for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy reads_read on public.notice_reads for select to authenticated using (public.is_admin() or employee_id = public.my_employee_id());
create policy reads_ins  on public.notice_reads for insert to authenticated with check (employee_id = public.my_employee_id());

create policy messages_read on public.messages for select to authenticated using (public.is_member());
create policy messages_ins  on public.messages for insert to authenticated with check (public.is_member() and employee_id = public.my_employee_id());
create policy messages_del  on public.messages for delete to authenticated using (public.is_admin());

create policy congrats_read on public.congrats for select to authenticated using (public.is_member());
create policy congrats_ins  on public.congrats for insert to authenticated with check (from_id = public.my_employee_id());

-- ---------- Fotos (Storage) -------------------------------------------
-- 'ponto'    → fotos das batidas, privadas (o próprio e os admins)
-- 'avatares' → fotos de perfil, visíveis a quem tem o link

insert into storage.buckets (id, name, public) values ('ponto', 'ponto', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('avatares', 'avatares', true) on conflict (id) do nothing;

drop policy if exists ndc_ponto_upload   on storage.objects;
drop policy if exists ndc_ponto_read     on storage.objects;
drop policy if exists ndc_ponto_delete   on storage.objects;
drop policy if exists ndc_avatar_upload  on storage.objects;
drop policy if exists ndc_avatar_delete  on storage.objects;

create policy ndc_ponto_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'ponto' and (storage.foldername(name))[1] = public.my_employee_id()::text);
create policy ndc_ponto_read on storage.objects for select to authenticated
  using (bucket_id = 'ponto' and (public.is_admin() or (storage.foldername(name))[1] = public.my_employee_id()::text));
create policy ndc_ponto_delete on storage.objects for delete to authenticated
  using (bucket_id = 'ponto' and public.is_admin());
create policy ndc_avatar_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and (public.is_admin() or (storage.foldername(name))[1] = public.my_employee_id()::text));
create policy ndc_avatar_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and public.is_admin());

-- ---------- Tempo real (chat, avisos e batidas aparecem na hora) ------

do $$ begin
  begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.punches;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.notices;  exception when duplicate_object then null; end;
end $$;

-- ---------- Dados iniciais --------------------------------------------
-- O primeiro administrador. No primeiro acesso use o código NDC-ADMIN.

insert into public.employees (code, name, role, job, phone, color)
values ('NDC-ADMIN', 'Nycolas de Castro', 'admin', 'Gerente', '927 093 332', '#0F3D3A')
on conflict (code) do nothing;

insert into public.obras (name) values ('Canas - Mealhada') on conflict (name) do nothing;
