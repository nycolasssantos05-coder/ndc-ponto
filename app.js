/* NDC Ponto · app ligada ao Supabase */
{
const CFG = window.NDC_CONFIG || {};
const CONFIGURED = !!(CFG.url && CFG.anonKey && !/COLE_AQUI/.test(CFG.url + CFG.anonKey));
const sb = CONFIGURED ? window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
const EMAIL_DOMAIN = (CFG.emailDomain || 'ndcponto.app').replace(/^@/, '');
const LOGO = 'icone.png';

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const hm = t => t ? String(t).slice(0, 5) : '';
const toMin = t => { if (!t) return null; const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const fmtH = m => { m = Math.max(0, Math.round(m)); return Math.floor(m / 60) + 'h' + pad(m % 60); };
const eur = v => (Math.round(v * 100) / 100).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const TYPES = ['Entrada', 'Saída p/ almoço', 'Volta do almoço', 'Saída'];
const SCH_KEYS = ['sched_in', 'sched_lunch_out', 'sched_lunch_in', 'sched_out'];
const longDate = s => { const d = parseD(s); return WD[d.getDay()] + ', ' + d.getDate() + ' de ' + MES[d.getMonth()]; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const codeEmail = c => String(c).trim().toLowerCase().replace(/[^a-z0-9]/g, '') + '@' + EMAIL_DOMAIN;
const COLORS = ['#3E6A8A', '#6E5A8C', '#A0702E', '#8C3B4A', '#2C6F67', '#5C6B3A', '#6C151E', '#0F3D3A'];
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

const HOLIDAYS = [
  ['2026-12-01', 'Restauração da Independência'], ['2026-12-08', 'Imaculada Conceição'], ['2026-12-25', 'Natal'],
  ['2027-01-01', 'Ano Novo'], ['2027-02-09', 'Carnaval (tolerância)'], ['2027-03-26', 'Sexta-feira Santa'], ['2027-03-28', 'Páscoa'],
  ['2027-04-25', 'Dia da Liberdade'], ['2027-05-01', 'Dia do Trabalhador'], ['2027-05-27', 'Corpo de Deus'], ['2027-06-10', 'Dia de Portugal'],
  ['2027-08-15', 'Assunção de Nossa Senhora'], ['2027-10-05', 'Implantação da República'], ['2027-11-01', 'Dia de Todos os Santos'],
  ['2027-12-01', 'Restauração da Independência'], ['2027-12-08', 'Imaculada Conceição'], ['2027-12-25', 'Natal'], ['2028-01-01', 'Ano Novo']
];

const ICON = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
  pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  mega: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1Z"/><path d="M17 9a4 4 0 0 1 0 6M7 14l1.5 5h2.5L10 15"/>',
  cake: '<path d="M4 21h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2Z"/><path d="M4 16c2 1.2 4 1.2 6 0s4-1.2 6 0 3 1.2 4 0M12 8v4M12 4.5c.8.8.8 2 0 2.5-.8-.5-.8-1.7 0-2.5Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  build: '<path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'
};
const ic = (n, extra = '') => `<svg class="i" viewBox="0 0 24 24" ${extra} aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- estado ---------- */
let me = null, tab = 'dia', busy = false;
let sub = { rep: 'mes', chat: 'geral', cal: null, calSel: today(), team: '' };
const D = { settings: null, emps: [], obras: [], events: [], notices: [], reads: [], msgs: [], todayP: [], congrats: [], rates: {} };
const rangeCache = new Map();
let live = [];  // notificações recebidas nesta sessão
let rtChannel = null;

const E = id => D.emps.find(e => e.id === id);
const isAdmin = () => me && me.role === 'admin';
const initials = n => String(n || '?').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const photoUrl = p => p ? sb.storage.from('avatares').getPublicUrl(p).data.publicUrl : null;
const av = (u, cls = '') => { const url = photoUrl(u.photo_path); return `<div class="av ${cls}" style="background-color:${esc(u.color || '#2C6F67')};${url ? `background-image:url('${esc(url)}')` : ''}" aria-hidden="true">${url ? '' : esc(initials(u.name))}</div>`; };
const isBday = (u, ds = today()) => u.birth && u.birth.slice(5) === ds.slice(5);
const age = u => { if (!u.birth) return null; const t = parseD(today()), b = parseD(u.birth); let a = t.getFullYear() - b.getFullYear(); if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--; return a; };
const sched = () => { const s = D.settings || {}; return SCH_KEYS.map(k => hm(s[k])); };
const todaysBdays = () => D.emps.filter(u => isBday(u));
const myTodayP = () => D.todayP.filter(p => p.employee_id === me.id).sort((a, b) => a.type - b.type);
const unreadNotices = () => D.notices.filter(n => !D.reads.some(r => r.notice_id === n.id && r.employee_id === me.id));

function minutesOf(list, ds) {
  const p = {}; list.forEach(x => p[x.type] = toMin(x.at));
  const live = ds === today() ? new Date().getHours() * 60 + new Date().getMinutes() : null;
  let m = 0;
  if (p[0] != null) { const end = p[1] ?? p[3] ?? live; if (end != null) m += Math.max(0, end - p[0]); }
  if (p[2] != null) { const end = p[3] ?? live; if (end != null) m += Math.max(0, end - p[2]); }
  return m;
}
function range(kind) {
  const t = parseD(today()); let a, b = new Date(t);
  if (kind === 'semana') { a = new Date(t); a.setDate(t.getDate() - ((t.getDay() + 6) % 7)); }
  else if (kind === 'mes') a = new Date(t.getFullYear(), t.getMonth(), 1);
  else { a = new Date(t.getFullYear(), t.getMonth() - 1, 1); b = new Date(t.getFullYear(), t.getMonth(), 0); }
  return [ymd(a), ymd(b)];
}
async function punchesIn([a, b], empId) {
  const key = a + '|' + b + '|' + (empId || 'all');
  if (rangeCache.has(key)) return rangeCache.get(key);
  let q = sb.from('punches').select('*').gte('day', a).lte('day', b).order('day', { ascending: false }).order('type');
  if (empId) q = q.eq('employee_id', empId);
  const { data, error } = await q.limit(5000);
  if (error) throw error;
  rangeCache.set(key, data);
  return data;
}
function daysOf(list, empId) {
  const by = {};
  list.filter(p => p.employee_id === empId).forEach(p => (by[p.day] = by[p.day] || []).push(p));
  return Object.keys(by).sort().reverse().map(d => { const ps = by[d].sort((a, b) => a.type - b.type); return { date: d, punches: ps, min: minutesOf(ps, d), obras: [...new Set(ps.map(p => p.obra))] }; });
}
function obraSplit(days) { const o = {}; days.forEach(d => { const share = d.min / (d.obras.length || 1); d.obras.forEach(x => o[x] = (o[x] || 0) + share); }); return Object.entries(o).sort((a, b) => b[1] - a[1]); }
const rateOf = id => Number(D.rates[id] || 0);

/* ---------- dados ---------- */
async function loadAll() {
  const t = today();
  const res = await Promise.all([
    sb.from('settings').select('*').eq('id', 1).maybeSingle(),
    sb.from('employees').select('*').eq('active', true).order('name'),
    sb.from('obras').select('*').eq('active', true).order('name'),
    sb.from('events').select('*').gte('day', addDays(t, -90)).order('day'),
    sb.from('notices').select('*').order('created_at', { ascending: false }).limit(40),
    sb.from('notice_reads').select('notice_id,employee_id'),
    sb.from('messages').select('*').order('created_at', { ascending: false }).limit(300),
    sb.from('punches').select('*').eq('day', t),
    sb.from('congrats').select('*').eq('day', t),
    me.role === 'admin' ? sb.from('rates').select('*') : Promise.resolve({ data: [] })
  ]);
  const err = res.find(r => r.error); if (err) throw err.error;
  [D.settings, D.emps, D.obras, D.events, D.notices, D.reads, D.msgs, D.todayP, D.congrats] = res.slice(0, 9).map(r => r.data || []);
  D.msgs.reverse();
  D.rates = {}; (res[9].data || []).forEach(r => D.rates[r.employee_id] = r.hourly);
  me = D.emps.find(e => e.id === me.id) || me;
  rangeCache.clear();
}
async function refreshToday() {
  const { data } = await sb.from('punches').select('*').eq('day', today());
  if (data) D.todayP = data;
  rangeCache.clear();
}
function subscribe() {
  if (rtChannel) sb.removeChannel(rtChannel);
  rtChannel = sb.channel('ndc-live')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, p => {
      if (D.msgs.some(m => m.id === p.new.id)) return;
      D.msgs.push(p.new);
      if (p.new.employee_id !== me.id) { const u = E(p.new.employee_id); pushLive({ ic: 'chat', tone: 'g', title: `${u ? u.name.split(' ')[0] : 'Alguém'} no chat`, text: p.new.body.slice(0, 80), act: 'go:chat' }); }
      if (tab === 'chat') render();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'punches' }, p => {
      const n = p.new;
      rangeCache.clear();
      if (p.eventType === 'INSERT' && n.day === today() && !D.todayP.some(x => x.id === n.id)) {
        D.todayP.push(n);
        if (isAdmin() && n.employee_id !== me.id) { const u = E(n.employee_id); pushLive({ ic: 'clock', tone: 'g', title: `${u ? u.name.split(' ')[0] : 'Funcionário'} registou ${TYPES[n.type].toLowerCase()} às ${hm(n.at)}`, text: n.obra, act: 'emp:' + n.employee_id }, true); }
      } else refreshToday();
      if (['dia', 'equipa', 'rel'].includes(tab)) render();
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notices' }, p => {
      if (D.notices.some(x => x.id === p.new.id)) return;
      D.notices.unshift(p.new);
      if (p.new.author_id !== me.id) pushLive({ ic: 'mega', tone: p.new.kind === 'reclamacao' ? 'r' : 'g', title: 'Novo aviso: ' + p.new.title, text: 'Toque para ler', act: 'go:avisos' }, true);
      render();
    })
    .subscribe();
}
function pushLive(n, system) {
  n.id = 'l' + Date.now() + Math.random();
  live.unshift(n); live = live.slice(0, 30);
  toast(n.title);
  if (system && document.hidden && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    navigator.serviceWorker.ready.then(r => r.showNotification(n.title, { body: n.text || '', icon: 'icone-app.png', badge: 'icone.png', tag: n.id })).catch(() => { });
  }
  if (me) render();
}

/* ---------- arranque ---------- */
async function boot() {
  splash();
  if (!CONFIGURED) { $('#app').innerHTML = setupView(); return; }
  const { data } = await sb.auth.getSession();
  if (data.session) await enter(data.session.user.id);
  else render();
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') { me = null; if (rtChannel) sb.removeChannel(rtChannel); render(); } });
}
async function enter(authId, firstTime) {
  const { data, error } = await sb.from('employees').select('*').eq('auth_id', authId).eq('active', true).maybeSingle();
  if (error || !data) { await sb.auth.signOut(); loginMsg = 'Esta conta não está ligada a nenhum funcionário ativo. Fale com o administrador.'; me = null; render(); return; }
  me = data;
  try { await loadAll(); } catch (e) { toast('Não foi possível carregar os dados. Verifique a internet.'); }
  subscribe();
  tab = 'dia'; render();
  const q = [];
  if (isBday(me)) q.push(openBdaySelf);
  todaysBdays().filter(u => u.id !== me.id && !D.congrats.some(c => c.target_id === u.id && c.from_id === me.id)).forEach(u => q.push(() => openBdayOther(u)));
  if (unreadNotices().length) q.push(openNoticesModal);
  if (firstTime) q.unshift(() => sheet('Bem-vindo', `<div class="bday"><img src="${LOGO}" alt="" style="width:72px;border-radius:18px"><h2 style="font-size:22px">Conta ativada, ${esc(me.name.split(' ')[0])}!</h2><p class="muted" style="margin:0">A partir de agora entra com o código <b class="mono">${esc(me.code)}</b> e a senha que escolheu.</p><p class="muted" style="margin:0">Dica: adicione a app ao ecrã principal do telemóvel para a abrir como uma app normal.</p><button class="btn pri block" data-close>Começar</button></div>`, { center: true }));
  runQueue(q);
}

/* ---------- render ---------- */
function render() {
  const app = $('#app');
  if (!CONFIGURED) { app.innerHTML = setupView(); return; }
  if (!me) { app.innerHTML = loginView(); bindLogin(); return; }
  const unread = notifs().filter(n => !(store.get('ndc-read-' + me.id) || []).includes(n.id)).length;
  const tabs = [['dia', 'Dia', 'clock'], ['rel', 'Relatório', 'chart'], ['equipa', 'Painel', 'users'], ['agenda', 'Agenda', 'cal'], ['chat', 'Chat', 'chat'], ['mais', 'Mais', 'more']];
  const moreDot = unreadNotices().length > 0 || todaysBdays().length > 0;
  const keepScroll = $('#main') ? $('#main').scrollTop : 0;
  const s = D.settings || { company_name: 'NDC', company_sub: '' };
  app.innerHTML = `
  <header class="top">
    <img src="${LOGO}" alt="">
    <div class="brand"><b>${esc(String(s.company_name).replace(/\.$/, ''))}<i>.</i></b><small>${esc(s.company_sub)}</small></div>
    <button class="ibtn" data-act="notifs" aria-label="Notificações">${ic('bell')}${unread ? `<span class="dot">${unread}</span>` : ''}</button>
    <button class="ibtn" data-act="profile" aria-label="O meu perfil" style="padding:0;overflow:hidden">${av(me, 'sm')}</button>
  </header>
  <main id="main">${view()}</main>
  <nav class="tabs">${tabs.map(([k, l, i]) => `<button class="${tab === k || (k === 'mais' && ['avisos', 'aniv', 'gestao'].includes(tab)) ? 'on' : ''}" data-tab="${k}">${ic(i)}${l}${k === 'mais' && moreDot ? '<span class="dot"></span>' : ''}</button>`).join('')}</nav>`;
  const m = $('#main');
  if (tab === 'chat') m.scrollTop = m.scrollHeight; else m.scrollTop = keepScroll;
  if (tab === 'rel') fillReport();
}
function view() {
  return ({ dia: dayView, rel: reportShell, equipa: teamView, agenda: agendaView, chat: chatView, mais: moreView, avisos: noticesView, aniv: bdayView, gestao: adminView }[tab] || dayView)();
}

/* ---------- configuração em falta ---------- */
function setupView() {
  return `<div id="login"><div class="lg-head"><img src="${LOGO}" alt=""><div><h1>NDC Ponto</h1><span class="muted">Falta ligar ao servidor</span></div></div>
  <div class="card"><p style="margin:0">Abra o ficheiro <b class="mono">config.js</b> e cole o <b>Project URL</b> e a chave <b>anon public</b> do seu projeto Supabase. Depois volte a publicar a app.</p></div></div>`;
}

/* ---------- entrar / primeiro acesso ---------- */
let loginMode = 'entrar', loginMsg = '';
function loginView() {
  const first = loginMode === 'primeiro';
  return `<div id="login">
    <div class="lg-head"><img src="${LOGO}" alt=""><div><h1>NDC Ponto</h1><span class="muted">Nycolas de Castro Unipessoal</span></div></div>
    <div class="seg"><button class="${!first ? 'on' : ''}" data-mode="entrar">Entrar</button><button class="${first ? 'on' : ''}" data-mode="primeiro">Primeiro acesso</button></div>
    <form id="loginF" class="card" style="display:flex;flex-direction:column;gap:12px" novalidate>
      ${first ? '<p class="muted" style="margin:0">Use o código que recebeu do administrador e escolha a sua senha.</p>' : ''}
      <label class="f">Código de acesso<input class="inp mono" id="lgCode" autocomplete="username" autocapitalize="characters" placeholder="Ex.: NDC-4821" required></label>
      ${first ? `<label class="f">Nome completo<input class="inp" id="lgName" autocomplete="name" required></label>
      <label class="f">Data de nascimento<input class="inp" type="date" id="lgBirth" required></label>` : ''}
      <label class="f">${first ? 'Escolha uma senha (mínimo 6)' : 'Senha'}<input class="inp" type="password" id="lgPass" autocomplete="${first ? 'new-password' : 'current-password'}" required minlength="6"></label>
      ${first ? `<label class="f">Repita a senha<input class="inp" type="password" id="lgPass2" autocomplete="new-password" required></label>
      <div class="row"><div id="lgAv" class="av" style="background-color:var(--green)">${ic('camera')}</div><label class="btn sm" style="position:relative;overflow:hidden">${ic('camera')} Foto de perfil (opcional)<input type="file" accept="image/*" id="lgPhoto" style="position:absolute;inset:0;opacity:0"></label></div>` : ''}
      ${loginMsg ? `<div class="banner r" role="alert">${ic('x')}<div><p style="margin:0;color:inherit">${esc(loginMsg)}</p></div></div>` : ''}
      <button class="btn pri block" id="lgBtn">${first ? 'Ativar a minha conta' : 'Entrar'}</button>
    </form>
    <p class="proto">${first ? 'Já ativou a conta? Use “Entrar”.' : 'Esqueceu a senha? Peça um novo código ao administrador.'}</p>
  </div>`;
}
let lgPhoto = null;
function bindLogin() {
  const ph = $('#lgPhoto'); if (ph) ph.onchange = e => { const f = e.target.files[0]; if (f) shrink(f, 360).then(b => { lgPhoto = b; $('#lgAv').style.backgroundImage = `url(${URL.createObjectURL(b)})`; $('#lgAv').style.backgroundSize = 'cover'; $('#lgAv').innerHTML = ''; }); };
}
async function doLogin() {
  if (busy) return;
  const code = $('#lgCode').value.trim(), pass = $('#lgPass').value;
  loginMsg = '';
  if (!code || !pass) { loginMsg = 'Preencha o código e a senha.'; render(); return; }
  const btn = $('#lgBtn'); busy = true; btn.disabled = true; btn.textContent = 'A entrar…';
  try {
    if (loginMode === 'entrar') {
      const { data, error } = await sb.auth.signInWithPassword({ email: codeEmail(code), password: pass });
      if (error) throw new Error(/invalid/i.test(error.message) ? 'Código ou senha errados.' : error.message);
      await enter(data.user.id);
    } else {
      const name = $('#lgName').value.trim(), birth = $('#lgBirth').value, pass2 = $('#lgPass2').value;
      if (!name || !birth) throw new Error('Preencha o nome completo e a data de nascimento.');
      if (pass.length < 6) throw new Error('A senha tem de ter pelo menos 6 caracteres.');
      if (pass !== pass2) throw new Error('As duas senhas não são iguais.');
      let { data, error } = await sb.auth.signUp({ email: codeEmail(code), password: pass });
      if (error && /already|registered|exists/i.test(error.message)) {
        const r = await sb.auth.signInWithPassword({ email: codeEmail(code), password: pass });
        if (r.error) throw new Error('Este código já foi ativado. Use “Entrar” ou peça um novo código ao administrador.');
        data = r.data;
      } else if (error) throw new Error(/email.*invalid|invalid.*email/i.test(error.message) ? 'O servidor recusou o formato do login. O administrador tem de mudar “emailDomain” no ficheiro config.js (ver guia).' : error.message);
      if (!data.session) throw new Error('A conta foi criada mas precisa de confirmação por email. O administrador tem de desligar “Confirm email” no Supabase.');
      const c = await sb.rpc('claim_employee', { p_code: code, p_name: name, p_birth: birth });
      if (c.error) { await sb.auth.signOut(); throw new Error(/inválido|utilizado/i.test(c.error.message) ? 'Código inválido ou já utilizado.' : c.error.message); }
      if (lgPhoto) {
        const path = `${c.data}/perfil-${Date.now()}.jpg`;
        const up = await sb.storage.from('avatares').upload(path, lgPhoto, { contentType: 'image/jpeg' });
        if (!up.error) await sb.rpc('set_my_photo', { p_path: path });
      }
      await enter(data.user.id, true);
    }
  } catch (e) { loginMsg = e.message || 'Não foi possível entrar.'; render(); }
  finally { busy = false; }
}

let queue = []; function runQueue(q) { queue = q; next(); }
function next() { const f = queue.shift(); if (f) f(); }

/* ---------- Dia ---------- */
function dayView() {
  const ps = myTodayP(), done = new Set(ps.map(p => p.type));
  const nextType = [0, 1, 2, 3].find(t => !done.has(t));
  const m = minutesOf(ps, today()); const sch = sched(); const d = new Date();
  const late = ps.find(p => p.type === 0) && toMin(ps.find(p => p.type === 0).at) > toMin(sch[0]) + 5;
  const hol = HOLIDAYS.find(h => h[0] === today()) || D.events.find(e => e.day === today() && e.kind === 'feriado');
  const evToday = eventsOn(today()).filter(e => e.kind !== 'aniv');
  const bd = todaysBdays(); const un = unreadNotices();
  return `
  ${bd.length ? `<div class="banner o">${ic('cake')}<div><b>${bd.some(u => u.id === me.id) ? 'Hoje é o seu dia!' : bd.map(u => esc(u.name.split(' ')[0])).join(', ') + ' faz anos hoje'}</b><p>${bd.some(u => u.id === me.id) ? 'Parabéns da parte de toda a equipa.' : 'Deixe-lhe uma mensagem no chat.'}</p></div></div>` : ''}
  ${un.length ? `<button class="banner r" data-act="go:avisos" style="border:0;text-align:left">${ic('mega')}<div><b>${un.length} aviso${un.length > 1 ? 's' : ''} da direção por ler</b><p>${esc(un[0].title)}</p></div></button>` : ''}
  <div class="clock">
    <div class="eyebrow" style="color:rgba(245,218,191,.75)">Olá, ${esc(me.name.split(' ')[0])}</div>
    <div class="t" id="clockT">${pad(d.getHours())}:${pad(d.getMinutes())}<span style="font-size:20px;opacity:.7">:${pad(d.getSeconds())}</span></div>
    <div class="d">${cap(longDate(today()))}</div>
    <div class="st"><span>Hoje: ${fmtH(m)}</span><span>Horário ${sch[0]}–${sch[3]}</span>${ps.length ? `<span>${ic('pin', 'style="width:13px;height:13px;vertical-align:-2px"')} ${esc(ps[ps.length - 1].obra)}</span>` : ''}</div>
  </div>
  ${hol ? `<div class="banner g">${ic('cal')}<div><b>${esc(hol[1] || hol.title)}</b><p>Dia de folga ou feriado.</p></div></div>` : ''}
  ${nextType !== undefined ? `<button class="punch-btn" data-act="punch">
      <div class="ic">${ic('camera')}</div>
      <div class="grow"><small>Próximo registo · previsto ${sch[nextType]}</small><b>Registar ${TYPES[nextType].toLowerCase()}</b><small>Foto + obra onde está</small></div>${ic('chev')}
    </button>` : `<div class="banner g">${ic('check')}<div><b>Dia concluído</b><p>Os 4 registos de hoje estão feitos. Total ${fmtH(m)}.</p></div></div>`}
  <div class="card">
    <div class="sec-title"><h2>Registos de hoje</h2>${late ? '<span class="chip a">Entrada com atraso</span>' : ''}</div>
    <div class="steps">${TYPES.map((t, i) => { const p = ps.find(x => x.type === i); return `
      <div class="step ${p ? 'done' : (i === nextType ? 'next' : '')}">
        <div class="n">${p ? ic('check', 'style="width:16px;height:16px"') : i + 1}</div>
        <div class="grow"><div style="font-weight:600">${t}</div><small class="muted">${p ? `<span class="mono">${hm(p.at)}</span> · ${esc(p.obra)}` : 'Previsto ' + sch[i]}</small></div>
        ${p && p.photo_path ? `<button class="ph" data-photo="${esc(p.photo_path)}" aria-label="Ver foto">${ic('camera')}</button>` : ''}
      </div>`; }).join('')}</div>
  </div>
  ${evToday.length ? `<div class="card"><div class="eyebrow">Hoje na agenda</div>${evToday.map(evRow).join('')}</div>` : ''}`;
}
setInterval(() => { const el = $('#clockT'); if (el) { const d = new Date(); el.innerHTML = `${pad(d.getHours())}:${pad(d.getMinutes())}<span style="font-size:20px;opacity:.7">:${pad(d.getSeconds())}</span>`; } }, 1000);

function openPunch() {
  const done = new Set(myTodayP().map(p => p.type)); const type = [0, 1, 2, 3].find(t => !done.has(t)); if (type === undefined) return;
  const lastObra = myTodayP().slice(-1)[0]?.obra || store.get('ndc-obra-' + me.id) || '';
  let photo = null;
  sheet(`Registar ${TYPES[type].toLowerCase()}`, `
    <label class="camera" id="cam"><input type="file" accept="image/*" capture="environment" id="camIn" aria-label="Tirar foto"><div id="camTxt">${ic('camera', 'style="width:34px;height:34px"')}<br><b>Tirar foto no local</b><br><small>Obrigatório para registar</small></div></label>
    <label class="f">Obra onde está
      <input class="inp" id="obraIn" list="obrasList" placeholder="Ex.: Canas - Mealhada" value="${esc(lastObra)}" autocomplete="off">
      <datalist id="obrasList">${D.obras.map(o => `<option value="${esc(o.name)}">`).join('')}</datalist>
    </label>
    <div class="chips" id="obraChips">${D.obras.map(o => `<button type="button" class="${o.name === lastObra ? 'on' : ''}" data-o="${esc(o.name)}">${esc(o.name)}</button>`).join('')}</div>
    <div class="row muted" style="font-size:13px">${ic('clock')} A hora é registada pelo servidor no momento em que confirmar.</div>
    <button class="btn org block" id="confirmPunch" disabled>${ic('check')} Confirmar ${TYPES[type].toLowerCase()}</button>`);
  const upd = () => { $('#confirmPunch').disabled = !(photo && $('#obraIn').value.trim()); };
  $('#camIn').addEventListener('change', e => { const f = e.target.files[0]; if (f) shrink(f, 720).then(b => { photo = b; $('#cam').style.backgroundImage = `url(${URL.createObjectURL(b)})`; $('#camTxt').hidden = true; upd(); }); });
  $('#obraIn').addEventListener('input', () => { document.querySelectorAll('#obraChips button').forEach(b => b.classList.toggle('on', b.dataset.o === $('#obraIn').value)); upd(); });
  $('#obraChips').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('#obraIn').value = b.dataset.o; $('#obraIn').dispatchEvent(new Event('input')); };
  $('#confirmPunch').onclick = async () => {
    const btn = $('#confirmPunch'); btn.disabled = true; btn.textContent = 'A enviar…';
    const obra = $('#obraIn').value.trim();
    try {
      const path = `${me.id}/${today()}/${type}-${Date.now()}.jpg`;
      const up = await sb.storage.from('ponto').upload(path, photo, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      if (!D.obras.some(o => o.name.toLowerCase() === obra.toLowerCase())) {
        const r = await sb.from('obras').insert({ name: obra }).select().single();
        if (!r.error) D.obras.push(r.data);
      }
      const { data, error } = await sb.from('punches').insert({ obra, photo_path: path }).select().single();
      if (error) throw error;
      store.set('ndc-obra-' + me.id, obra);
      if (!D.todayP.some(x => x.id === data.id)) D.todayP.push(data);
      rangeCache.clear(); closeSheet(); render();
      toast(`${TYPES[data.type]} registada às ${hm(data.at)}`);
    } catch (e) { btn.disabled = false; btn.innerHTML = ic('check') + ' Tentar de novo'; toast(/4 registos/.test(e.message) ? 'Os 4 registos de hoje já estão feitos.' : 'Não foi possível registar. Verifique a internet e tente de novo.'); }
  };
}
function shrink(file, max) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(new Error('foto')), 'image/jpeg', .72); };
    img.onerror = () => rej(new Error('Não foi possível ler a foto'));
    img.src = url;
  });
}
async function showPhoto(path) {
  const { data, error } = await sb.storage.from('ponto').createSignedUrl(path, 600);
  if (error) { toast('Não foi possível abrir a foto.'); return; }
  sheet('Foto do registo', `<img src="${esc(data.signedUrl)}" alt="Foto do registo de ponto" style="width:100%;border-radius:14px">`, { center: true, stack: true });
}

/* ---------- Relatório ---------- */
function reportShell() {
  const r = range(sub.rep);
  const label = sub.rep === 'anterior' ? MES[parseD(r[0]).getMonth()] : (sub.rep === 'mes' ? MES[parseD(today()).getMonth()] : 'semana atual');
  return `<div class="sec-title"><h2>${isAdmin() ? 'Relatório geral' : 'O meu relatório'}</h2><span class="muted" style="text-transform:capitalize">${label}</span></div>
  <div class="seg">${[['semana', 'Esta semana'], ['mes', 'Este mês'], ['anterior', 'Mês anterior']].map(([k, l]) => `<button class="${sub.rep === k ? 'on' : ''}" data-rep="${k}">${l}</button>`).join('')}</div>
  <div id="repBody"><div class="empty">A carregar…</div></div>`;
}
async function fillReport() {
  const r = range(sub.rep); const want = sub.rep;
  let list; try { list = await punchesIn(r, isAdmin() ? null : me.id); } catch (e) { const b = $('#repBody'); if (b) b.innerHTML = '<div class="empty">Não foi possível carregar. Verifique a internet.</div>'; return; }
  const body = $('#repBody'); if (!body || tab !== 'rel' || sub.rep !== want) return;
  if (!isAdmin()) { body.innerHTML = personalReport(list, me.id, false); return; }
  const rows = D.emps.map(u => { const days = daysOf(list, u.id); const tot = days.reduce((s, d) => s + d.min, 0); const extra = days.reduce((s, d) => s + Math.max(0, d.min - 480), 0); return { u, days, tot, extra, pay: tot / 60 * rateOf(u.id) }; })
    .filter(x => x.days.length || (x.u.role !== 'admin' && x.u.auth_id)).sort((a, b) => a.u.name.localeCompare(b.u.name, 'pt'));
  const total = rows.reduce((s, x) => s + x.tot, 0), pay = rows.reduce((s, x) => s + x.pay, 0), max = Math.max(1, ...rows.map(x => x.tot));
  const split = obraSplit(rows.flatMap(x => x.days)); const smax = Math.max(1, ...split.map(s => s[1]));
  body.innerHTML = `
  <div class="kpis"><div class="kpi"><b>${fmtH(total)}</b><small>Horas da equipa</small></div><div class="kpi"><b>${eur(pay)}</b><small>A pagar</small></div><div class="kpi"><b>${fmtH(rows.reduce((s, x) => s + x.extra, 0))}</b><small>Horas extra</small></div></div>
  <div class="card"><div class="sec-title" style="margin-bottom:6px"><h2 style="font-size:17px">Por funcionário</h2><small class="muted">toque para ver detalhe</small></div>
  <div class="tblwrap"><table class="tbl"><thead><tr><th>Nome</th><th class="num">Dias</th><th class="num">Horas</th><th class="num">A pagar</th></tr></thead><tbody>
  ${rows.map(x => `<tr data-emp="${x.u.id}" style="cursor:pointer"><td><div class="row" style="gap:8px">${av(x.u, 'sm')}<div class="grow"><div style="font-weight:600">${esc(x.u.name || 'Por ativar')}</div><div class="bar" style="margin-top:4px"><i style="width:${x.tot / max * 100}%"></i></div></div></div></td><td class="num">${x.days.length}</td><td class="num">${fmtH(x.tot)}</td><td class="num">${rateOf(x.u.id) ? eur(x.pay) : '<span class="muted">sem valor</span>'}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Ainda não há funcionários.</td></tr>'}
  </tbody></table></div><p class="proto" style="text-align:left;margin:8px 0 0">Valores calculados com o valor à hora de cada funcionário (só visível para administradores).</p></div>
  <div class="card"><h2 style="font-size:17px;margin-bottom:10px">Horas por obra</h2>${split.map(([o, m]) => `<div style="margin-bottom:10px"><div class="row" style="font-size:13.5px"><span class="grow">${esc(o)}</span><b class="mono">${fmtH(m)}</b></div><div class="bar o" style="margin-top:4px"><i style="width:${m / smax * 100}%"></i></div></div>`).join('') || '<div class="empty">Sem registos neste período.</div>'}</div>`;
}
function personalReport(list, empId, editable) {
  const days = daysOf(list, empId); const tot = days.reduce((s, d) => s + d.min, 0); const extra = days.reduce((s, d) => s + Math.max(0, d.min - 480), 0);
  const split = obraSplit(days); const smax = Math.max(1, ...split.map(s => s[1]));
  const showPay = isAdmin() && rateOf(empId);
  return `<div class="kpis"><div class="kpi"><b>${fmtH(tot)}</b><small>Total</small></div><div class="kpi"><b>${days.length}</b><small>Dias</small></div><div class="kpi"><b>${showPay ? eur(tot / 60 * rateOf(empId)) : (extra ? fmtH(extra) : '0h00')}</b><small>${showPay ? 'A pagar' : 'Extra (&gt;8h)'}</small></div></div>
  <div class="card"><h2 style="font-size:17px;margin-bottom:10px">Obras</h2>${split.map(([o, m]) => `<div style="margin-bottom:10px"><div class="row" style="font-size:13.5px">${ic('pin', 'style="width:15px;height:15px;color:var(--orange)"')}<span class="grow">${esc(o)}</span><b class="mono">${fmtH(m)}</b></div><div class="bar o" style="margin-top:4px"><i style="width:${m / smax * 100}%"></i></div></div>`).join('') || '<div class="empty">Sem registos neste período.</div>'}</div>
  <div class="eyebrow">Dia a dia</div>
  <div class="list">${days.map(d => { const dd = parseD(d.date); return `<details class="daycard"><summary><div class="datebox"><b>${dd.getDate()}</b><small>${WD[dd.getDay()]}</small></div><div class="grow"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.obras.join(' · '))}</div><small class="muted mono">${d.punches.map(p => hm(p.at)).join(' · ')}</small></div><b class="mono">${fmtH(d.min)}</b></summary>
    <div class="body">${d.punches.map(p => `<div class="prow"><span class="muted">${TYPES[p.type]}</span>${editable ? `<div class="row" style="gap:6px"><input class="inp mono" type="time" value="${hm(p.at)}" data-ptime="${p.id}" style="padding:6px 8px;width:110px" aria-label="Hora"><input class="inp" value="${esc(p.obra)}" data-pobra="${p.id}" style="padding:6px 8px" aria-label="Obra">${p.photo_path ? `<button class="btn sm ghost" data-photo="${esc(p.photo_path)}" aria-label="Ver foto">${ic('camera')}</button>` : ''}</div>` : `<span><b class="mono">${hm(p.at)}</b> · ${esc(p.obra)} ${p.photo_path ? `<button class="chip g" data-photo="${esc(p.photo_path)}" style="cursor:pointer">ver foto</button>` : ''}${p.edited_by ? ' <span class="chip a">corrigido</span>' : ''}</span>`}</div>`).join('')}
    ${editable ? `<div class="row" style="justify-content:flex-end;gap:8px;flex-wrap:wrap"><button class="btn sm danger" data-delday="${empId}|${d.date}">${ic('trash')} Apagar dia</button><button class="btn sm pri" data-saveday="${empId}|${d.date}">${ic('check')} Guardar</button></div>` : ''}</div></details>`; }).join('') || '<div class="empty">Sem registos neste período.</div>'}</div>`;
}

/* ---------- Painel ---------- */
function teamView() {
  const q = sub.team.toLowerCase();
  const list = [...D.emps].sort((a, b) => a.name.localeCompare(b.name, 'pt')).filter(u => !q || u.name.toLowerCase().includes(q) || u.job.toLowerCase().includes(q));
  const tp = id => D.todayP.filter(p => p.employee_id === id).sort((a, b) => a.type - b.type);
  const working = D.emps.filter(u => { const p = tp(u.id); return p.length && !p.some(x => x.type === 3); }).length;
  return `<div class="sec-title"><h2>Painel de funcionários</h2><span class="muted">${D.emps.length} pessoas</span></div>
  <div class="row" style="gap:8px;flex-wrap:wrap"><span class="chip g">${working} a trabalhar agora</span><span class="chip">${D.emps.filter(u => tp(u.id).some(x => x.type === 3)).length} saíram</span><span class="chip a">${D.emps.filter(u => u.role !== 'admin' && !tp(u.id).length).length} sem registo hoje</span></div>
  <div class="search">${ic('search')}<input class="inp" id="teamQ" placeholder="Procurar nome ou função" value="${esc(sub.team)}"></div>
  <div class="list">${list.map(u => { const p = tp(u.id); const st = !p.length ? (u.role === 'admin' ? '' : '<span class="chip a">Sem registo</span>') : p.some(x => x.type === 3) ? '<span class="chip">Saiu ' + hm(p.find(x => x.type === 3).at) + '</span>' : '<span class="chip g">Em obra</span>';
    return `<button class="emp" data-emp="${u.id}">${av(u)}<div class="grow"><div class="nm">${esc(u.name || 'Por ativar')} ${isBday(u) ? ic('cake', 'style="width:15px;height:15px;color:var(--orange);vertical-align:-2px"') : ''}</div><small>${esc(u.job)}${p.length ? ' · ' + esc(p[p.length - 1].obra) : ''}${!u.auth_id ? ' · aguarda primeiro acesso' : ''}</small></div>${st}</button>`; }).join('')}</div>
  ${isAdmin() ? `<button class="btn pri block" data-act="newuser">${ic('plus')} Adicionar funcionário</button>` : ''}`;
}
async function openEmp(uid) {
  const u = E(uid); if (!u) return; let per = 'mes';
  sheet('Funcionário', '<div id="empBody" style="display:flex;flex-direction:column;gap:14px"></div>');
  const canSee = isAdmin() || uid === me.id;
  const draw = async () => {
    const box = $('#empBody'); if (!box) return;
    box.innerHTML = `
      <div class="row">${av(u, 'lg')}<div class="grow"><h2 style="font-size:22px">${esc(u.name || 'Por ativar')}</h2><div class="muted">${esc(u.job)}</div><div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">${u.role === 'admin' ? '<span class="chip g">Admin</span>' : ''}${u.birth ? `<span class="chip">${ic('cake', 'style="width:13px;height:13px"')} ${parseD(u.birth).getDate()} ${MES[parseD(u.birth).getMonth()].slice(0, 3)} · ${age(u)} anos</span>` : ''}${isAdmin() && rateOf(u.id) ? `<span class="chip o">${eur(rateOf(u.id))}/h</span>` : ''}</div></div></div>
      ${u.phone ? `<div class="row muted" style="font-size:14px">${ic('phone')}<span class="mono" style="user-select:all">${esc(u.phone)}</span></div>` : ''}
      ${isAdmin() ? `<button class="btn block" data-act="edituser:${uid}">${ic('edit')} Editar dados, foto, valor e acesso</button>` : ''}
      ${canSee ? `<div class="seg">${[['semana', 'Semana'], ['mes', 'Este mês'], ['anterior', 'Mês anterior']].map(([k, l]) => `<button class="${per === k ? 'on' : ''}" data-per="${k}">${l}</button>`).join('')}</div>
      ${isAdmin() ? `<div class="row" style="gap:8px"><span class="proto grow" style="text-align:left">Abra um dia para corrigir horas ou obra.</span><button class="btn sm" data-addpunch="${uid}">${ic('plus')} Registo em falta</button></div>` : ''}
      <div id="empRep"><div class="empty">A carregar…</div></div>` : '<div class="card muted">O relatório de horas de cada funcionário só é visível para a direção.</div>'}`;
    if (!canSee) return;
    try { const list = await punchesIn(range(per), uid); const r = $('#empRep'); if (r) r.innerHTML = personalReport(list, uid, isAdmin()); }
    catch (e) { const r = $('#empRep'); if (r) r.innerHTML = '<div class="empty">Não foi possível carregar.</div>'; }
  };
  draw();
  $('#empBody').addEventListener('click', async e => {
    const b = e.target.closest('[data-per]'); if (b) { per = b.dataset.per; draw(); return; }
    const ap = e.target.closest('[data-addpunch]'); if (ap) { openAddPunch(uid, draw); return; }
    const sv = e.target.closest('[data-saveday]'); if (sv) {
      const [id, d] = sv.dataset.saveday.split('|'); const list = await punchesIn(range(per), id);
      const changes = list.filter(p => p.day === d).map(p => { const t = document.querySelector(`[data-ptime="${p.id}"]`), o = document.querySelector(`[data-pobra="${p.id}"]`); const nt = t && t.value, no = o && o.value.trim(); return (nt && nt !== hm(p.at)) || (no && no !== p.obra) ? { id: p.id, at: nt || hm(p.at), obra: no || p.obra } : null; }).filter(Boolean);
      for (const c of changes) { const { error } = await sb.from('punches').update({ at: c.at, obra: c.obra, edited_by: me.id }).eq('id', c.id); if (error) { toast('Não foi possível guardar.'); return; } }
      rangeCache.clear(); await refreshToday(); draw(); toast(changes.length ? 'Registos corrigidos' : 'Nada para alterar'); return;
    }
    const dl = e.target.closest('[data-delday]'); if (dl) {
      if (!dl.dataset.armed) { dl.dataset.armed = 1; dl.innerHTML = ic('trash') + ' Toque de novo para apagar'; return; }
      const [id, d] = dl.dataset.delday.split('|'); const { error } = await sb.from('punches').delete().eq('employee_id', id).eq('day', d);
      if (error) { toast('Não foi possível apagar.'); return; } rangeCache.clear(); await refreshToday(); draw(); toast('Dia apagado');
    }
  });
}
function openAddPunch(uid, after) {
  const u = E(uid);
  sheet('Registo em falta', `<p class="muted" style="margin:0">${esc(u.name)} · fica marcado como corrigido pela direção.</p>
    <div class="grid2"><label class="f">Dia<input class="inp" type="date" id="apD" value="${today()}"></label><label class="f">Hora<input class="inp mono" type="time" id="apH" value="${sched()[0]}"></label></div>
    <label class="f">Tipo<select class="inp" id="apT">${TYPES.map((t, i) => `<option value="${i}">${t}</option>`).join('')}</select></label>
    <label class="f">Obra<input class="inp" id="apO" list="apL" value="${esc(D.obras[0]?.name || '')}"><datalist id="apL">${D.obras.map(o => `<option value="${esc(o.name)}">`).join('')}</datalist></label>
    <button class="btn pri block" id="apSave">${ic('check')} Guardar registo</button>`, { stack: true });
  $('#apSave').onclick = async () => {
    const row = { employee_id: uid, day: $('#apD').value, at: $('#apH').value, type: Number($('#apT').value), obra: $('#apO').value.trim() };
    if (!row.day || !row.at || !row.obra) { toast('Preencha dia, hora e obra'); return; }
    const { error } = await sb.from('punches').insert(row);
    if (error) { toast(/duplicate|unique/i.test(error.message) ? 'Já existe esse registo nesse dia. Corrija-o em vez de criar outro.' : 'Não foi possível guardar.'); return; }
    rangeCache.clear(); await refreshToday(); closeSheet(true, true); after(); toast('Registo acrescentado');
  };
}
function newCode() { return 'NDC-' + String(Math.floor(1000 + Math.random() * 9000)); }
function inviteText(u) { return `Olá${u.name ? ' ' + u.name.split(' ')[0] : ''}! O teu código de acesso à app NDC Ponto é ${u.code}. Abre ${location.origin}${location.pathname.replace(/index\.html$/, '')}, escolhe “Primeiro acesso”, coloca o código e cria a tua senha.`; }
function openUserEdit(uid) {
  const isNew = !uid;
  const u = isNew ? { name: '', role: 'func', job: '', birth: '', phone: '', color: COLORS[Math.floor(Math.random() * COLORS.length)], photo_path: null } : { ...E(uid) };
  let photo = null;
  sheet(isNew ? 'Novo funcionário' : 'Editar funcionário', `
    ${isNew ? '<p class="muted" style="margin:0">A app cria um código de acesso. Envie-o ao funcionário: ele entra em “Primeiro acesso” e escolhe a senha.</p>' : ''}
    <div class="row"><div id="pvAv">${av(u)}</div><label class="btn sm" style="position:relative;overflow:hidden">${ic('camera')} Mudar foto<input type="file" accept="image/*" id="uPh" style="position:absolute;inset:0;opacity:0"></label></div>
    <label class="f">Nome completo<input class="inp" id="uN" value="${esc(u.name)}" placeholder="Pode deixar o funcionário preencher"></label>
    <label class="f">Função<input class="inp" id="uJ" value="${esc(u.job)}" placeholder="Ex.: Pedreiro"></label>
    <div class="grid2"><label class="f">Data de nascimento<input class="inp" type="date" id="uB" value="${esc(u.birth || '')}"></label><label class="f">Telefone<input class="inp" id="uT" value="${esc(u.phone)}" inputmode="tel"></label></div>
    <div class="grid2"><label class="f">Valor à hora (€)<input class="inp mono" id="uV" type="number" min="0" step="0.5" value="${isNew ? '' : (rateOf(uid) || '')}" placeholder="0,00"></label>
    <label class="f">Perfil<select class="inp" id="uR" ${uid === me.id ? 'disabled' : ''}><option value="func" ${u.role !== 'admin' ? 'selected' : ''}>Funcionário</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Administrador</option></select></label></div>
    <button class="btn pri block" id="uSave">${ic('check')} ${isNew ? 'Criar e gerar código' : 'Guardar'}</button>
    ${!isNew ? `<div class="card" style="display:flex;flex-direction:column;gap:8px;background:var(--surface-2)"><div class="row"><div class="grow"><div class="eyebrow">Código de acesso</div><b class="mono" style="font-size:18px">${esc(u.code)}</b></div><span class="chip ${u.auth_id ? 'g' : 'a'}">${u.auth_id ? 'Conta ativa' : 'Por ativar'}</span></div>
      ${!u.auth_id ? `<button class="btn sm" data-copy="${esc(inviteText(u))}">${ic('copy')} Copiar mensagem com o código</button>` : ''}
      ${uid !== me.id ? `<button class="btn sm" id="uReset">${ic('key')} Gerar novo código (esqueceu a senha)</button>` : ''}</div>` : ''}
    ${!isNew && uid !== me.id ? `<button class="btn danger block" id="uDel">${ic('trash')} Desativar funcionário</button>` : ''}`, { stack: true });
  $('#uPh').onchange = e => { const f = e.target.files[0]; if (f) shrink(f, 360).then(b => { photo = b; $('#pvAv').innerHTML = `<div class="av" style="background-image:url(${URL.createObjectURL(b)})"></div>`; }); };
  $('#uSave').onclick = async () => {
    const btn = $('#uSave'); btn.disabled = true;
    const row = { name: $('#uN').value.trim(), job: $('#uJ').value.trim(), birth: $('#uB').value || null, phone: $('#uT').value.trim() };
    if (uid !== me.id) row.role = $('#uR').value;
    try {
      let saved;
      if (isNew) {
        let tries = 0, res;
        do { res = await sb.from('employees').insert({ ...row, color: u.color, code: newCode() }).select().single(); tries++; } while (res.error && /duplicate|unique/i.test(res.error.message) && tries < 5);
        if (res.error) throw res.error; saved = res.data;
      } else { const res = await sb.from('employees').update(row).eq('id', uid).select().single(); if (res.error) throw res.error; saved = res.data; }
      if (photo) { const path = `${saved.id}/perfil-${Date.now()}.jpg`; const up = await sb.storage.from('avatares').upload(path, photo, { contentType: 'image/jpeg' }); if (!up.error) { const r = await sb.from('employees').update({ photo_path: path }).eq('id', saved.id).select().single(); if (!r.error) saved = r.data; } }
      const v = parseFloat(String($('#uV').value).replace(',', '.'));
      if (!isNaN(v)) { await sb.from('rates').upsert({ employee_id: saved.id, hourly: v }); D.rates[saved.id] = v; }
      const i = D.emps.findIndex(x => x.id === saved.id); if (i >= 0) D.emps[i] = saved; else D.emps.push(saved);
      if (saved.id === me.id) me = saved;
      closeSheet(true, true); render();
      if (isNew) showInvite(saved); else toast('Dados atualizados');
    } catch (e) { btn.disabled = false; toast('Não foi possível guardar: ' + e.message); }
  };
  const rs = $('#uReset'); if (rs) rs.onclick = async function () {
    if (!this.dataset.armed) { this.dataset.armed = 1; this.innerHTML = ic('key') + ' Confirmar: o código antigo deixa de funcionar'; return; }
    const { data, error } = await sb.from('employees').update({ code: newCode(), auth_id: null }).eq('id', uid).select().single();
    if (error) { toast('Não foi possível gerar o código.'); return; }
    const i = D.emps.findIndex(x => x.id === uid); D.emps[i] = data; closeSheet(true, true); showInvite(data);
  };
  const dl = $('#uDel'); if (dl) dl.onclick = async function () {
    if (!this.dataset.armed) { this.dataset.armed = 1; this.innerHTML = ic('trash') + ' Confirmar: deixa de conseguir entrar'; return; }
    const { error } = await sb.from('employees').update({ active: false, auth_id: null }).eq('id', uid);
    if (error) { toast('Não foi possível desativar.'); return; }
    D.emps = D.emps.filter(x => x.id !== uid); closeSheet(); render(); toast('Funcionário desativado. Os registos antigos ficam guardados.');
  };
}
function showInvite(u) {
  const txt = inviteText(u);
  sheet('Código de acesso', `<div class="bday"><span class="eyebrow">Código de ${esc(u.name || 'novo funcionário')}</span><b class="mono" style="font-size:34px;letter-spacing:.04em">${esc(u.code)}</b>
    <div class="card" style="text-align:left;font-size:14px;width:100%">${esc(txt)}</div>
    <button class="btn org block" data-copy="${esc(txt)}">${ic('copy')} Copiar mensagem</button>
    <p class="muted" style="margin:0;font-size:13px">Cole a mensagem no WhatsApp do funcionário.</p>
    <button class="btn ghost block" data-close>Fechar</button></div>`, { center: true });
}

/* ---------- Agenda ---------- */
const KIND = { feriado: ['Feriado / folga', 'var(--red)'], reuniao: ['Reunião', 'var(--green)'], evento: ['Evento', 'var(--orange)'], aniv: ['Aniversário', 'var(--amber)'] };
function eventsOn(ds) {
  const out = [];
  HOLIDAYS.filter(h => h[0] === ds).forEach(h => out.push({ kind: 'feriado', title: h[1] }));
  D.events.filter(e => e.day === ds).forEach(e => out.push(e));
  D.emps.filter(u => isBday(u, ds)).forEach(u => out.push({ kind: 'aniv', title: 'Aniversário de ' + u.name }));
  return out;
}
const evRow = e => `<div class="ev"><span class="k" style="background:${KIND[e.kind][1]}"></span><div class="grow"><div style="font-weight:600">${esc(e.title)}</div><small class="muted">${KIND[e.kind][0]}${e.at ? ' · <span class="mono">' + hm(e.at) + '</span>' : ''}${e.place ? ' · ' + esc(e.place) : ''}</small></div>${isAdmin() && e.id ? `<button class="btn sm ghost" data-delev="${e.id}" aria-label="Apagar marcação">${ic('trash')}</button>` : ''}</div>`;
function agendaView() {
  const base = sub.cal || today().slice(0, 7); const [y, m] = base.split('-').map(Number);
  const first = new Date(y, m - 1, 1); const startPad = (first.getDay() + 6) % 7; const dim = new Date(y, m, 0).getDate();
  let cells = ''; for (let i = 0; i < startPad; i++) cells += '<span></span>';
  const all = [];
  for (let d = 1; d <= dim; d++) {
    const ds = `${y}-${pad(m)}-${pad(d)}`; const ev = eventsOn(ds); ev.forEach(e => all.push({ ...e, ds }));
    const hol = ev.some(e => e.kind === 'feriado'); const wk = [0, 6].includes(new Date(y, m - 1, d).getDay());
    cells += `<button class="${ds === today() ? 'today' : ''} ${ds === sub.calSel ? 'sel' : ''} ${hol ? 'hol' : ''} ${wk && !hol ? 'x' : ''}" data-day="${ds}" aria-label="${d}">${d}<span class="dots">${ev.slice(0, 3).map(e => `<i style="background:${KIND[e.kind][1]}"></i>`).join('')}</span></button>`;
  }
  const sel = eventsOn(sub.calSel);
  return `<div class="sec-title"><h2>Agenda</h2>${isAdmin() ? `<button class="btn sm pri" data-act="newevent">${ic('plus')} Marcar</button>` : ''}</div>
  <div class="card">
    <div class="row" style="margin-bottom:10px"><button class="ibtn" data-cal="-1" aria-label="Mês anterior">${ic('left')}</button><h3 class="grow" style="text-align:center;text-transform:capitalize;font-size:18px">${MES[m - 1]} ${y}</h3><button class="ibtn" data-cal="1" aria-label="Mês seguinte">${ic('chev')}</button></div>
    <div class="cal">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(h => `<span class="h">${h}</span>`).join('')}${cells}</div>
    <div class="legend" style="margin-top:10px">${Object.values(KIND).map(([l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>
  </div>
  <div class="card"><div style="font-weight:600;color:var(--muted)">${longDate(sub.calSel)}</div>${sel.length ? sel.map(evRow).join('') : '<div class="muted" style="padding:8px 0">Nada marcado neste dia.</div>'}</div>
  <div class="card"><h2 style="font-size:17px">Este mês</h2>${all.length ? all.map(e => `<div class="ev"><span class="k" style="background:${KIND[e.kind][1]}"></span><div class="datebox"><b>${parseD(e.ds).getDate()}</b><small>${WD[parseD(e.ds).getDay()]}</small></div><div class="grow"><div style="font-weight:600">${esc(e.title)}</div><small class="muted">${KIND[e.kind][0]}${e.at ? ' · ' + hm(e.at) : ''}${e.place ? ' · ' + esc(e.place) : ''}</small></div></div>`).join('') : '<div class="muted" style="padding:8px 0">Sem feriados nem marcações.</div>'}</div>`;
}
function openNewEvent() {
  let kind = 'reuniao';
  sheet('Marcar na agenda', `
    <label class="f">Título<input class="inp" id="eT" placeholder="Ex.: Reunião de obra"></label>
    <div class="seg" id="eK"><button class="on" data-k="reuniao">Reunião</button><button data-k="evento">Evento</button><button data-k="feriado">Folga</button></div>
    <div class="grid2"><label class="f">Data<input class="inp" type="date" id="eD" value="${sub.calSel}"></label><label class="f">Hora<input class="inp" type="time" id="eH" value="08:00"></label></div>
    <label class="f">Local<input class="inp" id="eL" placeholder="Ex.: Escritório" list="eLL"><datalist id="eLL">${D.obras.map(o => `<option value="${esc(o.name)}">`).join('')}</datalist></label>
    <label class="row" style="gap:8px;font-size:14px"><input type="checkbox" id="eN" checked> Publicar também no mural de avisos</label>
    <button class="btn pri block" id="eSave">${ic('check')} Guardar marcação</button>`);
  $('#eK').onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; document.querySelectorAll('#eK button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#eSave').onclick = async () => {
    const t = $('#eT').value.trim(); if (!t) { $('#eT').focus(); toast('Escreva um título'); return; }
    const row = { day: $('#eD').value, at: $('#eH').value || null, title: t, kind, place: $('#eL').value.trim() };
    const { data, error } = await sb.from('events').insert(row).select().single();
    if (error) { toast('Não foi possível guardar.'); return; }
    D.events.push(data);
    if ($('#eN').checked) { const r = await sb.from('notices').insert({ kind: 'evento', title: t, body: `${longDate(row.day)}${row.at ? ' às ' + row.at : ''}${row.place ? ' — ' + row.place : ''}.` }).select().single(); if (!r.error) { D.notices.unshift(r.data); await markRead([r.data.id]); } }
    sub.calSel = row.day; sub.cal = row.day.slice(0, 7); closeSheet(); render(); toast('Marcado na agenda');
  };
}

/* ---------- Chat ---------- */
function chatView() {
  const msgs = D.msgs.filter(m => m.channel === sub.chat); let last = '';
  return `<div class="seg"><button class="${sub.chat === 'geral' ? 'on' : ''}" data-ch="geral">Geral · todos</button><button class="${sub.chat === 'direcao' ? 'on' : ''}" data-ch="direcao">Direção</button></div>
  <div class="msgs">${msgs.map(x => {
    const u = E(x.employee_id) || { name: 'Ex-funcionário', color: '#888' }; const dt = new Date(x.created_at); const day = ymd(dt);
    const sep = day !== last ? `<div class="proto" style="margin:4px 0">${day === today() ? 'Hoje' : longDate(day)}</div>` : ''; last = day;
    return sep + `<div class="msg ${x.employee_id === me.id ? 'me' : ''}">${x.employee_id === me.id ? '' : av(u, 'sm')}<div class="bub"><div class="who2">${esc(u.name)}${u.role === 'admin' ? ' · Direção' : ''}</div>${esc(x.body)}<time>${pad(dt.getHours())}:${pad(dt.getMinutes())}</time></div></div>`;
  }).join('') || '<div class="empty">Ainda sem mensagens.</div>'}</div>
  <form class="compose" id="chatF"><input class="inp" id="chatIn" placeholder="Escrever mensagem…" autocomplete="off" aria-label="Mensagem" maxlength="2000"><button class="btn pri" aria-label="Enviar">${ic('send')}</button></form>`;
}
async function postChat(channel, body) {
  const { data, error } = await sb.from('messages').insert({ channel, body }).select().single();
  if (error) { toast('Mensagem não enviada. Verifique a internet.'); return false; }
  if (!D.msgs.some(m => m.id === data.id)) D.msgs.push(data);
  return true;
}

/* ---------- Mais / Avisos / Aniversários / Gestão ---------- */
function moreView() {
  const nb = unreadNotices().length, bd = todaysBdays().length;
  const canNotify = 'Notification' in window && Notification.permission !== 'granted';
  return `<div class="sec-title"><h2>Mais</h2></div>
  <div class="menu">
    <button data-tab="avisos"><span class="ic" style="background:var(--red-soft);color:var(--red)">${ic('mega')}</span><span class="grow">Mural de avisos<small>Reclamações e eventos especiais da direção</small></span>${nb ? `<span class="chip r">${nb} novo${nb > 1 ? 's' : ''}</span>` : ''}</button>
    <button data-tab="aniv"><span class="ic" style="background:var(--orange-soft);color:var(--orange-ink)">${ic('cake')}</span><span class="grow">Aniversariantes<small>Quem faz anos hoje e nos próximos dias</small></span>${bd ? `<span class="chip o">${bd} hoje</span>` : ''}</button>
    ${isAdmin() ? `<button data-tab="gestao"><span class="ic" style="background:var(--green-soft);color:var(--green-ink)">${ic('gear')}</span><span class="grow">Gestão<small>Empresa, horários, funcionários, valores e obras</small></span></button>` : ''}
    ${canNotify ? `<button data-act="notifyon"><span class="ic" style="background:var(--surface-2)">${ic('bell')}</span><span class="grow">Ativar alertas neste telemóvel<small>Avisos e batidas de ponto enquanto a app está aberta</small></span></button>` : ''}
    <button data-act="logout"><span class="ic" style="background:var(--surface-2)">${ic('logout')}</span><span class="grow">Sair<small>Sessão: ${esc(me.name)} · ${esc(me.code)}</small></span></button>
  </div>
  <p class="proto">Para instalar: no iPhone, Safari → Partilhar → “Adicionar ao ecrã principal”. No Android, Chrome → menu → “Instalar app”.</p>`;
}
function noticeCard(n) {
  const a = E(n.author_id); const lab = { reclamacao: ['Reclamação', 'r'], evento: ['Evento especial', 'o'], aviso: ['Aviso', 'g'] }[n.kind];
  const readers = D.reads.filter(r => r.notice_id === n.id && r.employee_id !== n.author_id).length;
  return `<article class="notice ${n.kind}"><div class="row" style="gap:8px"><span class="chip ${lab[1]}">${lab[0]}</span><small class="muted grow">${longDate(ymd(new Date(n.created_at)))}</small>${isAdmin() ? `<button class="btn sm ghost" data-delnotice="${n.id}" aria-label="Apagar aviso">${ic('trash')}</button>` : ''}</div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p><small class="muted">${a ? esc(a.name) : ''}${isAdmin() ? ` · lido por ${readers} de ${Math.max(0, D.emps.length - 1)}` : ''}</small></article>`;
}
async function markRead(ids) {
  ids = ids.filter(id => !D.reads.some(r => r.notice_id === id && r.employee_id === me.id)); if (!ids.length) return;
  ids.forEach(id => D.reads.push({ notice_id: id, employee_id: me.id }));
  await sb.from('notice_reads').upsert(ids.map(id => ({ notice_id: id, employee_id: me.id })), { onConflict: 'notice_id,employee_id', ignoreDuplicates: true });
}
function noticesView() {
  const un = unreadNotices().map(n => n.id); if (un.length) markRead(un);
  return `<div class="sec-title"><h2>Mural de avisos</h2>${isAdmin() ? `<button class="btn sm org" data-act="newnotice">${ic('plus')} Escrever</button>` : ''}</div>
  <p class="muted" style="margin:0">Tudo o que a direção publica aqui aparece a cada funcionário assim que abre a app.</p>
  ${D.notices.map(noticeCard).join('') || '<div class="empty">Sem avisos publicados.</div>'}`;
}
function openNewNotice() {
  let kind = 'reclamacao';
  sheet('Publicar no mural', `
    <div class="seg" id="nK"><button class="on" data-k="reclamacao">Reclamação</button><button data-k="evento">Evento</button><button data-k="aviso">Aviso geral</button></div>
    <label class="f">Título<input class="inp" id="nT" placeholder="Ex.: Uso obrigatório de capacete"></label>
    <label class="f">Mensagem<textarea class="inp" id="nX" placeholder="Escreva o que todos devem ler ao entrar na app"></textarea></label>
    <button class="btn org block" id="nSave">${ic('mega')} Publicar para todos</button>`);
  $('#nK').onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; document.querySelectorAll('#nK button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#nSave').onclick = async () => {
    const t = $('#nT').value.trim(), x = $('#nX').value.trim(); if (!t || !x) { toast('Preencha título e mensagem'); return; }
    const { data, error } = await sb.from('notices').insert({ kind, title: t, body: x }).select().single();
    if (error) { toast('Não foi possível publicar.'); return; }
    if (!D.notices.some(n => n.id === data.id)) D.notices.unshift(data); await markRead([data.id]);
    closeSheet(); tab = 'avisos'; render(); toast('Publicado · todos vão ver ao entrar');
  };
}
function bdayView() {
  const t = parseD(today());
  const nextList = D.emps.filter(u => u.birth && !isBday(u)).map(u => { const b = parseD(u.birth); const n = new Date(t.getFullYear(), b.getMonth(), b.getDate()); if (n < t) n.setFullYear(t.getFullYear() + 1); return { u, n, days: Math.round((n - t) / 864e5) }; }).sort((a, b) => a.days - b.days);
  return `<div class="sec-title"><h2>Aniversariantes</h2></div>
  ${todaysBdays().map(u => { const sent = D.congrats.filter(c => c.target_id === u.id).map(c => c.from_id); return `<div class="card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;background:linear-gradient(180deg,var(--orange-soft),var(--surface))">
    <div class="eyebrow" style="color:var(--orange-ink)">Faz anos hoje</div>${av(u, 'lg')}<h2 style="font-size:22px">${esc(u.name)}</h2><span class="muted">${age(u)} anos · ${esc(u.job)}</span>
    ${u.id === me.id ? `<div class="banner g" style="width:100%">${ic('cake')}<div><b>Parabéns!</b><p>${sent.length} colega${sent.length !== 1 ? 's' : ''} já lhe deu os parabéns.</p></div></div>` :
      sent.includes(me.id) ? `<span class="chip g">${ic('check', 'style="width:14px;height:14px"')} Já deu os parabéns</span>` : `<button class="btn org" data-act="congrats:${u.id}">${ic('cake')} Dar os parabéns</button>`}
    <small class="muted">${sent.map(id => E(id)?.name.split(' ')[0]).filter(Boolean).map(esc).join(', ')}</small></div>`; }).join('') || '<div class="card muted">Hoje ninguém faz anos.</div>'}
  <div class="card"><h2 style="font-size:17px;margin-bottom:6px">Próximos</h2>${nextList.map(x => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">${av(x.u, 'sm')}<div class="grow"><div style="font-weight:600">${esc(x.u.name)}</div><small class="muted">${x.n.getDate()} de ${MES[x.n.getMonth()]}</small></div><span class="chip">${x.days === 1 ? 'amanhã' : 'em ' + x.days + ' dias'}</span></div>`).join('') || '<div class="muted">Sem datas registadas.</div>'}</div>`;
}
function adminView() {
  if (!isAdmin()) return '<div class="empty">Só para administradores.</div>';
  const s = D.settings || {};
  return `<div class="sec-title"><h2>Gestão</h2><span class="chip g">Admin</span></div>
  <div class="card" style="display:flex;flex-direction:column;gap:10px"><h3 style="font-size:16px">Empresa</h3>
    <label class="f">Nome<input class="inp" id="cN" value="${esc(s.company_name)}"></label>
    <label class="f">Subtítulo<input class="inp" id="cS" value="${esc(s.company_sub)}"></label></div>
  <div class="card" style="display:flex;flex-direction:column;gap:10px"><h3 style="font-size:16px">Horário de trabalho</h3>
    <div class="grid2">${SCH_KEYS.map((k, i) => `<label class="f">${TYPES[i]}<input class="inp mono" type="time" data-sch="${k}" value="${hm(s[k])}"></label>`).join('')}</div>
    <small class="muted">Usado para mostrar o horário previsto e marcar atrasos.</small></div>
  <button class="btn pri block" data-act="savecompany">${ic('check')} Guardar empresa e horário</button>
  <div class="card"><div class="sec-title" style="margin-bottom:8px"><h3 style="font-size:16px">Funcionários</h3><button class="btn sm" data-act="newuser">${ic('plus')} Novo</button></div>
    ${[...D.emps].sort((a, b) => a.name.localeCompare(b.name, 'pt')).map(u => `<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)">${av(u, 'sm')}<div class="grow"><div style="font-weight:600">${esc(u.name || 'Por ativar')}</div><small class="muted"><span class="mono">${esc(u.code)}</span> · ${esc(u.job || '—')}${u.role === 'admin' ? ' · admin' : ''}${rateOf(u.id) ? ' · ' + eur(rateOf(u.id)) + '/h' : ''}${u.auth_id ? '' : ' · por ativar'}</small></div><button class="btn sm ghost" data-act="edituser:${u.id}" aria-label="Editar">${ic('edit')}</button></div>`).join('')}</div>
  <div class="card"><div class="sec-title" style="margin-bottom:8px"><h3 style="font-size:16px">Obras</h3></div>
    ${D.obras.map(o => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)">${ic('build')}<span class="grow">${esc(o.name)}</span><button class="btn sm ghost" data-delobra="${o.id}" aria-label="Arquivar obra">${ic('trash')}</button></div>`).join('') || '<div class="muted">Sem obras.</div>'}
    <form class="row" id="obraF" style="margin-top:10px"><input class="inp" id="obraNew" placeholder="Nova obra, ex.: Mealhada - Moradia"><button class="btn sm pri" aria-label="Adicionar obra">${ic('plus')}</button></form></div>
  <div class="grid2"><button class="btn" data-act="newnotice">${ic('mega')} Novo aviso</button><button class="btn" data-act="newevent">${ic('cal')} Marcar evento</button></div>`;
}

/* ---------- janelas ---------- */
function sheet(title, html, { center = false, onClose, stack = false } = {}) {
  if (!stack) closeSheet(true);
  const sc = document.createElement('div'); sc.className = 'scrim show' + (center ? ' center' : ''); sc.dataset.sheet = '1';
  sc.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sh"><h2>${esc(title)}</h2><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></div><div class="sb">${html}</div></div>`;
  sc._onClose = onClose;
  sc.addEventListener('click', e => { if (e.target === sc || e.target.closest('[data-close]')) { e.stopPropagation(); closeSheet(false, true); } });
  $('#shell').appendChild(sc);
}
function closeSheet(silent, topOnly) {
  const all = [...document.querySelectorAll('[data-sheet]')]; if (!all.length) return;
  const targets = topOnly ? [all[all.length - 1]] : all;
  targets.forEach(s => { const cb = s._onClose; s.remove(); if (!silent && cb) cb(); });
  if (!silent && !document.querySelector('[data-sheet]')) next();
}
function openBdaySelf() {
  sheet('Feliz aniversário', `<div class="bday"><div class="big" aria-hidden="true">🎂</div><h2>Parabéns, ${esc(me.name.split(' ')[0])}!</h2><p class="muted" style="margin:0">Toda a equipa da NDC deseja-lhe um dia cheio de alegria, saúde e bênçãos. Obrigado pelo seu trabalho de todos os dias.</p>${age(me) != null ? `<span class="chip o">${age(me)} anos</span>` : ''}<button class="btn org block" data-close>Obrigado!</button></div>`, { center: true });
  confetti();
}
function openBdayOther(u) {
  sheet('Aniversário na equipa', `<div class="bday">${av(u, 'lg')}<h2 style="font-size:22px">Hoje é aniversário de ${esc(u.name)}</h2><p class="muted" style="margin:0">Envie-lhe os parabéns, a mensagem aparece no chat geral.</p>
    <button class="btn org block" data-act="congrats:${u.id}">${ic('cake')} Dar os parabéns</button><button class="btn ghost block" data-close>Mais tarde</button></div>`, { center: true });
}
function openNoticesModal() {
  const list = unreadNotices();
  sheet('Avisos da direção', `<p class="muted" style="margin:0">Leia antes de começar o dia.</p>${list.map(noticeCard).join('')}<button class="btn pri block" data-close>Li e compreendi</button>`, { center: true, onClose: async () => { await markRead(list.map(n => n.id)); render(); } });
}
function notifs() {
  const list = [];
  todaysBdays().forEach(u => { if (u.id !== me.id) list.push({ id: 'b' + u.id + today(), ic: 'cake', tone: 'o', title: `Hoje é aniversário de ${u.name}`, text: 'Dê os parabéns ao colega.', act: `congrats:${u.id}` }); });
  D.notices.slice(0, 8).forEach(n => list.push({ id: 'n' + n.id, ic: 'mega', tone: n.kind === 'reclamacao' ? 'r' : 'g', title: n.title, text: 'Publicado por ' + (E(n.author_id)?.name || 'Direção'), act: 'go:avisos' }));
  if (isAdmin()) [...D.todayP].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 8).forEach(p => { const u = E(p.employee_id); list.push({ id: 'p' + p.id, ic: 'clock', tone: 'g', title: `${u ? u.name.split(' ')[0] : '—'} registou ${TYPES[p.type].toLowerCase()} às ${hm(p.at)}`, text: p.obra, act: `emp:${p.employee_id}` }); });
  return [...live, ...list];
}
function openNotifs() {
  const list = notifs(); store.set('ndc-read-' + me.id, list.map(n => n.id));
  sheet('Notificações', list.length ? list.map(n => `<button class="banner ${n.tone}" data-act="${esc(n.act)}" style="border:0;text-align:left;width:100%">${ic(n.ic)}<div><b>${esc(n.title)}</b><p>${esc(n.text || '')}</p></div></button>`).join('') : '<div class="empty">Sem notificações.</div>');
  render();
}
async function congrats(uid) {
  const u = E(uid); if (!u) return;
  if (!D.congrats.some(c => c.target_id === uid && c.from_id === me.id)) {
    const { error } = await sb.from('congrats').insert({ target_id: uid });
    if (error && !/duplicate/i.test(error.message)) { toast('Não foi possível enviar.'); return; }
    D.congrats.push({ target_id: uid, from_id: me.id, day: today() });
    await postChat('geral', `🎉 Parabéns, ${u.name.split(' ')[0]}! Muitas felicidades.`);
  }
  closeSheet(); render(); toast('Parabéns enviados no chat geral');
}
function toast(t) { document.querySelectorAll('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; $('#shell').appendChild(d); setTimeout(() => d.remove(), 3000); }
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('Mensagem copiada'); }
  catch (e) { sheet('Copiar', `<textarea class="inp" id="cpT" style="min-height:140px">${esc(t)}</textarea><p class="muted" style="margin:0">Selecione o texto e copie.</p>`, { center: true, stack: true }); const a = $('#cpT'); a.focus(); a.select(); }
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#confetti'); c.hidden = false; const sh = $('#shell'); c.width = sh.clientWidth; c.height = sh.clientHeight; const g = c.getContext('2d');
  const cols = ['#6C151E', '#0F3D3A', '#F5DABF', '#A8333F', '#2C6F67'];
  const P = Array.from({ length: 120 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6, c: cols[Math.floor(Math.random() * 5)], a: Math.random() * 6 }));
  let f = 0; (function loop() { g.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.a += .1; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-4, -2, 8, 4 + p.r / 2); g.restore(); }); if (++f < 200) requestAnimationFrame(loop); else c.hidden = true; })();
}

/* ---------- eventos ---------- */
document.addEventListener('click', async e => {
  const t = e.target;
  const md = t.closest('[data-mode]'); if (md) { loginMode = md.dataset.mode; loginMsg = ''; lgPhoto = null; render(); return; }
  if (!me) return;
  const cp = t.closest('[data-copy]'); if (cp) { copyText(cp.dataset.copy); return; }
  const ph = t.closest('[data-photo]'); if (ph) { e.preventDefault(); showPhoto(ph.dataset.photo); return; }
  const tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; closeSheet(true); render(); $('#main').scrollTop = 0; return; }
  const em = t.closest('[data-emp]'); if (em && !t.closest('[data-sheet]')) { openEmp(em.dataset.emp); return; }
  const rp = t.closest('[data-rep]'); if (rp) { sub.rep = rp.dataset.rep; render(); return; }
  const ch = t.closest('[data-ch]'); if (ch) { sub.chat = ch.dataset.ch; render(); return; }
  const cl = t.closest('[data-cal]'); if (cl) { const [y, m] = (sub.cal || today().slice(0, 7)).split('-').map(Number); const d = new Date(y, m - 1 + Number(cl.dataset.cal), 1); sub.cal = d.getFullYear() + '-' + pad(d.getMonth() + 1); render(); return; }
  const dy = t.closest('[data-day]'); if (dy) { sub.calSel = dy.dataset.day; render(); return; }
  const de = t.closest('[data-delev]'); if (de) { const id = Number(de.dataset.delev); const { error } = await sb.from('events').delete().eq('id', id); if (error) { toast('Não foi possível apagar.'); return; } D.events = D.events.filter(x => x.id !== id); render(); toast('Marcação apagada'); return; }
  const dn = t.closest('[data-delnotice]'); if (dn) { const id = Number(dn.dataset.delnotice); const { error } = await sb.from('notices').delete().eq('id', id); if (error) { toast('Não foi possível apagar.'); return; } D.notices = D.notices.filter(x => x.id !== id); render(); toast('Aviso apagado'); return; }
  const dob = t.closest('[data-delobra]'); if (dob) { const id = Number(dob.dataset.delobra); const { error } = await sb.from('obras').update({ active: false }).eq('id', id); if (!error) { D.obras = D.obras.filter(o => o.id !== id); render(); } return; }
  const a = t.closest('[data-act]'); if (!a) return; const [act, arg] = a.dataset.act.split(':');
  if (act === 'punch') openPunch();
  else if (act === 'notifs') openNotifs();
  else if (act === 'profile') openEmp(me.id);
  else if (act === 'go') { closeSheet(true); tab = arg; render(); }
  else if (act === 'emp') { closeSheet(true); openEmp(arg); }
  else if (act === 'congrats') congrats(arg);
  else if (act === 'newuser') openUserEdit(null);
  else if (act === 'edituser') openUserEdit(arg);
  else if (act === 'newevent') openNewEvent();
  else if (act === 'newnotice') openNewNotice();
  else if (act === 'notifyon') { try { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Alertas ativados' : 'Alertas não autorizados'); } catch (err) { toast('Este telemóvel não permite alertas aqui. No iPhone, instale primeiro a app no ecrã principal.'); } render(); }
  else if (act === 'logout') { queue = []; closeSheet(true); await sb.auth.signOut(); me = null; loginMode = 'entrar'; render(); }
  else if (act === 'savecompany') {
    const row = { company_name: $('#cN').value.trim() || 'NDC', company_sub: $('#cS').value.trim(), updated_at: new Date().toISOString() };
    document.querySelectorAll('[data-sch]').forEach(i => { if (i.value) row[i.dataset.sch] = i.value; });
    const { data, error } = await sb.from('settings').update(row).eq('id', 1).select().single();
    if (error) { toast('Não foi possível guardar.'); return; } D.settings = data; render(); toast('Empresa e horário guardados');
  }
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'loginF') { doLogin(); return; }
  if (e.target.id === 'chatF') { const i = $('#chatIn'); const v = i.value.trim(); if (!v) return; i.value = ''; if (await postChat(sub.chat, v)) { render(); $('#chatIn').focus(); } else i.value = v; }
  if (e.target.id === 'obraF') { const v = $('#obraNew').value.trim(); if (!v) return; const ex = await sb.from('obras').select('*').ilike('name', v).maybeSingle(); let r; if (ex.data) r = await sb.from('obras').update({ active: true }).eq('id', ex.data.id).select().single(); else r = await sb.from('obras').insert({ name: v }).select().single(); if (r.error) { toast('Não foi possível adicionar.'); return; } if (!D.obras.some(o => o.id === r.data.id)) D.obras.push(r.data); render(); }
});
document.addEventListener('input', e => { if (e.target.id === 'teamQ') { sub.team = e.target.value; const pos = e.target.selectionStart; render(); const q = $('#teamQ'); q.focus(); q.setSelectionRange(pos, pos); } });
document.addEventListener('visibilitychange', async () => { if (!document.hidden && me) { try { await loadAll(); render(); } catch (e) { } } });

/* ---------- abertura animada ---------- */
function splash() {
  const w = $('#spWord'); const name = 'NDC';
  w.innerHTML = [...name].map((ch, i) => `<span class="c2" style="animation-delay:${0.8 + i * 0.07}s">${esc(ch)}</span>`).join('') + `<span style="color:#C9545F;animation-delay:${0.8 + name.length * 0.07 + 0.1}s">.</span>`;
  let done = false; const end = () => { if (done) return; done = true; $('#splash').classList.add('out'); };
  $('#splash').addEventListener('click', end);
  setTimeout(end, matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 2800);
}

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
boot();
}
