/* Merge Ready: screens, progress and sync. Lessons and questions come from the server (approved users only)
   and are kept on the device, so everything except the first Python download works offline. */
'use strict';
const APP_ID = 'backend-ai-interview', AUTHK = 'lineclear.auth', DAYS = 7;
const DC = ['#FF8F6B', '#FFB52E', '#6FD6C9', '#8FC1FF', '#FF9EC4', '#C6D96F', '#D9B3FF'];
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const cfg = window.LC_CONFIG || { api: '' };
window.API = String(cfg.api || '').replace(/\/+$/, '');
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsPut = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, lsDel = k => { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } };
const jGet = k => { try { return JSON.parse(lsGet(k) || 'null'); } catch (e) { return null; } };
let AU = jGet(AUTHK), S = null, C = null, ACC = null, NET = 'idle';

const dstr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => dstr(new Date()), dAdd = (s, n) => { const [y, m, d] = s.split('-').map(Number); return dstr(new Date(y, m - 1, d + n)); };
const nice = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
const mmss = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const hm = m => { m = Math.round(m); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

async function api(p, o) {
  const r = await fetch(window.API + p, { method: (o && o.method) || 'GET', headers: { 'Content-Type': 'application/json', ...(AU ? { Authorization: 'Bearer ' + AU.t } : {}) }, body: o && o.body ? JSON.stringify(o.body) : undefined });
  let j = {}; try { j = await r.json(); } catch (e) { /* not JSON */ }
  if (!r.ok) throw Object.assign(new Error(j.error || 'Server error ' + r.status), { status: r.status, access: j.access }); return j;
}
const why = e => e.status ? e.message : "Can't reach the server. Check your internet. It can take up to a minute to wake up.";

/* ---------- progress ----------
   S.items is a set of small records, newest wins when devices sync (see shared/merge.js):
   c:lesson  q:quiz question  p:problem  s:interview answer  r:recall  w:project notes  d:day merged
   m:mistake  e:exam or test  i:incident  a:API mission  b:self-check */
const blank = () => ({ v: 1, updatedAt: 0, items: {}, dates: [], best: 0, st: {} });
const sKey = () => 'mr.state.' + (AU ? AU.u : '');
function loadState() { S = Object.assign(blank(), jGet(sKey()) || {}); }
const it = k => { const x = S.items[k]; return x && !x.gone ? x : null; };
let full = false;
function save() { S.updatedAt = Date.now(); if (!lsPut(sKey(), JSON.stringify(S)) && !full) { full = true; toast('This device has no space to save. Your work is still sent to your account.'); } clearTimeout(save.t); save.t = setTimeout(sync, 1500); }
function put(k, o, quiet) { S.items[k] = Object.assign({}, S.items[k], o, { at: Date.now() }); if (!quiet) studied(); save(); }
function studied() { VIS.studied = true; const t = today(); if (!S.dates.includes(t)) { S.dates.push(t); S.best = Math.max(S.best || 0, streak()); } }
function streak() { const h = new Set(S.dates); let d = today(), n = 0; if (!h.has(d)) d = dAdd(d, -1); while (h.has(d)) { n++; d = dAdd(d, -1); } return n; }
let syncing = false, again = false;
async function sync() {
  if (!AU || !C) return; if (syncing) { again = true; return; } syncing = true; const who = AU.u;
  try {
    const r = await api('/api/progress/' + APP_ID, { method: 'PUT', body: { state: S } });
    if (!AU || AU.u !== who) return;
    const before = JSON.stringify(S.items); S = Object.assign(blank(), mergeItems(S, r.state)); lsPut(sKey(), JSON.stringify(S)); NET = 'ok';
    if (before !== JSON.stringify(S.items) && !busyView()) render(true);
  } catch (e) { NET = 'off'; if (e.status === 401) signOut(true); else if (e.status === 403 && e.access) locked(e.access); }
  finally { syncing = false; if (again) { again = false; sync(); } }
}
const busyView = () => QZ || DRILL || /^(py|sql|api|code-|exam|speak-|project-|incident-|recall-)/.test(route()) || document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);

/* Study time: counted only while the app is on screen and in use. A visit of a minute or more with something
   answered, run or written is "focused". Same format as Line Clear, so the profile and admin pages can add it up. */
const DEV = (() => { let d = lsGet('lineclear.dev'); if (!d) { d = Math.random().toString(36).slice(2, 10); lsPut('lineclear.dev', d); } return d + 'i'; })();
let VIS = { ms: 0, studied: false }, act = Date.now(), last = Date.now();
['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove'].forEach(e => document.addEventListener(e, () => { act = Date.now(); }, { passive: true, capture: true }));
function stTick() { const n = Date.now(), dt = Math.min(n - last, 15000); last = n; if (document.visibilityState === 'visible' && n - act < 300000 && C) VIS.ms += dt; }
function stEnd() { stTick(); const v = VIS; VIS = { ms: 0, studied: false }; if (!S || !C || v.ms < 1000) return; const f = v.studied && v.ms >= 60000, m = S.st[DEV] || (S.st[DEV] = {}), r = m[today()] || (m[today()] = [0, 0, 0, 0]); r[f ? 0 : 1] += Math.round(v.ms / 1000); r[f ? 2 : 3]++; save(); }
setInterval(stTick, 5000);
/* The phone app asks before switching to newer pages: not during the exam, in an editor or with a dialog open. */
window.lcCanReload = () => !document.querySelector('.dlg') && !/^(exam|code-|py$|sql$|api$)/.test(route()) && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
window.lcHide = stEnd; window.lcShow = () => { act = last = Date.now(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { stEnd(); if (C) sync(); } else window.lcShow(); });
window.addEventListener('pagehide', stEnd); window.addEventListener('online', () => { if (C) sync(); });

/* ---------- what is done ---------- */
const D = n => C.days[n - 1], qOf = n => C.quiz.filter(q => q.day === n), pOf = n => C.problems.filter(p => p.day === n), isCore = p => !p.bonus && !p.extra;
const PR = id => C.problems.find(p => p.id === id);
const pDone = p => { const x = it('p:' + p.id); return !!(x && (x.solved || x.paper)); };
const finals = () => Object.entries(S.items).filter(([k, v]) => k.startsWith('e:') && !v.gone && v.kind === 'final' && v.total !== undefined).map(([k, v]) => ({ k, ...v })).sort((a, b) => a.at - b.at);
function block(n, b) {
  const d = D(n), c = (l, f) => [l.filter(f).length, l.length];
  if (b === 'code') return c(pOf(n).filter(isCore), pDone);
  if (b === 'learn') { const a = c(d.learn, (_, i) => it(`c:${n}-${i}`)), q = c(qOf(n), q => it('q:' + q.id)); return [a[0] + q[0], a[1] + q[1]]; }
  if (b === 'speak') return c(d.speak, (_, i) => { const x = it(`s:${n}-${i}`); return x && x.n; });
  if (b === 'project') { const x = it('w:' + n); return [x && x.done ? 1 : 0, 1]; }
  if (b === 'recall') return c(d.recall, (_, i) => { const x = it(`r:${n}-${i}`); return x && x.ok !== undefined; });
  return [finals().length ? 1 : 0, 1];
}
const blocksOf = n => (n === 7 ? [['learn', 'Lessons and quiz', 45], ['speak', 'Interview answers', 30], ['project', 'Project defence', 30], ['exam', 'Final exam', 180]] : C.blocks).map(([k, name, min]) => { const [a, b] = block(n, k); return { k, name, min, a, b, done: a >= b }; });
const dayPct = n => { const b = blocksOf(n); return Math.round(b.reduce((s, x) => s + x.a / x.b, 0) / b.length * 100); };
const merged = n => !!(it('d:' + n) || {}).done;
const curDay = () => { for (let n = 1; n <= DAYS; n++) if (!merged(n)) return n; return DAYS; };
const blockHref = (n, k) => ({ code: '#day-' + n + '-code', learn: '#learn-' + n, speak: '#speak-' + n, project: '#project-' + n, recall: '#recall-' + n, exam: '#exam' })[k];
function checkDay(n) {
  if (merged(n) || !blocksOf(n).every(b => b.done)) return;
  put('d:' + n, { done: true, date: today() }); party(); toast(n === DAYS ? 'Day 7 merged. The whole week is done!' : `Day ${n} merged into main. Day ${n + 1} is ready when you are.`);
}
function party() { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; for (let i = 0; i < 44; i++) { const b = document.createElement('i'); b.className = 'bit'; b.style.cssText = `left:${Math.random() * 100}vw;background:${DC[i % 7]};animation-delay:${Math.random() * .7}s`; document.body.appendChild(b); setTimeout(() => b.remove(), 3600); } }
function toast(t) { const d = document.createElement('div'); d.textContent = t; const box = $('#toast'); while (box.children.length > 1) box.firstChild.remove(); box.appendChild(d); setTimeout(() => d.remove(), 4500); }
function ask(title, text, yes, no) {
  return new Promise(ok => { const back = document.activeElement, d = document.createElement('div'); d.className = 'dlg'; d.innerHTML = `<div role="alertdialog" aria-modal="true" aria-labelledby="dt"><h2 id="dt">${esc(title)}</h2><p style="margin-top:10px">${esc(text)}</p><div class="row"><button class="btn" data-y="1">${esc(yes)}</button><button class="btn alt" data-y="">${esc(no || 'Cancel')}</button></div></div>`; document.body.appendChild(d); $('button', d).focus();
    const end = v => { d.remove(); if (back && back.isConnected) back.focus(); ok(v); }; d.end = end; d.addEventListener('click', e => { if (e.target === d) end(false); const b = e.target.closest('button'); if (b) end(!!b.dataset.y); });
    d.addEventListener('keydown', e => { if (e.key === 'Escape') end(false); if (e.key === 'Tab') { e.preventDefault(); const b = $$('button', d); b[b[0] === document.activeElement ? 1 : 0].focus(); } }); });
}
function logMistake(id, o) { const k = 'm:' + id, x = S.items[k]; put(k, Object.assign({ d: today(), cat: 'concept', fixed: false, gone: false }, o, x && !x.gone && x.fix ? { fix: x.fix } : {}), true); }

/* ---------- countdown pill ---------- */
let T = jGet('mr.timer');
function startTimer(label, min) { T = { label, end: Date.now() + min * 60000 }; lsPut('mr.timer', JSON.stringify(T)); paintTimer(); }
function paintTimer() { const p = $('#pill'); if (!T || !C) { p.hidden = true; return; } const s = (T.end - Date.now()) / 1000; if (s <= 0) { toast(`Time’s up: ${T.label}.`); T = null; lsDel('mr.timer'); p.hidden = true; return; } if (p.hidden || !p.firstChild) { p.hidden = false; p.innerHTML = '<span></span><b></b><button data-a="untimer">Stop</button>'; } p.firstChild.textContent = T.label; p.children[1].textContent = mmss(s); }
setInterval(() => { paintTimer(); tickExam(); tickDrill(); tickQuiz(); }, 500);

/* ---------- pictures ---------- */
function ring(p, color) { const c = 2 * Math.PI * 21; return `<svg class="ring" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="21" fill="none" stroke="var(--ln)" stroke-width="6"/><circle cx="26" cy="26" r="21" fill="none" stroke="${p >= 100 ? 'var(--ok)' : color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c * p / 100} ${c}" transform="rotate(-90 26 26)" ${p ? '' : 'opacity="0"'}/>${p >= 100 ? '<path d="M17 27l6 6 12-13" fill="none" stroke="var(--ok)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : `<text x="26" y="31" text-anchor="middle">${Math.round(p)}%</text>`}</svg>`; }
// The week as a merge graph: every day is a branch that merges into main when it is done.
function drawGraph() {
  const g = $('#graph'); if (!g) return; const W = g.clientWidth || 320, small = W < 620, H = small ? 158 : 220, base = H - (small ? 42 : 58), up = small ? 40 : 52, r = small ? 14 : 21, pad = small ? 6 : 14, step = (W - pad * 2) / 7, cur = curDay(), live = C && AU;
  let s = `<path d="M${pad} ${base}H${W - pad}" stroke="#8D5C9B" stroke-width="${small ? 4 : 6}" stroke-linecap="round"/>`; const doneTo = live ? [1, 2, 3, 4, 5, 6, 7].filter(merged).length : 0;
  for (let n = 1; n <= 7; n++) {
    const x0 = pad + step * (n - 1) + step * .06, x1 = pad + step * n - step * .06, x = (x0 + x1) / 2, c = DC[n - 1], ok = merged(n), k = step * .3;
    s += `<path d="M${x0} ${base}C${x0 + k} ${base} ${x - k * 1.1} ${up} ${x} ${up}S${x1 - k} ${base} ${x1} ${base}" fill="none" stroke="${ok ? c : '#8D5C9B'}" stroke-width="${small ? 4 : 6}" stroke-linecap="round" ${ok || n === cur ? '' : 'stroke-dasharray="2 11"'}/>`;
    s += `<a href="#day-${n}" aria-label="Day ${n}: ${esc(D(n).title)}${ok ? ', merged' : `, ${dayPct(n)}% done`}">${n === cur && !ok ? `<circle class="now" cx="${x}" cy="${up}" r="${r + 7}" fill="${c}" opacity=".45"/>` : ''}<circle cx="${x}" cy="${up}" r="${r}" fill="${ok || n === cur ? c : '#4A1557'}" stroke="${ok || n === cur ? c : '#B98AC4'}" stroke-width="3"/>${ok ? `<path d="M${x - r * .45} ${up + r * .02}l${r * .33} ${r * .35} ${r * .6} ${-r * .68}" fill="none" stroke="#231028" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="${x}" y="${up + (small ? 5 : 7)}" text-anchor="middle" font-size="${small ? 15 : 20}" fill="${n === cur ? '#231028' : '#F2D9EE'}">${n}</text>`}<rect x="${x - step / 2}" y="0" width="${step}" height="${base}" fill="transparent"/></a>`;
    s += `<circle cx="${x1}" cy="${base}" r="${small ? 5 : 8}" fill="${ok ? c : '#8D5C9B'}"/>`;
    if (!small) s += `<text x="${x}" y="${base + 34}" text-anchor="middle" font-size="14" fill="${n === cur ? '#FFF1EC' : '#E5C3E0'}">${esc(['Python', 'OOP', 'Concurrency', 'FastAPI', 'SQL', 'Security', 'Exam'][n - 1])}</text>`;
  }
  if (small) s += `<text x="${pad}" y="${base + 30}" font-size="14" fill="#E5C3E0">main</text><text x="${W - pad}" y="${base + 30}" text-anchor="end" font-size="14" fill="#E5C3E0">${doneTo} of 7 merged</text>`;
  g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.setAttribute('height', H); g.innerHTML = s;
}
const ICONS = { today: '<path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M10 20v-6h4v6"/>', plan: '<path d="M6 5v14M6 15c0-6 12-3 12-9"/><circle cx="6" cy="4.5" r="2"/><circle cx="6" cy="19.5" r="2"/><circle cx="18" cy="4.5" r="2"/>', practice: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>', consoles: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9l3 3-3 3M13 15h4"/>', exam: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/>' };
const TABS = [['today', 'Today'], ['plan', 'Plan'], ['practice', 'Practice'], ['consoles', 'Consoles'], ['exam', 'Exam']];

/* ---------- screens ---------- */
const crumb = (href, t) => `<a class="crumb" href="${href}">‹ ${esc(t)}</a>`;
const tick = v => `<span class="tick${v === 'half' ? ' half' : v ? ' on' : ''}"></span>`;
const INVITE = { code: 'Solve the core problems. Hints are there if you get stuck.', learn: 'Short lessons, then ten quick questions.', speak: 'Say each answer aloud against the 90-second clock.', project: 'Turn your own project into a story you can defend.', recall: 'Close your notes. What stuck?', exam: 'Three hours, 100 points, no notes.' };
/* Today's focus: one quote a day from the server (saved in daily_quotes at 12:00 AM IST), shown until the plan is done. */
const istDay = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const quoteHTML = q => q && q.text ? `<div class="qotd"><svg class="qmark" viewBox="0 0 32 24" aria-hidden="true"><path d="M0 24V14C0 6 4 1 12 0l1 4c-4 1-6 4-6 8h5v12zm19 0V14c0-8 4-13 12-14l1 4c-4 1-6 4-6 8h5v12z" fill="currentColor"/></svg><div><p class="qk">Today's focus</p><blockquote>${esc(q.text)}</blockquote><p class="qtip"><b>Try this:</b> ${esc(q.focusTip)}</p></div></div>` : '';
function quoteSlot() {
  let q = null; try { q = JSON.parse(localStorage.getItem('mr.quote') || 'null'); } catch (e) { /* none saved */ }
  if (q && q.planDone) return '';
  if (q && q.date === istDay()) return `<div id="qotd">${quoteHTML(q)}</div>`;
  if (AU && !quoteSlot.busy) {
    quoteSlot.busy = 1;
    api('/api/quote/' + APP_ID).then(r => { r.date = r.date || istDay(); try { localStorage.setItem('mr.quote', JSON.stringify(r)); } catch (e) { /* storage full */ } const el = document.getElementById('qotd'); if (el && !r.planDone) el.innerHTML = quoteHTML(r); })
      .catch(() => { /* offline: no quote today */ }).finally(() => { quoteSlot.busy = 0; });
  }
  return '<div id="qotd"></div>';
}
function vToday() {
  const n = curDay(), d = D(n), b = blocksOf(n), next = b.find(x => !x.done), all = [1, 2, 3, 4, 5, 6, 7].every(merged), st = streak(), wk = Array.from({ length: 7 }, (_, i) => dAdd(today(), i - 6));
  const open = mistakes().filter(m => !m.fixed).length, draft = it('e:draft'), first = AU.n ? AU.n.trim().split(/\s+/)[0] : AU.u, hr = new Date().getHours();
  const weak = C.days.map(x => { const q = qOf(x.n).map(y => it('q:' + y.id)).filter(Boolean), t = q.reduce((a, y) => a + y.n, 0), ok = q.reduce((a, y) => a + (y.ok || 0), 0); return { n: x.n, title: x.title, t, p: t ? Math.round(ok / t * 100) : 0 }; }).filter(x => x.t >= 5 && x.p < 85).sort((a, b2) => a.p - b2.p).slice(0, 3);
  const go = draft ? ['#exam', 'Return to your exam'] : all ? ['#exam', 'Retake the exam'] : next ? [blockHref(n, next.k), `${b.some(x => x.a) ? 'Continue' : 'Start'} day ${n}`] : ['#day-' + n, 'Open day ' + n];
  return `<section class="hero home" style="--d:${DC[n - 1]}"><div class="wrap"><div class="hx"><div><p class="hi">Good ${hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'}, ${esc(first)}</p><h1>${all ? 'The whole week is merged' : esc(d.title)}</h1><p style="margin-top:12px">${all ? 'Keep it warm: retake the exam, or practise what you missed.' : esc(d.goal)}</p><div class="row go"><a class="btn big" href="${go[0]}">${go[1]}</a><a class="btn ghost" href="#plan">See the plan</a></div></div><a class="scene" href="#day-${n}" aria-label="Open day ${n}">${ART_DAY[n - 1]}<span class="tab">Day ${n} of 7</span></a></div><svg id="graph" role="group" aria-label="Your seven days"></svg></div></section>
  <div class="wrap up"><div class="cols"><section>${all ? '' : `<div style="--d:${DC[n - 1]}">${quoteSlot()}</div>`}${next && !all ? `<a class="next" style="--d:${DC[n - 1]}" href="${blockHref(n, next.k)}"><span class="pic">${PIC[next.k]}</span><span><small>Do this next</small><b>${next.name}</b><span>${INVITE[next.k]}</span></span><em>${next.min} min</em></a>` : ''}
  <h2 class="hd2">${all ? 'Day 7' : 'The rest of today'}</h2><div class="blocks">${b.filter(x => all || x !== next).map(x => blk(n, x)).join('')}</div>
  <div class="sec"><div class="row sp" style="margin-bottom:14px"><h2>Consoles</h2><a class="crumb" href="#consoles">See all</a></div><div class="grid2">${consoleTiles().slice(0, 2).join('')}</div></div></section>
  <aside class="stack"><div class="card streak"><div class="flame${st ? ' lit' : ''}"><svg viewBox="0 0 48 56" aria-hidden="true"><path d="M25 2c3 10 17 16 17 32a18 18 0 0 1-36 0c0-8 5-12 7-18 3 3 5 5 5 9 5-5 8-13 7-23z" fill="currentColor"/><path d="M24 28c2 6 8 8 8 15a8 8 0 0 1-16 0c0-6 6-8 8-15z" fill="var(--sf)" opacity=".75"/></svg></div><div><b class="num">${st}</b><span>${st === 1 ? 'day' : 'days'} in a row<br><span class="fine">Best: ${Math.max(S.best || 0, st)}</span></span></div><div class="week">${wk.map(x => `<div class="${x === today() ? 'td' : ''}"><i class="${S.dates.includes(x) ? 'on' : ''}"></i>${new Date(x + 'T12:00').toLocaleDateString('en-IN', { weekday: 'narrow' })}</div>`).join('')}</div></div>
  <div class="stats"><div class="stat"><b>${C.problems.filter(p => (it('p:' + p.id) || {}).solved).length}<small class="fine"> / ${C.problems.length}</small></b><span>problems solved</span></div><div class="stat"><b>${accuracy()}</b><span>quiz accuracy</span></div></div>
  <a class="it" href="#mistakes"><span class="cnt ${open ? 'no' : 'ok'}">${open}</span><span><b>Mistake log</b><small>${open ? 'to fix before the exam' : 'Nothing waiting'}</small></span>${CHEV}</a>
  ${weak.length ? `<div class="card"><h3>Weakest quizzes</h3><div class="stack">${weak.map(w => `<a href="#quiz-${w.n}" style="color:inherit;text-decoration:none;--d:${DC[w.n - 1]}"><div class="row sp"><span>${esc(w.title)}</span><b>${w.p}%</b></div><div class="bar"><i style="width:${w.p}%"></i></div></a>`).join('')}</div></div>` : ''}</aside></div></div>`;
}
const CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const blk = (n, x) => `<a class="blk${x.done ? ' done' : ''}" style="--d:${DC[n - 1]}" href="${blockHref(n, x.k)}"><span class="pic">${PIC[x.done ? 'fix' : x.k]}</span><span><b>${x.name}</b><small>${x.b > 1 ? `${x.a} of ${x.b} done` : x.done ? 'Done' : 'Not started'} · ${x.min} min</small>${x.b > 1 && x.a && !x.done ? `<span class="bar"><i style="width:${x.a / x.b * 100}%"></i></span>` : ''}</span>${CHEV}</a>`;
const accuracy = () => { let t = 0, o = 0; for (const k in S.items) if (k.startsWith('q:')) { t += S.items[k].n || 0; o += S.items[k].ok || 0; } return t ? Math.round(o / t * 100) + '%' : '–'; };
function vPlan() {
  return `<div class="wrap"><h1>Your 7-day plan</h1><p class="mut" style="margin:10px 0 24px">Three focused hours a day. Open the days in any order; a day merges when every part is done.</p><div class="days">${C.days.map(d => { const p = dayPct(d.n), ok = merged(d.n), now = !ok && d.n === curDay(); return `<a class="dcard${now ? ' now' : ''}" style="--d:${DC[d.n - 1]}" href="#day-${d.n}"><span class="pict">${ART_DAY[d.n - 1]}${ok ? '<span class="tag">Merged</span>' : now ? '<span class="tag">You are here</span>' : ''}</span><span class="tx"><small>Day ${d.n}</small><b>${esc(d.title)}</b><span class="mut">${esc(d.sub)}</span><span class="bar" role="img" aria-label="${p}% done"><i style="width:${p}%"></i></span></span></a>`; }).join('')}
  </div><div class="sec card"><h3>Before you begin</h3><p class="mut">Tick what is true today, and come back at the end of the week.</p><div class="cks">${C.baseline.map((b, i) => `<label class="ck"><input type="checkbox" data-c="base" data-i="${i}" ${(it('b:' + i) || {}).on ? 'checked' : ''}><span>${esc(b)}</span></label>`).join('')}</div></div></div>`;
}
const dayHead = (n, title, sub, back) => `<header class="dayhead" style="--d:${DC[n - 1]}"><div class="wrap"><div>${back || crumb('#plan', 'Plan')}<h1>${title}</h1>${sub ? `<p style="margin-top:8px">${esc(sub)}</p>` : ''}</div>${ART_DAY[n - 1]}</div></header>`;
function probItem(p) { const x = it('p:' + p.id); return `<li><a class="it" href="#code-${p.id}">${tick(pDone(p) ? 1 : x && x.tries ? 'half' : 0)}<span><b>${esc(p.title)}</b><small>${p.lang === 'sql' ? 'SQL' : 'Python'} · ${p.level} · ${p.mins} min</small></span>${isCore(p) ? '' : '<span class="chip">Bonus</span>'}${CHEV}</a></li>`; }
function vDay(n, sect) {
  const d = D(n), ps = pOf(n), qs = qOf(n), qd = qs.filter(q => it('q:' + q.id)).length, bl = blocksOf(n), tabs = n === 7 ? [...bl.slice(0, 1), { k: 'code', name: 'Warm-up problems', a: ps.filter(pDone).length, b: ps.length, min: 30 }, ...bl.slice(1)] : bl;
  const cur = tabs.find(t => t.k === sect) || tabs.find(t => !t.done && !(n === 7 && t.k === 'code')) || tabs[0], k = cur.k, short = { code: 'Coding', learn: 'Lessons', speak: 'Interview', project: 'Project', recall: 'Recall', exam: 'Exam' };
  const row = (href, on, t, sub, tail) => `<li><a class="it" href="${href}">${tick(on)}<span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${tail || ''}${CHEV}</a></li>`;
  const list = k === 'learn' ? d.learn.map((l, i) => row(`#learn-${n}-${i + 1}`, it(`c:${n}-${i}`), esc(l.t))).join('') + row('#quiz-' + n, qd === qs.length ? 1 : qd ? 'half' : 0, 'Quick quiz', `${qd} of ${qs.length} answered`)
    : k === 'code' ? ps.filter(isCore).map(probItem).join('') : k === 'speak' ? d.speak.map((q, i) => { const x = it(`s:${n}-${i}`); return row(`#speak-${n}-${i + 1}`, x && x.n, md(q.q).replace(/<\/?p>/g, ''), x && x.n ? `Covered ${x.hit} of ${q.p.length} points last time` : ''); }).join('')
    : k === 'project' ? row('#project-' + n, (it('w:' + n) || {}).done, esc(d.project.t), esc(d.project.b)) : k === 'recall' ? row('#recall-' + n, cur.done ? 1 : cur.a ? 'half' : 0, 'End-of-day test', `${cur.a} of ${cur.b} answered, no notes`) : row('#exam', finals().length, '3 hours, 100 points', 'Five sections, marked with you');
  const bonus = k === 'code' ? ps.filter(p => !isCore(p)) : [];
  return dayHead(n, `<span class="dn">Day ${n}</span>${esc(d.title)}`, d.goal) + `<div class="wrap" style="--d:${DC[n - 1]}"><nav class="parts" aria-label="Parts of day ${n}">${tabs.map(t => `<a href="#day-${n}-${t.k}" ${t.k === k ? 'aria-current="true"' : ''} class="${t.b && t.a >= t.b ? 'done' : ''}"><span class="pic">${PIC[t.b && t.a >= t.b ? 'fix' : t.k]}</span><b>${short[t.k]}</b><small>${t.a}/${t.b}</small></a>`).join('')}</nav>
  <section class="pane"><div class="row sp"><div><h2>${cur.name}</h2><p class="mut" style="margin-top:4px">${INVITE[k]}</p></div>${k === 'exam' ? '' : `<button class="btn line sm" data-a="timer" data-l="${esc(cur.name)}" data-m="${cur.min}">Start ${cur.min} min</button>`}</div>${list ? `<ul class="list grid2">${list}</ul>` : ''}${bonus.length ? `<h3 style="margin:26px 0 12px">${list ? 'Bonus problems' : 'Try these before the exam'}</h3><ul class="list grid2">${bonus.map(probItem).join('')}</ul>` : ''}</section>${mustSection(n)}</div>`;
}
/* Must know for the interview: tap a point for the model answer, tick it when you can say it without notes. */
function mustSection(n) {
  const M = (C.mustKnow || {})[n] || []; if (!M.length) return ''; const got = M.filter((_, j) => it(`k:${n}-${j}`)).length;
  return `<section class="must"><div class="row sp"><div><h2>Must know for the interview</h2><p class="mut" style="margin-top:4px">Tap a point to see a model answer. Tick it once you can explain it aloud without notes.</p></div><div class="mring" style="--p:${got / M.length * 100}"><b>${got}<small>/${M.length}</small></b></div></div>
  <ol class="mlist">${M.map((m, j) => { const on = !!it(`k:${n}-${j}`); return `<li class="${on ? 'on' : ''}" style="--i:${j}"><details><summary><span class="mq">${md(m.q).replace(/<\/?p>/g, '')}</span></summary><div class="ma">${md(m.a)}</div></details><button class="mtick${on ? ' on' : ''}" data-a="mtick" data-n="${n}" data-j="${j}" aria-pressed="${on}" aria-label="${on ? 'I can explain this (ticked)' : 'Tick: I can explain this'}"><span class="tick${on ? ' on' : ''}"></span><span class="mtl">${on ? 'Got it' : 'I can explain it'}</span></button></li>`; }).join('')}</ol></section>`;
}
function vLearn(n, i) {
  const d = D(n), L = d.learn; if (!i) { const f = L.findIndex((_, j) => !it(`c:${n}-${j}`)); i = f < 0 ? 1 : f + 1; } const l = L[i - 1], done = it(`c:${n}-${i - 1}`);
  const key = `les-${n}-${i - 1}`, V = (C.visuals || {})[`${n}-${i - 1}`] || {}, prog = V.run || (V.lesson ? l.c : null), sqlLesson = l.c && /SELECT|CREATE|UPDATE/.test(l.c) && !/def |import |execute|await/.test(l.c);
  const see = `${V.d ? `<section class="seeit"><h2 class="ws-sh">See it</h2>${flowBox(key, V.d)}</section>` : ''}
  ${prog ? `<section class="seeit"><h2 class="ws-sh">Try it</h2><p class="fine">${V.lesson ? 'Watch the code above run, one line at a time.' : 'A small program for this lesson. Watch it run, one line at a time.'}</p>${VZ[key] ? '' : `<div class="tryw">${V.lesson ? '' : `<pre class="code" tabindex="0">${hl(prog, 'py')}</pre>`}<button class="btn" data-a="lestry" data-k="${key}">${IC_PLAY}Step through</button></div>`}${vzBox(key)}</section>` : ''}
  ${V.sql ? `<section class="seeit"><h2 class="ws-sh">Try it</h2><p class="fine">Run this on the sample database (a fresh copy each time).</p><pre class="code" tabindex="0">${hl(V.sql, 'sql')}</pre><div class="row"><button class="btn" data-a="lessql" data-k="${key}">${IC_PLAY}Run the query</button><button class="btn alt sm" data-a="totrysql" data-k="${key}">Open in the SQL console</button></div><div class="sqlo" id="sqlo">${RES[key] ? padOut(RES[key]) : ''}</div></section>` : ''}`;
  return dayHead(n, esc(l.t), '', crumb('#day-' + n, `Day ${n}`)) + `<div class="wrap lesw" style="--d:${DC[n - 1]}"><nav class="dots" aria-label="Lessons">${L.map((x, j) => `<a href="#learn-${n}-${j + 1}" class="${it(`c:${n}-${j}`) ? 'on' : ''}${j === i - 1 ? ' cur' : ''}" aria-label="Lesson ${j + 1}: ${esc(x.t)}" ${j === i - 1 ? 'aria-current="true"' : ''}></a>`).join('')}</nav>
  <div class="lesg"><div><article class="les">${md(l.b)}${l.c ? `<pre class="code" tabindex="0">${hl(l.c, sqlLesson ? 'sql' : 'py')}</pre>` : ''}<div class="trap"><b>Watch out</b>${md(l.x)}</div></article>
  <div class="row" style="margin-top:22px"><button class="btn" data-a="learned" data-n="${n}" data-i="${i}">${i < L.length ? (done ? 'Next lesson' : 'Got it, next') : 'Take the quick quiz'}</button>${/def |import /.test(l.c || '') ? `<button class="btn alt" data-a="totry" data-n="${n}" data-i="${i}">Open in the Python console</button>` : ''}</div></div>
  ${see.trim() ? `<aside class="lesv">${see}</aside>` : ''}</div></div>`;
}

/* ---------- quiz ---------- */
let QZ = null;
function startQuiz(ids, title, back, mins) { if (!ids.length) return toast('Nothing to practise here yet.'); QZ = { title, back, i: 0, t: mins ? Date.now() + mins * 60000 : 0, t0: Date.now(), qs: ids.map(id => { const q = C.quiz.find(x => x.id === id); return { q, o: shuffle([0, 1, 2, 3]), a: null }; }) }; if (route() === 'quiz') render(); else location.hash = 'quiz'; }
function vQuiz() {
  if (!QZ) return `<div class="wrap narrow"><h1>Quick quiz</h1><p class="mut" style="margin-top:10px">Pick a quiz from Practice.</p><a class="btn" href="#practice">Go to Practice</a></div>`;
  const z = QZ, x = z.qs[z.i], n = z.qs.length;
  if (z.done) {
    const ok = z.qs.filter(y => y.a === 0).length, bad = z.qs.filter(y => y.a !== 0);
    return `<div class="wrap narrow"><h1>${ok === n ? 'Every one right' : ok / n >= .7 ? 'Good work' : 'Worth another pass'}</h1><p class="score" style="margin:18px 0">${ok}<small> / ${n}</small></p>${bad.length ? `<h2>Look at these again</h2><div class="stack" style="margin-top:12px">${bad.map(y => `<div class="card"><h3>${md(y.q.q).replace(/<\/?p>/g, '')}</h3>${y.q.code ? `<pre class="code">${hl(y.q.code, y.q.day === 5 ? 'sql' : 'py')}</pre>` : ''}<p><b>Answer:</b> <code>${esc(y.q.o[0])}</code></p>${md(y.q.why)}</div>`).join('')}</div>` : ''}<div class="row" style="margin-top:20px"><a class="btn" href="${z.back}">Done</a>${bad.length ? '<button class="btn alt" data-a="requiz">Retry these</button>' : ''}</div></div>`;
  }
  const show = x.a !== null && !z.t, mono = x.q.o.some(o => /[()[\]{}=_*]/.test(o)) && !x.q.o.some(o => o.split(' ').length > 7);
  return `<div class="wrap narrow"><div class="row sp"><a class="crumb" href="${z.back}">‹ Leave</a><b>${z.t ? `<span id="qclock"></span> · ` : ''}${z.i + 1} of ${n}</b></div><div class="bar" style="margin:8px 0 22px;--d:${DC[x.q.day - 1]}"><i style="width:${(z.i + (x.a !== null ? 1 : 0)) / n * 100}%"></i></div>
  <h2>${md(x.q.q).replace(/<\/?p>/g, '')}</h2>${x.q.code ? `<pre class="code" tabindex="0">${hl(x.q.code, x.q.day === 5 ? 'sql' : 'py')}</pre>` : ''}
  <div class="opts">${x.o.map((o, j) => `<button class="opt${mono ? ' m' : ''}${show ? o === 0 ? ' good' : x.a === o ? ' bad' : '' : x.a === o ? ' sel' : ''}" data-a="opt" data-o="${o}" ${show ? 'disabled' : ''}><i>${'ABCD'[j]}</i><span>${esc(x.q.o[o])}</span></button>`).join('')}</div>
  ${show ? `<div class="why${x.a ? ' no' : ''}" role="status"><b>${x.a ? 'Not quite.' : 'Right.'}</b> ${md(x.q.why).replace(/^<p>|<\/p>$/g, '')}</div>` : ''}
  <div class="row" style="margin-top:18px">${z.i && z.t ? '<button class="btn alt" data-a="qprev">Back</button>' : ''}${show || z.t ? `<button class="btn" data-a="qnext">${z.i < n - 1 ? 'Next question' : z.t ? 'Finish test' : 'See result'}</button>` : ''}</div></div>`;
}
function mark(x) { const ok = x.a === 0, k = 'q:' + x.q.id, o = it(k) || {}; put(k, { n: (o.n || 0) + 1, ok: (o.ok || 0) + (ok ? 1 : 0), last: ok ? 1 : 0 }); if (!ok) logMistake('q-' + x.q.id, { q: x.q.id, text: x.q.q, fix: x.q.why }); else { const m = S.items['m:q-' + x.q.id]; if (m && !m.gone && !m.fixed) put('m:q-' + x.q.id, { fixed: true }, true); } }
function endQuiz() { const z = QZ; z.done = true; if (z.t) { for (const x of z.qs) mark(x); const ok = z.qs.filter(x => x.a === 0).length; put('e:' + Date.now(), { kind: 'quick', date: today(), total: ok, max: z.qs.length, mins: Math.max(1, Math.round((Date.now() - z.t0) / 60000)), title: z.title }); } for (const n of new Set(z.qs.map(x => x.q.day))) checkDay(n); render(); }
function tickQuiz() { const c = $('#qclock'); if (!QZ || !QZ.t || QZ.done) return; const s = (QZ.t - Date.now()) / 1000; if (c) c.textContent = mmss(s); if (s <= 0) { toast('Time’s up.'); endQuiz(); } }

/* ---------- problems ---------- */
let RES = {}, HINT = {}, SHOW = {};
function testList(r) {
  if (!r) return '';
  if (r.busy) return `<p class="fine" role="status" style="margin-top:12px">${esc(r.busy)}</p>`;
  const er = e => `<div class="con"><span class="er">${esc(e.trace || `${e.type}: ${e.msg}`)}</span></div>`;
  const ok = r.tests.filter(t => t.ok).length, n = r.tests.length;
  return `<div role="status">${r.pass ? `<div class="pass"><span class="pbadge" aria-hidden="true">✓</span>All ${n} tests pass.</div>` : n ? `<div class="score2"><b>${ok}<small>/${n}</small></b> tests pass<span class="sbar"><i style="width:${ok / n * 100}%"></i></span></div>` : ''}${r.err ? er(r.err) : ''}</div><ul class="res">${r.tests.map((t, i) => `<li class="${t.ok ? '' : 'no'}" style="--i:${i}"><b>${t.ok ? 'Pass' : 'Fail'}</b>${/[()]/.test(t.name) && t.want !== undefined ? `<code>${esc(t.name)}</code>` : esc(t.name)}${!t.ok && t.want !== undefined ? `<dl><dt>Expected</dt><dd>${esc(t.want)}</dd>${t.got !== undefined ? `<dt>Got</dt><dd>${esc(t.got)}</dd>` : ''}</dl>` : ''}${!t.ok && t.msg ? `<div>${esc(t.msg)}</div>` : ''}${!t.ok && t.code ? `<div><code>${esc(t.code)}</code></div>` : ''}${!t.ok && t.err ? er(t.err) : ''}</li>`).join('')}</ul>${r.plan ? `<h3 style="margin-top:14px">Query plan</h3><div class="con">Before: ${esc(r.plan.before.join(' | '))}\nAfter:  ${esc(r.plan.after.join(' | '))}</div>` : ''}${r.table && !r.pass ? `<h3 style="margin-top:14px">Your result</h3>${table(r.table)}` : ''}${r.out ? `<h3 style="margin-top:14px">Printed</h3><div class="con">${esc(r.out)}</div>` : ''}`;
}
const table = t => `<div class="tblw" tabindex="0"><table><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(v => v === null ? '<td class="nul">NULL</td>' : `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="fine">${plural(t.total, 'row')}${t.total > t.rows.length ? `, first ${t.rows.length} shown` : ''}</p>`;
const TABLES = [['tenants', 'id, name, plan'], ['departments', 'id, name'], ['employees', 'id, name, department_id, salary'], ['customers', 'id, name, city'], ['orders', 'id, customer_id, created_at, amount, status'], ['documents', 'id, tenant_id, title, sha256, pages, created_at'], ['extracted_fields', 'id, document_id, field, value, confidence'], ['jobs', 'id, document_id, model, status, attempts, duration_ms']];
const schema = peek => `<ul class="list">${TABLES.map(([t, c]) => `<li><div class="card" style="padding:12px 16px"><div class="row sp"><b class="mono">${t}</b>${peek ? `<button class="btn line sm" data-a="peek" data-t="${t}">Look</button>` : ''}</div><div class="fine mono" style="font-size:13px!important">${c}</div></div></li>`).join('')}</ul>`;
/* Workspace screens (problems and consoles): full width and height on laptops (problem on the left, editor
   and results on the right, both dividers can be dragged); on phones one pane at a time with tabs at the top
   and the Run button fixed at the bottom. WS keeps each screen's tab, result panel and step-through choices. */
const WS = {};
const wsOf = k => (WS[k] = WS[k] || { tab: 'p', out: 'tests', src: 'mine' });
const IC_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
const wsTabs = (k, tabs) => `<div class="ws-tabs" role="tablist" aria-label="Show">${tabs.map(([t, l, dot]) => `<button role="tab" aria-selected="${wsOf(k).tab === t}" data-a="wstab" data-k="${k}" data-t="${t}">${l}${dot ? `<i class="dot ${dot}" aria-hidden="true"></i>` : ''}</button>`).join('')}</div>`;
const resDot = r => !r || r.busy ? '' : r.pass ? 'ok' : (r.tests && r.tests.length) || r.err ? 'no' : '';
let SQLEXP = {};
function vCode(id) {
  const p = PR(id); if (!p) return vPractice(); const x = it('p:' + id) || {}, h = HINT[id] || 0, sibs = pOf(p.day), nx = sibs[sibs.indexOf(p) + 1], k = 'code-' + id, w = wsOf(k), py = p.lang !== 'sql', exs = p.exs || [];
  if (!py && SQLEXP[id] === undefined) { SQLEXP[id] = null; SQLR.call('expect', { kind: p.kind, sol: p.sol }).then(t => { SQLEXP[id] = t || false; const b = $('#sqlexp'); if (b && route() === k) b.innerHTML = t ? table(t) : ''; }).catch(() => { SQLEXP[id] = false; }); }
  const left = `<div class="ws-h">${crumb('#day-' + p.day + '-code', `Day ${p.day}`)}<button class="btn line sm" data-a="timer" data-l="${esc(p.title)}" data-m="${p.mins}">Start ${p.mins} min</button></div>
  <h1 class="ws-t">${esc(p.title)}</h1><div class="row ws-chips"><span class="chip">${py ? 'Python' : 'SQL'}</span><span class="chip">${p.level}</span>${p.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}${pDone(p) ? `<span class="chip ok">${x.solved ? 'Solved' : 'Done on paper'}</span>` : ''}</div>
  <div class="ask">${md(p.ask)}</div>
  ${exs.length ? `<h2 class="ws-sh">Examples</h2><ol class="exs">${exs.map((e, i) => `<li class="exc" style="--i:${i}"><div class="exh"><b>Example ${i + 1}</b><button class="btn line sm" data-a="exstep" data-id="${id}" data-k="${i}">${IC_PLAY}Step through</button></div><pre class="code ex"><span class="ein">${hl(e.show || e.run, 'py')}</span>\n<span class="eout">→ ${esc(e.out)}</span></pre><p class="why2">${md(e.why).replace(/^<p>|<\/p>$/g, '')}</p></li>`).join('')}</ol>` : p.ex ? `<pre class="code ex">${esc(p.ex)}</pre>` : ''}
  ${!py && p.kind === 'query' ? `<h2 class="ws-sh">Expected result</h2><p class="fine">What the right query returns on the sample data.</p><div id="sqlexp">${SQLEXP[id] ? table(SQLEXP[id]) : SQLEXP[id] === false ? '' : '<p class="fine">Loading…</p>'}</div>` : ''}
  ${!py ? `<details><summary>Tables</summary>${schema()}</details>` : ''}
  ${p.hints.length ? `<div class="card hints">${p.hints.slice(0, h).map((t, i) => `<div class="hint" style="--i:${i}"><b>Hint ${i + 1}</b> ${md(t)}</div>`).join('')}${h < p.hints.length ? `<button class="btn line sm" data-a="hint" data-id="${id}">${h ? 'Another hint' : 'Show a hint'} (${p.hints.length - h} left)</button>` : ''}</div>` : ''}
  ${SHOW[id] || x.solved ? `<details ${SHOW[id] ? 'open' : ''}><summary>Model solution</summary><pre class="code" tabindex="0">${hl(p.sol, p.lang)}</pre>${md(p.why)}${p.big ? `<p><b>Complexity:</b> ${esc(p.big)}</p>` : ''}</details>` : `<button class="lnk" data-a="solution" data-id="${id}">Show the solution</button>`}
  ${pDone(p) && nx ? `<a class="btn sun nextp" href="#code-${nx.id}">Next: ${esc(nx.title)}</a>` : ''}`;
  const r = RES[id], outTabs = py ? [['tests', 'Tests'], ['step', 'Step through']] : [['tests', 'Result']];
  return `<div class="ws" data-ws="${k}" data-tab="${w.tab}" data-out="${w.out}">${wsTabs(k, [['p', 'Problem'], ['c', 'Code'], ['r', py ? 'Result' : 'Result', resDot(r)]])}
  <section class="ws-l" data-pane="p">${left}</section><div class="ws-sx" data-drag="x" aria-hidden="true"></div>
  <section class="ws-r"><div class="ws-c" data-pane="c"><div class="ws-bar"><button class="btn run" data-a="test" data-id="${id}" data-run="ed-${id}">${IC_PLAY}Run tests</button><button class="btn alt sm" data-a="resetcode" data-id="${id}">Start over</button>${pDone(p) ? '' : `<button class="lnk" data-a="paper" data-id="${id}">I solved it on paper</button>`}<span class="fine kb">Ctrl + Enter runs the tests</span></div>${editorHtml('ed-' + id, x.code !== undefined ? x.code : p.start, p.lang, 'Your code')}</div>
  <div class="ws-sy" data-drag="y" aria-hidden="true"></div>
  <div class="ws-o" data-pane="r"><div class="ws-ot" role="tablist">${outTabs.map(([t, l]) => `<button role="tab" aria-selected="${w.out === t}" data-a="outtab" data-k="${k}" data-t="${t}">${l}</button>`).join('')}</div>
  <div class="ws-ob" ${w.out === 'tests' ? '' : 'hidden'} id="res">${r ? testList(r) : `<p class="fine empty-out">Run the tests to see which ones pass.</p>`}</div>
  ${py ? `<div class="ws-ob" ${w.out === 'step' ? '' : 'hidden'}>${stepPick(id)}${vzBox(k)}</div>` : ''}</div></section></div>`;
}
/* Which example to step through, and whose code. The model answer is offered once it has been shown or solved. */
function stepPick(id) {
  const p = PR(id), k = 'code-' + id, w = wsOf(k), x = it('p:' + id) || {}, can = SHOW[id] || x.solved;
  return `<div class="vzpick"><div class="row">${(p.exs || []).map((e, i) => `<button class="chip pick${w.ex === i ? ' on' : ''}" data-a="exstep" data-id="${id}" data-k="${i}">Example ${i + 1}</button>`).join('')}</div>
  <div class="seg sm" role="group" aria-label="Whose code"><button aria-pressed="${w.src !== 'model'}" data-a="vzsrc" data-id="${id}" data-s="mine">My code</button><button aria-pressed="${w.src === 'model'}" data-a="vzsrc" data-id="${id}" data-s="model" ${can ? '' : 'disabled title="Show the solution or solve it first"'}>Model answer</button></div></div>`;
}
function stepEx(id, i, src) {
  const p = PR(id), k = 'code-' + id, w = wsOf(k), x = it('p:' + id) || {}; if (!p.exs || !p.exs[i]) return;
  if (src) w.src = src; if (w.src === 'model' && !(SHOW[id] || x.solved)) w.src = 'mine';
  w.ex = i; w.out = 'step'; w.tab = 'r';
  const mine = (EDIT['ed-' + id] || {}).code; const code = w.src === 'model' ? p.sol : (mine !== undefined ? mine : x.code !== undefined ? x.code : p.start);
  flush(); render(true);
  vzStart(k, { src: code + '\n' + (p.prep || ''), shown: code, ex: p.exs[i].run, note: w.src === 'model' ? '' : 'Write the function, or switch to the model answer once you have seen it.' });
}
const pyWait = () => PY.live ? 'Running…' : 'Getting Python ready. The first time downloads about 13 MB…';
async function doTest(id) {
  const p = PR(id), src = EDIT['ed-' + id].code, box = () => route() === 'code-' + id && $('#res'); if (RES[id] && RES[id].busy) return;
  const w = wsOf('code-' + id); w.out = 'tests'; w.tab = 'r'; wsSync('code-' + id);
  RES[id] = { busy: p.lang === 'sql' ? 'Running…' : pyWait() }; box().innerHTML = testList(RES[id]); runBtn(true);
  const r = await runTests(p, src), was = pDone(p), o = it('p:' + id) || {}; RES[id] = r; const ran = r.tests.length || (r.err && !/^(Could not run|Nothing)/.test(r.err.type));
  if (ran) put('p:' + id, { code: src, tries: (o.tries || 0) + 1, ...(r.pass ? { solved: true, date: o.date || today() } : {}) });
  if (r.pass) { const m = S.items['m:p-' + id]; if (m && !m.gone) put('m:p-' + id, { fixed: true }, true); checkDay(p.day); if (!was) { toast(`${p.title} solved.`); if (route() === 'code-' + id) return render(true); } } else if (ran && (o.tries || 0) + 1 === 3) logMistake('p-' + id, { p: id, cat: 'bug', text: p.title, fix: '' });
  runBtn(false);
  if (box()) { box().innerHTML = testList(r); wsSync('code-' + id); }
  if (r.pass) party();
}
/* Busy state on the Run button; keeps the tab bar's result dot in step. */
function runBtn(on) { document.querySelectorAll('.btn.run').forEach(b => { b.classList.toggle('busy', on); b.disabled = on; }); }
function wsSync(k) {
  const el = document.querySelector(`.ws[data-ws="${k}"]`); if (!el) return; const w = wsOf(k); el.dataset.tab = w.tab; el.dataset.out = w.out;
  el.querySelectorAll('.ws-tabs [data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === w.tab));
  el.querySelectorAll('.ws-ot [data-t]').forEach((b, i) => { b.setAttribute('aria-selected', b.dataset.t === w.out); });
  const bodies = el.querySelectorAll('.ws-ob'), tabs = [...el.querySelectorAll('.ws-ot [data-t]')].map(b => b.dataset.t); bodies.forEach((b, i) => { b.hidden = tabs[i] !== w.out; });
  const id = k.replace(/^code-/, ''), dot = el.querySelector('.ws-tabs [data-t="r"] .dot'), d = resDot(RES[id] || RES[k.replace(/^(py|sql)$/, 'pad-$1')]);
  if (dot) dot.className = 'dot ' + d; else if (d) { const b = el.querySelector('.ws-tabs [data-t="r"]'); if (b) b.insertAdjacentHTML('beforeend', `<i class="dot ${d}" aria-hidden="true"></i>`); }
}

/* ---------- speaking drill ---------- */
let DRILL = null;
function dial(s, max) { const c = 2 * Math.PI * 82, over = s < 0, p = over ? 1 : 1 - s / max; return `<svg class="dial" viewBox="0 0 190 190" role="timer" aria-label="${mmss(Math.abs(s))} ${over ? 'over' : 'left'}"><circle cx="95" cy="95" r="82" fill="none" stroke="var(--ln)" stroke-width="14"/><circle cx="95" cy="95" r="82" fill="none" stroke="${over ? 'var(--no)' : 'var(--hot)'}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 95 95)" ${p ? '' : 'opacity="0"'}/><text x="95" y="111" text-anchor="middle">${over ? '+' : ''}${mmss(Math.abs(s))}</text></svg>`; }
function vSpeak(n, i) {
  const d = D(n); if (!i) { const f = d.speak.findIndex((_, j) => !(it(`s:${n}-${j}`) || {}).n); i = f < 0 ? 1 : f + 1; } const q = d.speak[i - 1], k = `s:${n}-${i - 1}`, x = it(k) || {};
  if (!DRILL || DRILL.k !== k) DRILL = { k, n, i, on: false, shown: false, left: 90, hit: [] };
  return `<div class="wrap narrow"><div class="row sp">${crumb('#day-' + n, `Day ${n}`)}<b>${i} of ${d.speak.length}</b></div><h1 style="font-size:clamp(1.7rem,4.6vw,2.4rem);margin:10px 0 6px">${md(q.q).replace(/<\/?p>/g, '')}</h1>
  ${DRILL.shown ? `<p class="mut">Tick only what you actually said.</p><div class="cks">${q.p.map((t, j) => `<label class="ck"><input type="checkbox" data-c="point" data-j="${j}" ${DRILL.hit[j] ? 'checked' : ''}><span>${md(t).replace(/<\/?p>/g, '')}</span></label>`).join('')}</div>
  <details open><summary>Model answer</summary>${md(q.a)}</details><div class="trap"><b>They may ask next</b>${md(q.f)}</div>
  <label style="display:block;margin-top:18px">What will you say better next time?<textarea class="in" id="snote" maxlength="600">${esc(x.note || '')}</textarea></label>
  <div class="row" style="margin-top:16px"><button class="btn" data-a="spoke">${i < d.speak.length ? 'Save and next question' : 'Save and finish'}</button><button class="btn alt" data-a="respeak">Try again</button></div>`
  : `<p class="mut">Answer aloud for 60 to 120 seconds, as you would in the interview. Finish with one trade-off or failure mode.</p><div id="dial">${dial(DRILL.left, 90)}</div><div class="row" style="justify-content:center"><button class="btn" data-a="speakgo">${DRILL.on ? 'Pause' : DRILL.left < 90 ? 'Continue' : 'Start speaking'}</button><button class="btn alt" data-a="points">I’m done, show the points</button></div>`}</div>`;
}
function tickDrill() { if (!DRILL || !DRILL.on || DRILL.shown || !/^speak-/.test(route())) return; DRILL.left -= .5; const d = $('#dial'); if (d && Number.isInteger(DRILL.left)) d.innerHTML = dial(DRILL.left, 90); }

/* ---------- project and recall ---------- */
function vProject(n) { const p = D(n).project, x = it('w:' + n) || {}, a = x.a || []; return dayHead(n, esc(p.t), p.b, crumb('#day-' + n, `Day ${n}`)) + `<div class="wrap narrow"><p class="mut">Write short notes, then say it aloud. Never quote numbers you didn’t measure; say how you would measure them.</p><div class="stack">${p.p.map((t, j) => `<label>${esc(t)}<textarea class="in" data-w="${n}" data-j="${j}" id="w-${n}-${j}" style="min-height:92px" maxlength="1500">${esc(a[j] || '')}</textarea></label>`).join('')}</div><div class="row" style="margin-top:18px"><button class="btn" data-a="projdone" data-n="${n}">${x.done ? 'Saved' : 'I’ve written it and said it aloud'}</button></div></div>`; }
let RV = {};
function vRecall(n) { return dayHead(n, 'End-of-day test', 'Closed book. Answer in your head or on paper, then check.', crumb('#day-' + n, `Day ${n}`)) + `<div class="wrap narrow stack">${D(n).recall.map((q, i) => { const k = `${n}-${i}`, x = it('r:' + k); return `<div class="card"><h3>${md(q.q).replace(/<\/?p>/g, '')}</h3>${RV[k] ? `<div class="les" style="font-size:1rem">${md(q.a)}</div><p style="margin-top:14px"><b>How did you do?</b></p><div class="row"><button class="btn sm ${x && x.ok === 1 ? '' : 'alt'}" data-a="recall" data-k="${k}" data-v="1">I had it</button><button class="btn sm ${x && x.ok === 0 ? '' : 'alt'}" data-a="recall" data-k="${k}" data-v="0">I missed something</button></div>` : `<div class="row"><button class="btn sm" data-a="reveal" data-k="${k}">Check my answer</button>${x ? `<span class="chip ${x.ok ? 'ok' : 'no'}">${x.ok ? 'Had it last time' : 'Missed last time'}</span>` : ''}</div>`}</div>`; }).join('')}<div><a class="btn alt" href="#day-${n}">Back to day ${n}</a></div></div>`; }

/* ---------- practice ---------- */
let PF = { lang: 'all', left: false, q: '' };
function vPractice() {
  const L = C.problems.filter(p => (PF.lang === 'all' || p.lang === PF.lang) && (!PF.left || !pDone(p)) && (!PF.q || (p.title + ' ' + p.tags.join(' ')).toLowerCase().includes(PF.q.toLowerCase()))), wrong = mistakes().filter(m => m.q && !m.fixed).length;
  return `<div class="wrap"><h1>Practice</h1><div class="trio">${[['quicktest', 'bolt', 'Quick test', '20 mixed questions in 20 minutes', 1], ['wrongquiz', 'fix', 'Fix my mistakes', wrong ? plural(wrong, 'question') + ' you got wrong' : 'No wrong answers waiting', 4], ['randspeak', 'dice', 'Surprise question', 'One random interview question, 90 seconds', 3]].map(([a, ic, t, x, c]) => `<button data-a="${a}" style="--d:${DC[c]}"><span class="pic">${PIC[ic]}</span><span><b>${t}</b><small>${x}</small></span></button>`).join('')}</div>
  <div class="sec"><h2>Quizzes by topic</h2><ul class="list grid2">${C.days.map(d => { const q = qOf(d.n).map(x => it('q:' + x.id)).filter(Boolean), t = q.filter(x => x.last).length; return `<li><a class="it" href="#quiz-${d.n}"><span class="tick" style="background:${DC[d.n - 1]};border-color:${DC[d.n - 1]};color:#231028;font:800 14px var(--fd)">${d.n}</span><span><b>${esc(d.title)}</b><small>${q.length ? `${t} of 10 right last time` : '10 questions'}</small></span></a></li>`; }).join('')}</ul></div>
  <div class="sec"><div class="row sp" style="margin-bottom:14px"><h2>Problems</h2><span class="mut">${C.problems.filter(pDone).length} of ${C.problems.length} done</span></div><div class="row" style="margin-bottom:14px"><div class="seg" role="group" aria-label="Language">${[['all', 'All'], ['py', 'Python'], ['sql', 'SQL']].map(([k, l]) => `<button data-a="pf" data-k="${k}" aria-pressed="${PF.lang === k}">${l}</button>`).join('')}</div><label class="ck" style="padding:9px 14px"><input type="checkbox" data-c="left" ${PF.left ? 'checked' : ''}><span>Not done yet</span></label><input type="search" id="pq" placeholder="Search problems" aria-label="Search problems" value="${esc(PF.q)}" style="flex:1 1 200px;width:auto"></div><div id="plist">${plist(L)}</div></div></div>`;
}
const plist = L => L.length ? `<ul class="list grid2">${L.map(probItem).join('')}</ul>` : '<p class="mut">No problems match.</p>';

/* ---------- mistakes ---------- */
const CATS = { concept: 'Concept gap', bug: 'Coding bug', talk: 'Explaining it' };
const mistakes = () => Object.entries(S.items).filter(([k, v]) => k.startsWith('m:') && !v.gone).map(([k, v]) => ({ k, ...v })).sort((a, b) => b.at - a.at);
let MF = 'open';
function vMistakes() {
  const all = mistakes(), L = all.filter(m => MF === 'open' ? !m.fixed : MF === 'fixed' ? m.fixed : m.cat === MF);
  return `<div class="wrap narrow">${crumb('#today', 'Today')}<h1>Mistake log</h1><p class="mut" style="margin:10px 0 18px">Wrong quiz answers arrive here on their own. Add your own too, with the corrected principle, and you have a revision sheet.</p>
  <details style="margin-bottom:18px"><summary>Add a mistake</summary><form data-f="mistake" class="stack"><label>What went wrong?<input name="text" type="text" id="mt" maxlength="300" required></label><label>The corrected principle<textarea class="in" name="fix" id="mx" maxlength="600" style="min-height:80px"></textarea></label><label>Type<select name="cat" id="mc">${Object.entries(CATS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label><div><button class="btn sm">Add to the log</button></div></form></details>
  <div class="row sp" style="margin-bottom:14px"><div class="seg" role="group" aria-label="Show">${[['open', 'To fix'], ['fixed', 'Fixed'], ...Object.entries(CATS)].map(([k, l]) => `<button data-a="mf" data-k="${k}" aria-pressed="${MF === k}">${l}</button>`).join('')}</div>${all.length ? '<button class="btn alt sm" data-a="copysheet">Copy revision sheet</button>' : ''}</div>
  <div class="stack">${L.map(m => `<div class="card"><div class="row sp"><span class="chip">${CATS[m.cat] || CATS.concept}</span><span class="fine">${nice(m.d)}</span></div><h3 style="margin:10px 0 6px">${md(m.text).replace(/<\/?p>/g, '')}</h3>${m.fix ? md(m.fix) : ''}<div class="row" style="margin-top:12px">${m.q && !m.fixed ? `<button class="btn sm" data-a="oneq" data-q="${esc(m.q)}">Try again</button>` : m.p ? `<a class="btn sm" href="#code-${esc(m.p)}">Open problem</a>` : ''}<button class="btn line sm" data-a="mfix" data-k="${esc(m.k)}">${m.fixed ? 'Not fixed yet' : 'Mark fixed'}</button><button class="lnk" data-a="mdel" data-k="${esc(m.k)}">Delete</button></div></div>`).join('') || '<p class="mut">Nothing here.</p>'}</div></div>`;
}

/* ---------- consoles ---------- */
const MINI = {
  py: () => `<span class="mini"><i class="hc"># three calls, one wait</i>\n<i class="hk">await</i> asyncio.<i class="hf">gather</i>(a, b, c)\n<b>0.4 s</b> instead of 1.2 s</span>`,
  sql: () => `<span class="mini tb"><span><i>customer</i><i>total</i><i>rnk</i></span><span><i>Jade Cafe</i><i>4,180</i><i>1</i></span><span><i>Blue Kite</i><i>2,640</i><i>2</i></span></span>`,
  api: () => `<span class="mini st"><i style="background:#5FD39B">202</i><i style="background:#FFB52E">401</i><i style="background:#FF9EC4">403</i><i style="background:#FF8F6B">409</i><i style="background:#8FC1FF">429</i></span>`,
  inc: () => `<span class="mini"><svg viewBox="0 0 220 62" preserveAspectRatio="none" aria-hidden="true"><path d="M0 52H88C112 52 118 14 150 11S190 8 220 8V62H0z" fill="#FF5B3A" opacity=".3"/><path d="M0 52H88C112 52 118 14 150 11S190 8 220 8" fill="none" stroke="#FF8F6B" stroke-width="4" vector-effect="non-scaling-stroke"/></svg><b>p95 4,000 ms</b></span>` };
const ctile = (href, c, name, text, mini, foot) => `<a class="ctile" style="--d:${DC[c]}" href="${href}">${mini}<span class="tx"><b>${name}</b><span>${text}</span>${foot ? `<em>${foot}</em>` : ''}</span></a>`;
const consoleTiles = () => [
  ctile('#py', 0, 'Python', 'Real Python 3.12 on your own device.', MINI.py()),
  ctile('#sql', 2, 'SQL', 'A made-up company with 8 tables. Break it, then reset it.', MINI.sql()),
  ctile('#api', 3, 'API', 'Send requests and earn every status code.', MINI.api(), `${API_MISSIONS.filter(m => it('a:' + m.id)).length} of ${API_MISSIONS.length} missions`),
  ctile('#incidents', 6, 'Incident room', 'Production is on fire. Pick five actions, in order.', MINI.inc(), `${C.incidents.filter(x => it('i:' + x.id)).length} of ${C.incidents.length} handled`)];
const vConsoles = () => `<div class="wrap"><h1>Consoles</h1><p class="mut" style="margin:10px 0 22px">Safe places to practise. All companies, people and documents are made up, and nothing you run leaves your device.</p><div class="grid2">${consoleTiles().join('')}</div></div>`;
const SNIP = { py: [['LRU timing', `import time, random
cache = {}
t = time.perf_counter()
for i in range(100_000):
    cache[random.randrange(500)] = i
print(f"{(time.perf_counter() - t) * 1000:.0f} ms")`], ['gather vs one by one', `import asyncio, time

async def call(name, seconds):
    await asyncio.sleep(seconds)
    return name

t = time.perf_counter()
for n in "abc":
    await call(n, 0.4)
print("one by one:", round(time.perf_counter() - t, 1), "s")

t = time.perf_counter()
await asyncio.gather(*(call(n, 0.4) for n in "abc"))
print("gather:    ", round(time.perf_counter() - t, 1), "s")`], ['Shallow copy bug', `import copy
base = {"limits": {"rpm": 60}}
a, b = base.copy(), copy.deepcopy(base)
a["limits"]["rpm"] = 5
b["limits"]["rpm"] = 99
print(base)   # which copy changed it?`], ['Two async tasks racing', `import asyncio
stock = 1
async def buy(who):
    global stock
    if stock > 0:               # check
        await asyncio.sleep(0)  # someone else runs here
        stock -= 1              # act
        print(who, "bought it")
await asyncio.gather(buy("Asha"), buy("Ravi"))
print("stock:", stock)`]],
  sql: [['Orders by status', 'SELECT status, COUNT(*) AS orders, SUM(amount) AS total\nFROM orders\nGROUP BY status;'], ['RANK vs DENSE_RANK', 'SELECT name, salary,\n       RANK()       OVER (ORDER BY salary DESC) AS rnk,\n       DENSE_RANK() OVER (ORDER BY salary DESC) AS dense\nFROM employees\nWHERE salary IS NOT NULL;'], ['NOT IN and NULL', '-- Why is this empty?\nSELECT id, name FROM customers\nWHERE id NOT IN (SELECT customer_id FROM orders);'], ['Plan with an index', 'CREATE INDEX IF NOT EXISTS idx_try ON orders (customer_id, created_at);\nEXPLAIN QUERY PLAN\nSELECT * FROM orders WHERE customer_id = 3 ORDER BY created_at DESC;']] };
const PAD = lang => 'mr.pad.' + lang;
function vPad(lang) {
  const code = lsGet(PAD(lang)) || SNIP[lang][lang === 'py' ? 1 : 0][1], r = RES['pad-' + lang], k = lang, w = wsOf(k), py = lang === 'py';
  if (w.tab === 'p') w.tab = 'c';
  const tabs = py ? [['c', 'Code'], ['r', 'Output', resDot(r)]] : [['c', 'Query'], ['r', 'Result', resDot(r)], ['t', 'Tables']];
  const outTabs = py ? [['tests', 'Output'], ['step', 'Step through']] : [['tests', 'Result']];
  return `<div class="ws pad ${py ? 'py' : 'sq'}" data-ws="${k}" data-tab="${w.tab}" data-out="${w.out}">${wsTabs(k, tabs)}
  ${py ? '' : `<section class="ws-l" data-pane="t"><div class="ws-h">${crumb('#consoles', 'Consoles')}</div><h2 class="ws-sh">Tables</h2><p class="fine">Tap Look to see the first rows.</p>${schema(true)}</section><div class="ws-sx" data-drag="x" aria-hidden="true"></div>`}
  <section class="ws-r"><div class="ws-c" data-pane="c"><div class="ws-bar">${py ? crumb('#consoles', 'Consoles') : `<span class="phone-only">${crumb('#consoles', 'Consoles')}</span>`}<h1 class="ws-t sm">${py ? 'Python console' : 'SQL console'}</h1><label class="exsel">Examples <select id="snip" data-l="${lang}"><option value="">Choose…</option>${SNIP[lang].map((x, i) => `<option value="${i}">${esc(x[0])}</option>`).join('')}</select></label></div>
  ${editorHtml('pad-' + lang, code, lang, 'Your code')}
  <div class="ws-bar bot"><button class="btn run" data-a="pad" data-l="${lang}" data-run="pad-${lang}">${IC_PLAY}Run</button>${py ? '<button class="btn alt sm" data-a="padstep">Step through</button><button class="btn alt sm" data-a="stop">Stop</button>' : '<button class="btn alt sm" data-a="explain">Explain plan</button><button class="btn alt sm" data-a="resetdb">Reset the data</button>'}<span class="fine kb">Ctrl + Enter also runs</span></div></div>
  <div class="ws-sy" data-drag="y" aria-hidden="true"></div>
  <div class="ws-o" data-pane="r"><div class="ws-ot" role="tablist">${outTabs.map(([t, l]) => `<button role="tab" aria-selected="${w.out === t}" data-a="outtab" data-k="${k}" data-t="${t}">${l}</button>`).join('')}</div>
  <div class="ws-ob" ${w.out === 'tests' ? '' : 'hidden'} id="res">${r ? padOut(r) : `<p class="fine empty-out">${py ? 'Press Run to see what your code prints, or Step through to watch it run line by line.' : 'Press Run to see the rows your query returns.'}</p>`}</div>
  ${py ? `<div class="ws-ob" ${w.out === 'step' ? '' : 'hidden'}>${vzBox('pad')}</div>` : ''}</div></section></div>`;
}
function padOut(r) { if (!r) return ''; if (r.busy) return `<p class="fine" role="status" style="margin-top:12px">${esc(r.busy)}</p>`; if (r.sql) return `<div role="status">${r.sql.length ? r.sql.map(table).join('') : `<div class="con">Done.${r.changed ? ` ${plural(r.changed, 'row')} changed.` : ''}</div>`}</div>`; return `<div class="con" role="status" tabindex="0">${esc(r.out || '')}${r.err ? `${r.out ? '\n' : ''}<span class="er">${esc(r.err.trace || r.err.type + ': ' + r.err.msg)}</span>` : r.out ? '' : 'Finished. Nothing was printed.'}</div>`; }
async function runPad(lang, src, explain) {
  const k = 'pad-' + lang, w = wsOf(lang), show = r => { RES[k] = r; if (route() === lang && $('#res')) { $('#res').innerHTML = padOut(r); wsSync(lang); } }; if (RES[k] && RES[k].busy) return; w.out = 'tests'; w.tab = 'r'; wsSync(lang); runBtn(true); show({ busy: lang === 'py' ? pyWait() : 'Running…' });
  try { if (lang === 'py') show(await PY.call('run', { src }, 20000)); else if (explain) show({ out: (await SQLR.call('plan', src.replace(/;\s*$/, ''))).join('\n') }); else { const r = await SQLR.call('run', src); show({ sql: r.res, changed: r.changed }); } studied(); save(); }
  catch (e) { show({ err: { type: e.stopped ? 'Stopped' : lang === 'sql' ? 'SQL error' : 'Error', msg: e.message } }); }
  runBtn(false);
}
let AP = null, SIM = null;
function vApi() {
  SIM = SIM || createApi(); AP = AP || { as: 'asha', method: 'GET', path: '/documents?limit=5', body: '', key: 'retry-1', log: [], out: null }; const o = AP.out, done = API_MISSIONS.filter(m => it('a:' + m.id));
  const resp = a => `<div class="card" style="margin-top:12px"><div class="row sp"><span class="code3" style="color:${a.status < 300 ? 'var(--ok)' : 'var(--no)'}">${a.status}</span><span class="chip">${esc({ 200: 'OK', 202: 'Accepted', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 422: 'Unprocessable Content', 429: 'Too Many Requests', 503: 'Service Unavailable' }[a.status] || '')}</span></div><div class="con" tabindex="0">${Object.entries(a.headers).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join('\n')}${a.body ? '\n\n' + esc(JSON.stringify(a.body, null, 2)) : ''}</div></div>`;
  return `<div class="wrap">${crumb('#consoles', 'Consoles')}<h1>API console</h1><p class="mut" style="margin:10px 0 20px">A document-processing service with two tenants, Acme and Globex. It runs inside this page.</p><div class="apis"><section><div class="card stack">
  <label>Send as<select id="aas">${Object.entries(API_USERS).map(([k, u]) => `<option value="${k}" ${AP.as === k ? 'selected' : ''}>${esc(u.label)}</option>`).join('')}</select></label><label>Example request<select id="aex"><option value="">Choose…</option>${API_ENDPOINTS.map((e, i) => `<option value="${i}">${esc(e[0] + ' ' + e[1].split('?')[0] + ': ' + e[3])}</option>`).join('')}</select></label>
  <div class="reqline"><select id="amethod" class="mono" aria-label="Method">${['GET', 'POST', 'DELETE', 'PUT'].map(m => `<option ${AP.method === m ? 'selected' : ''}>${m}</option>`).join('')}</select><input type="text" id="apath" value="${esc(AP.path)}" aria-label="Path" spellcheck="false" autocapitalize="none"></div>
  ${AP.method === 'POST' ? `<label>Idempotency-Key<input type="text" class="mono" id="akey" value="${esc(AP.key)}" spellcheck="false" autocapitalize="none"></label><label>JSON body<textarea class="in mono" id="abody" spellcheck="false" autocapitalize="none">${esc(AP.body)}</textarea></label>` : ''}
  <div class="row"><button class="btn" data-a="send">Send</button><button class="btn alt" data-a="send2">Send twice at once</button></div></div>
  <div id="aout" role="status">${o ? o.map(resp).join('') : '<div class="card aempty"><b>Response</b><p class="fine">Send a request to see the status code, headers and body here. Try the missions on the right.</p></div>'}</div>${AP.log.length ? `<h3 style="margin:18px 0 0">Server log</h3><div class="con" tabindex="0">${AP.log.map(esc).join('\n')}</div>` : ''}</section>
  <aside><div class="row sp" style="margin-bottom:12px"><h2>Missions</h2><b>${done.length} of ${API_MISSIONS.length}</b></div><ul class="list">${API_MISSIONS.map(m => { const ok = it('a:' + m.id); return `<li><div class="it" style="cursor:default">${tick(ok)}<span><b>${esc(m.t)}</b><small>${esc(ok ? m.why : m.d)}</small></span></div></li>`; }).join('')}</ul></aside></div></div>`;
}
function readApi() { if (!$('#apath')) return; AP.as = $('#aas').value; AP.method = $('#amethod').value; AP.path = $('#apath').value; if ($('#abody')) { AP.body = $('#abody').value; AP.key = $('#akey').value.trim(); } }
function sendApi(twice) {
  readApi(); if (!AP.path.startsWith('/')) AP.path = '/' + AP.path; const r = { as: AP.as, method: AP.method, path: AP.path.trim(), body: AP.method === 'POST' ? AP.body : '', key: AP.method === 'POST' ? AP.key : '' }, outs = [SIM.send(r)]; if (twice) outs.push(SIM.send(r)); AP.out = outs; AP.log = [...outs.map(o => o.log).reverse(), ...AP.log].slice(0, 12);
  const won = API_MISSIONS.filter(m => !it('a:' + m.id) && outs.some(a => m.ok({ r, a, both: twice ? outs : null }))); for (const m of won) put('a:' + m.id, { done: true }); studied(); save(); render(true); if (won.length) toast('Mission done: ' + won.map(m => m.t).join(', ')); const o = $('#aout'); if (o) o.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
const vIncidents = () => `<div class="wrap narrow">${crumb('#consoles', 'Consoles')}<h1>Incident room</h1><p class="mut" style="margin:10px 0 20px">Order matters. Some actions feel right and make it worse.</p><ul class="list">${C.incidents.map(x => { const b = it('i:' + x.id); return `<li><a class="it" href="#incident-${x.id}">${tick(b)}<span><b>${esc(x.title)}</b><small>${esc(x.brief)}</small></span>${b ? `<span class="chip ${b.best >= 80 ? 'ok' : 'warn'}">${b.best}%</span>` : ''}</a></li>`; }).join('')}</ul></div>`;
let IN = null;
function spark(v) { const m = Math.max(...v) || 1, p = v.map((y, i) => `${i / (v.length - 1) * 100},${40 - y / m * 36}`); return `<svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,42 ${p.join(' ')} 100,42" fill="var(--hot)" opacity=".18"/><polyline points="${p.join(' ')}" fill="none" stroke="var(--hot)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`; }
const inScore = (x, picks) => Math.round(picks.reduce((s, a, i) => { const g = x.actions[a].ideal; return s + (g === i + 1 ? 20 : g > 0 ? Math.abs(g - i - 1) === 1 ? 16 : 10 : g === 0 ? 3 : 0); }, 0));
function vIncident(id) {
  const x = C.incidents.find(y => y.id === id); if (!x) return vIncidents(); if (!IN || IN.id !== id) IN = { id, picks: [], order: shuffle(x.actions.map((_, i) => i)) }; const done = IN.picks.length === 5, sc = inScore(x, IN.picks);
  const ideal = x.actions.filter(a => a.ideal > 0).sort((a, b) => a.ideal - b.ideal);
  return `<div class="wrap">${crumb('#incidents', 'Incident room')}<h1>${esc(x.title)}</h1><p style="margin:10px 0 18px;max-width:64ch"><b>${esc(x.when)}.</b> ${esc(x.brief)}</p><div class="mets">${x.metrics.map(([n, u, v]) => `<div class="met"><span class="fine">${esc(n)}</span><b>${v[v.length - 1].toLocaleString('en-IN')}<small> ${esc(u)}</small></b>${spark(v)}<span class="fine">was ${v[0]}</span></div>`).join('')}</div>
  <div class="stack sec" style="max-width:820px">${IN.picks.map((a, i) => { const c = x.actions[a], g = c.ideal; return `<div class="ev"><div class="row sp"><h3>${i + 1}. ${esc(c.t)}</h3><span class="chip ${g > 0 ? (Math.abs(g - i - 1) <= 1 ? 'ok' : 'warn') : 'no'}">${g === i + 1 ? 'Right on time' : g > 0 ? (g > i + 1 ? 'Good, a little early' : 'Good, a little late') : g === 0 ? 'Not now' : 'Made it worse'}</span></div><div style="margin-top:10px">${md(c.e)}<p class="mut">${esc(c.r)}</p></div></div>`; }).join('')}
  ${done ? `<div class="card" id="inend"><p class="score" style="font-size:4rem">${sc}<small>%</small></p><h3 style="margin-top:14px">The lesson</h3><p>${esc(x.lesson)}</p><h3 style="margin:16px 0 6px">A strong order</h3><ol>${ideal.map(a => `<li>${esc(a.t)}</li>`).join('')}</ol><div class="row" style="margin-top:16px"><button class="btn" data-a="inagain">Try again</button><a class="btn alt" href="#incidents">Other incidents</a></div></div>` : `<h2>Action ${IN.picks.length + 1} of 5: what do you do?</h2>${IN.order.filter(a => !IN.picks.includes(a)).map(a => `<button class="act" data-a="act" data-i="${a}">${esc(x.actions[a].t)}</button>`).join('')}`}</div></div>`;
}

/* ---------- final exam ---------- */
const EX = () => it('e:draft'); let EXQ = 'A1', exT = null;
const exLeft = x => x.start / 1000 + C.exam.mins * 60 - Date.now() / 1000;
const exProb = q => q.code ? C.exam.code.find(c => c.id === q.code) : q.sql ? PR(q.sql) : null;
const exHas = a => !!(a && (a.text && a.text.trim() || a.parts && a.parts.some(t => t && t.trim()) || a.p && a.p.some(t => t && t.trim()) || a.code !== undefined));
function vExam() {
  const x = EX(); if (x && x.stage === 'mark') return vMark(x); if (x) return vExamRun(x);
  const past = finals(), quick = Object.entries(S.items).filter(([k, v]) => k.startsWith('e:') && v.kind === 'quick' && !v.gone).map(([, v]) => v).sort((a, b) => b.at - a.at), best = past.length ? Math.max(...past.map(p => p.total)) : null, E = C.exam;
  return `<section class="hero"><div class="wrap"><div class="hx"><div><h1>The final exam</h1><p style="margin-top:10px">Deliberately difficult. It tests whether you can reason, code, design and defend decisions under pressure.</p><div class="row go"><button class="btn big" data-a="exstart">${past.length ? 'Take it again' : 'Start the exam'}</button></div></div><span class="scene" style="--d:${DC[6]}">${ART_DAY[6]}</span></div><div style="display:flex;gap:4px;margin:24px 0 8px;height:56px">${E.sections.map((s, i) => `<div style="flex:${s.mins};background:${DC[i]};color:#231028;border-radius:12px;display:grid;place-items:center;font:800 1.3rem var(--fd)" title="${esc(s.name)}">${s.k}</div>`).join('')}</div><p>${E.mins} minutes, ${E.total} points${best !== null ? `. Your best: <b>${best}</b>` : ''}</p></div></section>
  <div class="wrap"><div class="cols"><section><h2 style="margin-bottom:14px">Sections</h2><ul class="list">${E.sections.map((s, i) => `<li><div class="it" style="cursor:default"><span class="tick" style="background:${DC[i]};border-color:${DC[i]};color:#231028;font:800 14px var(--fd)">${s.k}</span><span><b>${esc(s.name)}</b><small>${s.mins} min</small></span><b>${s.pts} pts</b></div></li>`).join('')}</ul>${past.length || quick.length ? `<div class="sec"><h2>Your results</h2><ul class="list">${past.slice().reverse().map(p => `<li><a class="it" href="#result-${p.k.slice(2)}"><span class="chip ${p.total >= 80 ? 'ok' : p.total >= 60 ? 'warn' : 'no'}">${p.total}</span><span><b>Final exam</b><small>${nice(p.date)} · ${hm(p.mins)}</small></span></a></li>`).join('')}${quick.slice(0, 8).map(p => `<li><div class="it" style="cursor:default"><span class="chip">${p.total}/${p.max}</span><span><b>Quick test</b><small>${nice(p.date)} · ${hm(p.mins)}</small></span></div></li>`).join('')}</ul></div>` : ''}</section>
  <aside class="card"><h3>Rules</h3><ul>${E.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul><h3 style="margin-top:18px">How it’s marked</h3><p>Code and SQL are tested automatically. For written answers you compare yours with a checklist, honestly, one point at a time.</p><p class="mut">The clock keeps running if you leave. Your answers are saved as you type.</p></aside></div></div>`;
}
function exNav(x, cur) { return `<div class="qnav">${C.exam.qs.map(q => `<a href="#exam-${q.id}" class="${exHas((x.ans || {})[q.id]) ? 'has' : ''}${q.id === cur ? ' cur' : ''}" aria-label="Question ${q.id}${exHas((x.ans || {})[q.id]) ? ', answered' : ''}">${q.id}</a>`).join('')}</div>`; }
function vExamRun(x) {
  const q = C.exam.qs.find(y => y.id === EXQ) || C.exam.qs[0], a = (x.ans || {})[q.id] || {}, p = exProb(q), sec = C.exam.sections.find(s => s.k === q.s), i = C.exam.qs.indexOf(q);
  return `<div class="exbar"><div>${exNav(x, q.id)}<span class="clock" id="exclock" role="timer">${mmss(exLeft(x))}</span></div></div><div class="wrap"><div class="row sp" style="margin-bottom:6px"><span class="mut">Section ${sec.k}: ${esc(sec.name)}</span><b>${plural(q.pts, 'point')}${q.mins ? ` · ${q.mins} min` : ''}</b></div><div class="${p ? 'work' : 'narrow'}" ${p ? '' : 'style="max-width:820px"'}><section class="${p ? 'st' : ''}"><h1 style="font-size:2rem;margin-bottom:14px">${q.id}. ${esc(q.title)}</h1>${md(q.ask)}${q.sql ? `<details style="margin-top:12px"><summary>Tables</summary>${schema()}</details>` : ''}</section>
  <section class="stack" style="${p ? '' : 'margin-top:18px'}">${q.predict ? `<fieldset style="border:0;padding:0;margin:0" class="stack"><legend style="font-weight:700;margin-bottom:8px">The four printed lines</legend>${q.predict.map((_, j) => `<input type="text" class="mono" data-x="p" data-j="${j}" id="x-p${j}" aria-label="Line ${j + 1}" placeholder="Line ${j + 1}" value="${esc((a.p || [])[j] || '')}" autocapitalize="none" spellcheck="false">`).join('')}</fieldset>` : ''}
  ${p ? `<div>${editorHtml('ex-' + q.id, a.code !== undefined ? a.code : p.start, p.lang === 'sql' ? 'sql' : 'py', 'Your code', q.id === 'A1')}<div class="row" style="margin-top:10px"><button class="btn alt sm" data-a="exrun" data-run="ex-${q.id}">Run my code</button><span class="fine">Runs without marking. Add your own test ${q.sql ? 'queries' : 'prints'}.</span></div><div id="res">${padOut(RES['ex-' + q.id])}</div></div>` : ''}
  ${q.parts ? q.parts.map((t, j) => `<label>${esc(t)}<textarea class="in" data-x="parts" data-j="${j}" id="x-d${j}" maxlength="4000">${esc((a.parts || [])[j] || '')}</textarea></label>`).join('') : q.text ? `<label>${esc(q.text)}<textarea class="in" data-x="text" id="x-t" style="min-height:${p ? 120 : 260}px" maxlength="8000">${esc(a.text || '')}</textarea></label>` : ''}
  <div class="row sp">${i ? `<a class="btn alt" href="#exam-${C.exam.qs[i - 1].id}">Previous</a>` : '<span></span>'}${i < C.exam.qs.length - 1 ? `<a class="btn" href="#exam-${C.exam.qs[i + 1].id}">Next question</a>` : '<button class="btn" data-a="exsubmit">Submit exam</button>'}</div></section></div><div class="sec row"><button class="btn line sm" data-a="exsubmit">Submit exam</button><button class="lnk" data-a="exquit">Give up this attempt</button></div></div>`;
}
function setAns(id, o) { const x = EX(); if (!x || x.stage !== 'run') return; const ans = Object.assign({}, x.ans); ans[id] = Object.assign({}, ans[id], o); put('e:draft', { ans }); }
function tickExam() { if (!S || !C) return; const x = EX(); if (!x || x.stage !== 'run') return; const s = exLeft(x), c = $('#exclock'); if (c) { c.textContent = mmss(s); c.classList.toggle('low', s < 600); } if (s <= 0 && !exT) { exT = 1; toast('Time’s up. Your exam has been submitted.'); submitExam(); } }
async function submitExam() {
  const x = EX(); if (!x || x.stage !== 'run') return; const mins = Math.min(C.exam.mins, Math.max(1, Math.round((Date.now() - x.start) / 60000)));
  put('e:draft', { stage: 'mark', mins, auto: {}, tick: {} }); if (route().startsWith('exam')) { if (route() !== 'exam') location.hash = 'exam'; else render(); } await gradeExam();
}
let grading = false;
async function gradeExam() {
  if (grading) return; grading = true; const x = EX(); if (!x) { grading = false; return; } const auto = Object.assign({}, x.auto), same = s => String(s || '').replace(/\s/g, '').replace(/"/g, "'");
  for (const q of C.exam.qs) {
    const a = (x.ans || {})[q.id] || {}, o = auto[q.id] || (auto[q.id] = {}), p = exProb(q);
    if (q.predict) o.predict = q.predict.filter((w, j) => same((a.p || [])[j]) === same(w)).length * q.predictPts / q.predict.length;
    if (p && !o.done) { if (a.code === undefined || a.code.trim() === p.start.trim()) { o.code = 0; o.note = 'No code was written.'; o.done = 1; } else { const r = await runTests({ ...p, lang: q.sql ? 'sql' : 'py' }, a.code); if (r.err && r.err.type === 'Could not run') { o.fail = 1; o.note = r.err.msg; } else { const ok = r.tests.filter(t => t.ok).length, n = q.sql ? 3 : p.cases.length + p.checks.length; o.code = r.pass ? q.codePts : Math.floor(ok / n * q.codePts * 2) / 2; if (!r.pass && o.code === q.codePts) o.code -= .5; o.note = r.err ? `${r.err.type}: ${r.err.msg}` : `${ok} of ${Math.max(n, r.tests.length)} tests passed.`; o.bad = r.tests.filter(t => !t.ok).map(t => t.name).slice(0, 4); o.fail = 0; o.done = 1; } } }
  }
  grading = false; if (EX() && EX().stage === 'mark') { put('e:draft', { auto, graded: true }); if (route() === 'exam') render(true); }
}
const qScore = (x, q) => { const o = (x.auto || {})[q.id] || {}, t = (x.tick || {})[q.id] || []; return (o.predict || 0) + (o.code || 0) + (q.rubric || []).reduce((s, r, j) => s + r[0] * (t[j] || 0), 0); };
const total = x => Math.round(C.exam.qs.reduce((s, q) => s + qScore(x, q), 0) * 2) / 2;
function answerView(q, a) { a = a || {}; return `${a.p ? `<p><b>Your output lines</b></p><div class="con">${a.p.map(t => esc(t || '–')).join('\n')}</div>` : ''}${a.code !== undefined ? `<pre class="code" tabindex="0">${hl(a.code, q.sql ? 'sql' : 'py')}</pre>` : ''}${a.parts ? a.parts.map((t, j) => t ? `<p><b>${esc(q.parts[j])}</b><br>${esc(t).replace(/\n/g, '<br>')}</p>` : '').join('') : ''}${a.text ? `<p>${esc(a.text).replace(/\n/g, '<br>')}</p>` : ''}${exHas(a) ? '' : '<p class="mut">You didn’t answer this one.</p>'}`; }
function markCard(x, q, live) {
  const o = (x.auto || {})[q.id] || {}, t = (x.tick || {})[q.id] || [], p = exProb(q);
  return `<div class="card" id="mk-${q.id}"><div class="row sp"><h2>${q.id}. ${esc(q.title)}</h2><b class="chip" data-qs="${q.id}">${qScore(x, q)} / ${q.pts}</b></div><details style="margin:14px 0"><summary>Your answer</summary>${answerView(q, (x.ans || {})[q.id])}</details><details style="margin-bottom:14px"><summary>Answer guide</summary>${md(q.guide)}${p ? `<pre class="code" tabindex="0">${hl(p.sol, q.sql ? 'sql' : 'py')}</pre>` : ''}</details>
  ${q.predict ? `<div class="rub"><span>Printed output</span><b>${o.predict || 0} / ${q.predictPts}</b></div>` : ''}${p ? `<div class="rub"><span>${q.sql ? 'Query' : 'Code'} tests<br><span class="fine">${esc(o.note || (live ? 'Running…' : ''))}${o.bad && o.bad.length ? ' Failed: ' + esc(o.bad.join('; ')) : ''}</span></span><b>${o.code || 0} / ${q.codePts}</b></div>` : ''}
  ${q.rubric.map((r, j) => `<div class="rub"><span>${esc(r[1])}</span>${live ? `<span class="tri" role="group" aria-label="Points for: ${esc(r[1])}">${[[0, '0'], [.5, '½'], [1, '1']].map(([v, l]) => `<button data-a="rub" data-q="${q.id}" data-j="${j}" data-v="${v}" aria-pressed="${(t[j] === undefined ? -1 : t[j]) === v}">${l}</button>`).join('')}</span>` : `<b>${r[0] * (t[j] || 0)} / ${r[0]}</b>`}</div>`).join('')}</div>`;
}
function vMark(x) {
  if (!x.graded && !grading) setTimeout(gradeExam, 0); const fail = x.graded && Object.values(x.auto).some(o => o.fail), left = C.exam.qs.reduce((n, q) => n + q.rubric.filter((_, j) => ((x.tick || {})[q.id] || [])[j] == null).length, 0);
  return `<div class="exbar"><div><b id="mkleft">${left ? plural(left, 'point') + ' left to mark' : 'All marked'}</b><span class="clock" id="mktotal">${total(x)} / 100</span></div></div><div class="wrap narrow stack"><div><h1>Mark your answers</h1><p class="mut" style="margin-top:10px">Open your answer beside the guide. Give 1 if you clearly said it, ½ if you came close, 0 if not. Being strict here is what makes the score useful.</p>${!x.graded ? '<p role="status"><b>Testing your code…</b></p>' : fail ? '<p class="err">Your code couldn’t be tested. Check your internet.</p><button class="btn sm" data-a="regrade">Test my code again</button>' : ''}</div>${C.exam.qs.map(q => markCard(x, q, true)).join('')}<div class="row"><button class="btn" data-a="exfinish" ${x.graded && !fail ? '' : 'disabled'}>See my result</button></div></div>`;
}
function vResult(id) {
  const x = it('e:' + id); if (!x || x.kind !== 'final') return vExam(); const band = C.exam.bands.find(b => x.total >= b[0]), plan = C.exam.retake.find(b => x.total >= b[0]), sec = C.exam.sections.map((s, i) => ({ ...s, c: DC[i], got: C.exam.qs.filter(q => q.s === s.k).reduce((a, q) => a + qScore(x, q), 0) })), weak = C.exam.qs.map(q => ({ q, p: qScore(x, q) / q.pts })).filter(y => y.p < .7).sort((a, b) => a.p - b.p), days = [...new Set(weak.map(y => C.exam.days[y.q.id]))].slice(0, 3);
  return `<section class="hero"><div class="wrap">${crumb('#exam', 'Exam').replace('class="crumb"', 'class="crumb" style="color:inherit"')}<p class="score" style="color:var(--on)">${x.total}<small> / 100</small></p><h1 style="margin-top:14px">${esc(band[1])}</h1><p style="margin-top:8px">${esc(band[2])}</p></div></section><div class="wrap"><div class="cols"><section><h2 style="margin-bottom:16px">By section</h2><div class="stack">${sec.map(s => `<div style="--d:${s.c}"><div class="row sp"><span>${s.k}. ${esc(s.name)}</span><b>${s.got} / ${s.pts}</b></div><div class="bar" style="height:14px"><i style="width:${s.got / s.pts * 100}%"></i></div></div>`).join('')}</div></section><aside class="card"><h3>What next</h3><p>${esc(plan[1])}</p>${days.length ? `<ul class="list">${days.map(n => `<li><a class="it" style="background:var(--bg)" href="#day-${n}"><span class="tick" style="background:${DC[n - 1]};border-color:${DC[n - 1]};color:#231028;font:800 14px var(--fd)">${n}</span><span><b>${esc(D(n).title)}</b></span></a></li>`).join('')}</ul>` : ''}<p class="fine" style="margin-top:12px">A senior-level pass takes more than a score: the code must be right, security considered, and the design must handle failure.</p></aside></div><div class="sec stack"><h2>Question by question</h2>${C.exam.qs.map(q => markCard(x, q, false)).join('')}</div></div>`;
}

/* ---------- me, people ---------- */
let PEOPLE = null, PERR = '';
function vMe() {
  const days = Array.from({ length: 7 }, (_, i) => dAdd(today(), i - 6)), st = sumScreenTime(S.st), m = days.map(d => { const r = st[d] || [0, 0]; return (r[0] + r[1]) / 60; }), mx = Math.max(...m, 30), th = lsGet('lineclear.theme') || 'system', name = AU.n || AU.u;
  return `<div class="wrap"><div class="row" style="margin-bottom:22px"><span class="ava" style="width:72px;height:72px;font-size:1.5rem">${esc(inits(name))}</span><div><h1 style="font-size:2rem">${esc(name)}</h1><span class="mut">@${esc(AU.u)}</span></div></div>
  <div class="stats four"><div class="stat"><b>${[1, 2, 3, 4, 5, 6, 7].filter(merged).length}<small class="fine"> / 7</small></b><span>days merged</span></div><div class="stat"><b>${streak()}</b><span>day streak, best ${Math.max(S.best || 0, streak())}</span></div><div class="stat"><b>${C.problems.filter(p => (it('p:' + p.id) || {}).solved).length}</b><span>problems solved</span></div><div class="stat"><b>${finals().length ? Math.max(...finals().map(f => f.total)) : '–'}</b><span>best exam score</span></div></div>
  <div class="grid2 sec"><div class="card"><h3>Study time, last 7 days</h3><p class="mut">${hm(m.reduce((a, b) => a + b, 0))} in total</p><div class="sbars">${m.map((v, i) => `<div aria-label="${nice(days[i])}: ${hm(v)}">${v >= 1 ? Math.round(v) : ''}<i style="height:${v / mx * 74}%"></i>${new Date(days[i] + 'T12:00').toLocaleDateString('en-IN', { weekday: 'short' })}</div>`).join('')}</div><p class="fine" style="margin-top:8px">Minutes a day</p></div>
  <div class="stack"><div class="card"><h3>Theme</h3><div class="seg" role="group" aria-label="Theme">${[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button data-a="theme" data-k="${k}" aria-pressed="${th === k}">${l}</button>`).join('')}</div></div><div class="card"><h3>Your name</h3><form data-f="name" class="row"><input name="name" id="myname" type="text" maxlength="60" value="${esc(AU.n || '')}" aria-label="Your name" autocomplete="name" style="flex:1 1 160px;width:auto" required><button class="btn sm">Save</button></form></div><details><summary>Change password</summary><form data-f="pw" class="stack"><label>Current password<input name="current" type="password" autocomplete="current-password" required></label><label>New password<input name="next" type="password" minlength="6" autocomplete="new-password" required></label><div><button class="btn sm">Change password</button></div></form></details></div></div>
  <div class="sec"><h2>Account</h2><ul class="list">${AU.r === 'admin' ? '<li><a class="it" href="#people"><span class="chip warn">Admin</span><span><b>Merge Ready users</b><small>Progress, exam scores and access requests</small></span></a></li>' : ''}<li><button class="it" data-a="apps"><span class="tick" style="border-color:var(--hot)"></span><span><b>Switch app</b><small>Go to Line Clear 40</small></span></button></li></ul><div class="row" style="margin-top:14px"><button class="btn alt" data-a="syncnow">Sync now</button><button class="btn line" data-a="signout">Sign out</button><span class="fine">${NET === 'ok' ? 'Synced with your account' : NET === 'off' ? 'Offline. Your work is saved on this device.' : 'Same account as Line Clear 40'}</span></div></div></div>`;
}
const inits = n => { const w = String(n).trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase(); };
async function loadPeople() { PERR = ''; try { PEOPLE = (await api('/api/admin/interview-users')).users; } catch (e) { PERR = why(e); PEOPLE = []; } if (route() === 'people') render(true); }
function vPeople() { if (!PEOPLE) loadPeople(); const day = d => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'never'; return `<div class="wrap">${crumb('#me', 'Profile')}<div class="row sp"><h1>Merge Ready users</h1><button class="btn" data-a="apps">Access requests</button></div>${PERR ? `<p class="err">${esc(PERR)}</p>` : ''}${!PEOPLE ? '<p class="mut" style="margin-top:14px">Loading…</p>' : `<div class="grid2 sec">${PEOPLE.map(u => `<div class="card"><div class="row sp"><h3 style="margin:0">${esc(u.name)}</h3><span class="fine">@${esc(u.username)}</span></div><div class="bar" style="margin:12px 0"><i style="width:${u.daysCleared / 7 * 100}%"></i></div><div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[[u.daysCleared + '/7', 'days'], [u.solved, 'solved'], [u.accuracy || '–', 'quiz'], [u.spoken, 'answers spoken'], [u.bestExam === null ? '–' : u.bestExam, 'best exam'], [hm(u.minutes7), 'this week']].map(([a, b]) => `<div><b style="font:800 1.25rem var(--fd)">${esc(a)}</b><br><span class="fine">${b}</span></div>`).join('')}</div><p class="fine" style="margin-top:10px">Last active ${day(u.lastActive)}</p></div>`).join('') || '<p class="mut">No one has started yet.</p>'}</div>`}</div>`; }

/* ---------- sign in and access ---------- */
const ART = `<svg class="big" viewBox="0 0 560 190" aria-hidden="true"><path d="M10 150H550" stroke="#8D5C9B" stroke-width="8" stroke-linecap="round"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${20 + i * 88} 150c30 0 22-${70 + i % 3 * 26} 50-${70 + i % 3 * 26}s18 ${70 + i % 3 * 26} 44 ${70 + i % 3 * 26}" fill="none" stroke="${DC[i]}" stroke-width="8" stroke-linecap="round"/><circle cx="${70 + i * 88}" cy="${80 - i % 3 * 26}" r="17" fill="${DC[i]}"/><path d="M${62 + i * 88} ${80 - i % 3 * 26}l6 6 11-12" fill="none" stroke="#231028" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}<circle cx="546" cy="150" r="13" fill="#FFF1EC"/></svg>`;
let AM = 'in', AMSG = '', GMSG = '';
function vAuth() { const up = AM === 'up'; return `<div class="gate"><div class="art"><h1>Get your code, and your answers, merge ready</h1>${ART}<p>A 7-day plan for senior backend and AI interviews: lessons, real Python and SQL consoles, spoken answers and a 3-hour final exam.</p></div><div class="box"><h2 style="font-size:1.9rem;margin-bottom:8px">${up ? 'Create your account' : 'Sign in'}</h2><p class="mut" style="margin-bottom:18px">${up ? 'One account works for every app.' : 'Use your Line Clear username and password.'}</p><form data-f="auth">${up ? '<label>Your name<input name="name" id="an" type="text" maxlength="60" autocomplete="name"></label>' : ''}<label>Username<input name="username" id="au" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Password<input name="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" required></label>${up ? '<p class="fine">Username: 3 to 30 letters, numbers, dots or underscores. Password: at least 6 characters.</p>' : ''}<p class="err" role="alert">${esc(AMSG)}</p><button class="btn">${up ? 'Create account' : 'Sign in'}</button></form><div><button class="lnk" data-a="authmode">${up ? 'I already have an account' : 'I’m new here'}</button></div></div></div>`; }
function vGate() {
  const s = ACC.access, body = { none: ['Ask to join', 'You’re signed in. The admin approves who can use Merge Ready, so send a request and you’ll be let in once it’s accepted.'], pending: ['Request sent', 'The admin has your request. This page opens the app by itself once you’re approved.'], declined: ['No access right now', ACC.reply ? `The admin wrote: “${ACC.reply}”` : 'The admin has not given you access. You can ask again.'], error: ['Can’t connect', GMSG] }[s] || ['One moment', 'Checking your access…'];
  return `<div class="gate"><div class="art"><h1>${s === 'pending' ? 'Waiting for review' : 'Merge Ready'}</h1>${ART}<p>${s === 'pending' ? 'Like any good pull request, it needs one approval.' : 'Seven days of lessons, code, spoken answers and one hard exam.'}</p></div><div class="box"><h2 style="font-size:1.9rem;margin-bottom:8px">${esc(body[0])}</h2><p style="margin-bottom:18px;max-width:46ch">${esc(body[1])}</p>${s === 'none' || s === 'declined' ? `<form data-f="access"><label>Message to the admin (optional)<textarea class="in" name="note" id="gnote" maxlength="300" placeholder="Why you’d like to use it" style="min-height:90px"></textarea></label><p class="err" role="alert">${esc(GMSG)}</p><button class="btn">Send request</button></form>` : s ? '<button class="btn" data-a="recheck">Check again</button>' : ''}<div class="row" style="margin-top:14px"><a class="lnk" style="display:inline-flex;align-items:center" href="index.html" data-a="torrb">Go to Line Clear 40</a><button class="lnk" data-a="signout">Sign out</button></div><p class="fine">Signed in as @${esc(AU.u)}</p></div></div>`;
}
function locked(s) { C = null; T = null; lsDel('mr.content'); lsDel('mr.ok.' + AU.u); ACC = { access: s || 'none' }; render(); poll(); }
let pollT = null;
function poll() { clearTimeout(pollT); if (ACC && ACC.access === 'pending' && AU && !C) pollT = setTimeout(() => { if (document.visibilityState === 'visible') enter(true); else poll(); }, 20000); }
function signOut(expired) { stEnd(); clearTimeout(save.t); clearTimeout(pollT); if (AU) lsDel('mr.ok.' + AU.u); lsDel(AUTHK); lsDel('mr.content'); lsDel('mr.timer'); lsDel(PAD('py')); lsDel(PAD('sql')); AU = null; S = null; C = null; ACC = null; T = null; QZ = null; DRILL = null; RES = {}; HINT = {}; SHOW = {}; RV = {}; IN = null; AP = null; PEOPLE = null; PF = { lang: 'all', left: false, q: '' }; AM = 'in'; AMSG = expired ? 'Your session has expired. Sign in again.' : ''; render(); if (window.AppSwitch) AppSwitch.refresh(); }
// Opens the app: from the copy on this device straight away when there is one, then checks access and updates.
async function enter(quiet) {
  if (!AU) return render(); if (!S) loadState();
  const had = !C && lsGet('mr.ok.' + AU.u) && jGet('mr.content'); if (had) { C = had; window.DB_SEEDS = C.dbSeeds; render(); sync(); }
  if (!C && !quiet) { ACC = ACC || { access: '' }; render(); }
  const who = AU.u;
  try {
    const m = await api('/api/my-apps'); if (!AU || AU.u !== who) return; const a = m.apps.find(x => x.id === APP_ID) || { access: 'none' }; if (AU.r !== (m.admin ? 'admin' : 'customer')) { AU.r = m.admin ? 'admin' : 'customer'; lsPut(AUTHK, JSON.stringify(AU)); }
    if (a.access !== 'approved' && a.access !== 'open') { const same = ACC && ACC.access === a.access && !C; ACC = a; C = null; lsDel('mr.ok.' + AU.u); lsDel('mr.content'); if (!same || !quiet) render(); return poll(); }
    const c = await api('/api/content/' + APP_ID); if (!AU || AU.u !== who) return; const first = !C; if (first || !busyView()) { C = c; window.DB_SEEDS = C.dbSeeds; } lsPut('mr.content', JSON.stringify(c)); lsPut('mr.ok.' + AU.u, '1'); ACC = a; AppSwitch.remember('interview.html'); GMSG = '';
    if (first) { try { const p = await api('/api/progress/' + APP_ID); if (p.state) { S = Object.assign(blank(), mergeItems(S, p.state)); lsPut(sKey(), JSON.stringify(S)); } } catch (e) { /* sync will try again */ } if (!AU || AU.u !== who) return; render(); sync(); } else if (!busyView()) render(true);
  } catch (e) { if (e.status === 401) return signOut(true); if (!C) { GMSG = why(e); ACC = { access: 'error' }; render(); } }
}

/* ---------- routing ---------- */
const route = () => (location.hash || '#today').slice(1);
let lastRoute = '';
function render(keep) {
  const v = $('#view'), r = route(), y = scrollY, inApp = !!(AU && C); $('#top').hidden = !inApp;
  if (!inApp) { document.body.className = ''; const id = document.activeElement && document.activeElement.id, val = id === 'gnote' ? document.activeElement.value : null; v.innerHTML = !AU ? vAuth() : vGate(); if (val !== null && $('#gnote')) { $('#gnote').value = val; $('#gnote').focus(); } document.title = 'Merge Ready'; paintTimer(); return; }
  if (r !== 'quiz' && QZ) QZ = null; if (!/^speak-/.test(r)) DRILL = null;
  const p = r.split('-'), num = i => { const n = parseInt(p[i], 10); return n > 0 ? n : 0; }, dn = Math.min(7, Math.max(1, num(1) || 1)); let html, tab = p[0];
  switch (p[0]) {
    case 'plan': html = vPlan(); break; case 'day': html = vDay(dn, p[2]); tab = 'plan'; break;
    case 'learn': html = vLearn(dn, Math.min(num(2), D(dn).learn.length)); tab = 'plan'; break;
    case 'quiz': if (p[1]) { history.replaceState(null, '', '#quiz'); startQuiz(shuffle(qOf(dn).map(q => q.id)), D(dn).title + ' quiz', '#day-' + dn); return; } html = vQuiz(); tab = 'practice'; break;
    case 'code': html = vCode(r.slice(5)); tab = 'practice'; break;
    case 'speak': html = vSpeak(dn, Math.min(num(2), D(dn).speak.length)); tab = 'plan'; break;
    case 'project': html = vProject(dn); tab = 'plan'; break; case 'recall': html = D(dn).recall.length ? vRecall(dn) : vDay(dn); tab = 'plan'; break;
    case 'practice': html = vPractice(); break; case 'mistakes': html = vMistakes(); tab = 'today'; break;
    case 'consoles': html = vConsoles(); break; case 'py': case 'sql': html = vPad(p[0]); tab = 'consoles'; break; case 'api': html = vApi(); tab = 'consoles'; break;
    case 'incidents': html = vIncidents(); tab = 'consoles'; break; case 'incident': html = vIncident(r.slice(9)); tab = 'consoles'; break;
    case 'exam': if (p[1] && EX()) EXQ = p[1]; html = vExam(); break; case 'result': html = vResult(r.slice(7)); tab = 'exam'; break;
    case 'me': html = vMe(); break; case 'people': html = AU.r === 'admin' ? vPeople() : vMe(); tab = 'me'; break;
    default: tab = 'today'; html = vToday();
  }
  v.innerHTML = html; $('#ava').textContent = inits(AU.n || AU.u);
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<a href="#${k}" ${tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>${l}</a>`).join('');
  document.body.className = (/^(code-|quiz|speak-|py$|sql$|api$|exam-)/.test(r) || (r === 'exam' && EX()) ? 'focus' : '') + (/^(code-|py$|sql$)/.test(r) ? ' wsp' : '') + (r === 'api' ? ' wide' : '');
  mountEditors(v, onEdit); drawGraph(); paintTimer(); hhSync(); flowMount(v);
  const ws = v.querySelector('.ws'); if (ws) { const lw = lsGet('mr.ws.lw'), oh = lsGet('mr.ws.oh'); if (lw) ws.style.setProperty('--lw', lw); if (oh) ws.style.setProperty('--oh', oh); for (const k in VZ) if (ws.querySelector(`[data-vz="${CSS.escape(k)}"]`)) vzPaint(k); }
  if (r === 'exam' || /^exam-/.test(r)) { const c = $('.qnav .cur'); if (c) c.parentElement.scrollLeft = c.offsetLeft - 60; }
  const h = $('h1', v); document.title = (h ? h.textContent + ' · ' : '') + 'Merge Ready';
  v.classList.toggle('in', lastRoute !== r); if (keep === true && lastRoute === r) scrollTo(0, y); else if (lastRoute !== r) { const dayTab = /^day-\d/.test(r) && lastRoute.slice(0, 5) === r.slice(0, 5); scrollTo(0, dayTab ? y : 0); if (dayTab) v.classList.remove('in'); if (lastRoute) v.focus({ preventScroll: true }); } lastRoute = r;
}
let edT = null;
function onEdit(id, code) {
  if (id.startsWith('pad-')) { lsPut(PAD(id.slice(4)), code); return; }
  clearTimeout(edT); edT = setTimeout(() => flushEdit(id, code), 700); onEdit.p = [id, code];
}
function flushEdit(id, code) { if (!S || !onEdit.p) return; onEdit.p = null; if (id.startsWith('ex-')) setAns(id.slice(3), { code }); else if (id.startsWith('ed-')) put('p:' + id.slice(3), { code }, true); }
const flush = () => { if (onEdit.p) { clearTimeout(edT); flushEdit(...onEdit.p); } if (inT.p) { clearTimeout(inT.t); const f = inT.p; inT.p = null; f(); } };
const inT = { t: null, p: null };
window.addEventListener('hashchange', () => { flush(); $$('.dlg').forEach(d => d.end(false)); render(); }); window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
let rz = null; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (C) drawGraph(); }, 120); });

/* ---------- events ---------- */
document.addEventListener('input', e => {
  const t = e.target, later = f => { clearTimeout(inT.t); if (inT.p && inT.k !== t.id) inT.p(); inT.k = t.id; inT.p = f; inT.t = setTimeout(() => { inT.p = null; f(); }, 600); };
  if (t.id === 'pq') { PF.q = t.value; $('#plist').innerHTML = plist(C.problems.filter(p => (PF.lang === 'all' || p.lang === PF.lang) && (!PF.left || !pDone(p)) && (p.title + ' ' + p.tags.join(' ')).toLowerCase().includes(PF.q.toLowerCase()))); }
  else if (t.dataset.w) { const n = t.dataset.w, a = $$(`[data-w="${n}"]`).map(x => x.value); later(() => put('w:' + n, { a })); }
  else if (t.dataset.x) { const id = (C.exam.qs.find(q => q.id === EXQ) || C.exam.qs[0]).id, k = t.dataset.x, o = k === 'text' ? { text: t.value } : { [k]: $$(`[data-x="${k}"]`).map(x => x.value) }; later(() => setAns(id, o)); }
});
document.addEventListener('change', e => {
  const t = e.target, c = t.dataset.c;
  if (c === 'base') put('b:' + t.dataset.i, { on: t.checked }, true); else if (c === 'point') DRILL.hit[+t.dataset.j] = t.checked; else if (c === 'left') { PF.left = t.checked; render(true); }
  else if (t.id === 'snip' && t.value) { setEditor('pad-' + t.dataset.l, SNIP[t.dataset.l][+t.value][1]); t.value = ''; }
  else if (t.id === 'aex' && t.value) { const x = API_ENDPOINTS[+t.value]; readApi(); AP.method = x[0]; AP.path = x[1]; if (x[2]) AP.body = x[2]; render(true); }
  else if (t.id === 'amethod' || t.id === 'aas') { readApi(); render(true); }
});
document.addEventListener('submit', async e => {
  const f = e.target, k = f.dataset.f; if (!k) return; e.preventDefault(); const b = $('button', f), er = $('.err', f), lab = b.textContent; b.disabled = true;
  try {
    if (k === 'auth') { b.textContent = 'One moment…'; const body = { username: f.username.value.trim(), password: f.password.value }; if (AM === 'up') body.name = f.name.value.trim(); const r = await api(AM === 'up' ? '/api/auth/register' : '/api/auth/login', { method: 'POST', body }); AU = { t: r.token, u: r.user.username, n: r.user.name, r: r.user.role }; lsPut(AUTHK, JSON.stringify(AU)); lsDel('lineclear.offline'); if (r.user.theme) setTheme(r.user.theme, true); AMSG = ''; S = null; ACC = null; AppSwitch.refresh(); return enter(); }
    if (k === 'access') { const r = await api('/api/app-access/' + APP_ID, { method: 'POST', body: { note: f.note.value } }); GMSG = ''; AppSwitch.refresh(); if (r.access === 'approved') return enter(); ACC = { access: r.access }; render(); return poll(); }
    if (k === 'name') { const r = await api('/api/me', { method: 'PATCH', body: { name: f.name.value } }); AU.n = r.user.name; lsPut(AUTHK, JSON.stringify(AU)); toast('Name saved.'); return render(true); }
    if (k === 'pw') { await api('/api/me/password', { method: 'POST', body: { current: f.current.value, next: f.next.value } }); f.reset(); toast('Password changed.'); }
    if (k === 'mistake') { const id = Date.now().toString(36); put('m:' + id, { text: f.text.value.trim(), fix: f.fix.value.trim(), cat: f.cat.value, d: today(), fixed: false }); MF = 'open'; toast('Added to your log.'); return render(true); }
  } catch (x) { if (er) er.textContent = why(x); else toast(why(x)); }
  b.disabled = false; b.textContent = lab;
});
function setTheme(t, quiet) { lsPut('lineclear.theme', t); const r = document.documentElement; if (t === 'light' || t === 'dark') r.setAttribute('data-theme', t); else r.removeAttribute('data-theme'); if (!quiet) { render(true); api('/api/me', { method: 'PATCH', body: { theme: t } }).catch(() => {}); } }
const A = {
  timer: b => { startTimer(b.dataset.l, +b.dataset.m); toast(`${b.dataset.m} minutes on the clock.`); }, untimer: () => { T = null; lsDel('mr.timer'); paintTimer(); },
  learned: b => { const n = +b.dataset.n, i = +b.dataset.i; put(`c:${n}-${i - 1}`, { done: true }); checkDay(n); location.hash = i < D(n).learn.length ? `learn-${n}-${i + 1}` : `quiz-${n}`; },
  totry: b => { lsPut(PAD('py'), D(+b.dataset.n).learn[+b.dataset.i - 1].c + '\n'); location.hash = 'py'; },
  opt: b => { const x = QZ.qs[QZ.i], o = +b.dataset.o; if (x.a !== null && !QZ.t) return; x.a = o; if (!QZ.t) mark(x); render(true); const n = $('[data-a=qnext]'); if (n) n.focus({ preventScroll: true }); },
  qnext: async () => { if (QZ.i < QZ.qs.length - 1) { QZ.i++; render(); scrollTo(0, 0); } else { const l = QZ.qs.filter(x => x.a === null).length; if (!l || await ask('Finish the test?', `${plural(l, 'question')} unanswered.`, 'Finish', 'Keep going')) { if (QZ && !QZ.done) endQuiz(); } } }, qprev: () => { QZ.i--; render(); },
  requiz: () => startQuiz(shuffle(QZ.qs.filter(x => x.a !== 0).map(x => x.q.id)), QZ.title, QZ.back), oneq: b => startQuiz([b.dataset.q], 'Try again', '#mistakes'),
  quicktest: () => { const ids = C.days.flatMap(d => shuffle(qOf(d.n)).slice(0, 3)).map(q => q.id); startQuiz(shuffle(ids).slice(0, 20), 'Quick test', '#practice', 20); },
  wrongquiz: () => startQuiz(shuffle(mistakes().filter(m => m.q && !m.fixed).map(m => m.q)).slice(0, 20), 'Fix my mistakes', '#practice'),
  randspeak: () => { const all = C.days.flatMap(d => d.speak.map((_, i) => [d.n, i + 1])), [n, i] = all[Math.floor(Math.random() * all.length)]; location.hash = `speak-${n}-${i}`; },
  test: b => doTest(b.dataset.id),
  mtick: b => { const k = `k:${b.dataset.n}-${b.dataset.j}`, on = !it(k); put(k, on ? { ok: true, gone: false, date: today() } : { gone: true }, !on); const li = b.closest('li'); li.classList.toggle('on', on); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelector('.tick').classList.toggle('on', on); b.querySelector('.mtl').textContent = on ? 'Got it' : 'I can explain it';
    const M = C.mustKnow[b.dataset.n], got = M.filter((_, j) => it(`k:${b.dataset.n}-${j}`)).length, r = $('.mring'); if (r) { r.style.setProperty('--p', got / M.length * 100); r.innerHTML = `<b>${got}<small>/${M.length}</small></b>`; } if (on && got === M.length) party(); },
  lestry: b => { const k = b.dataset.k, [, n, j] = k.split('-').map(Number), V = C.visuals[`${n}-${j}`], prog = V.run || D(n).learn[j].c; const w = b.closest('.tryw'); if (w) w.remove(); vzStart(k, { src: prog, shown: prog }); },
  lessql: async b => { const k = b.dataset.k, [, n, j] = k.split('-').map(Number), q = C.visuals[`${n}-${j}`].sql, box = () => document.getElementById('sqlo'); RES[k] = { busy: 'Running…' }; box().innerHTML = padOut(RES[k]);
    try { const r = await SQLR.call('fresh', q); RES[k] = { sql: r.res }; } catch (e) { RES[k] = { err: { type: 'SQL error', msg: e.message } }; } if (box()) box().innerHTML = padOut(RES[k]); },
  totrysql: b => { const [, n, j] = b.dataset.k.split('-').map(Number); lsPut(PAD('sql'), C.visuals[`${n}-${j}`].sql + '\n'); location.hash = 'sql'; },
  wstab: b => { const w = wsOf(b.dataset.k); w.tab = b.dataset.t; wsSync(b.dataset.k); const el = document.querySelector(`.ws[data-ws="${b.dataset.k}"] [data-pane="${w.tab}"]`); if (el) { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); } },
  outtab: b => { const w = wsOf(b.dataset.k); w.out = b.dataset.t; wsSync(b.dataset.k); if (w.out === 'step' && /^code-/.test(b.dataset.k) && !VZ[b.dataset.k]) stepEx(b.dataset.k.slice(5), w.ex || 0); },
  exstep: b => stepEx(b.dataset.id, +b.dataset.k), vzsrc: b => { const w = wsOf('code-' + b.dataset.id); stepEx(b.dataset.id, w.ex || 0, b.dataset.s); },
  padstep: () => { const w = wsOf('py'); w.out = 'step'; w.tab = 'r'; wsSync('py'); const src = EDIT['pad-py'].code; lsPut(PAD('py'), src); vzStart('pad', { src, shown: src }); }, hint: b => { HINT[b.dataset.id] = (HINT[b.dataset.id] || 0) + 1; flush(); render(true); },
  solution: async b => { const id = b.dataset.id; if (await ask('Show the solution?', 'You learn more from ten more minutes of trying. Have you used the hints?', 'Show it', 'Keep trying')) { flush(); SHOW[id] = true; render(true); } },
  resetcode: async b => { const p = PR(b.dataset.id); if (await ask('Start over?', 'This replaces your code with the original starting point.', 'Start over')) { setEditor('ed-' + p.id, p.start); delete RES[p.id]; $('#res').innerHTML = ''; } },
  paper: b => { flush(); const p = PR(b.dataset.id); put('p:' + p.id, { paper: true, date: today() }); checkDay(p.day); render(true); },
  speakgo: b => { DRILL.on = !DRILL.on; if (DRILL.on) studied(); b.textContent = DRILL.on ? 'Pause' : 'Continue'; }, points: () => { DRILL.on = false; DRILL.shown = true; render(); }, respeak: () => { DRILL = null; render(); },
  spoke: () => { const { n, i, k } = DRILL, q = D(n).speak[i - 1], o = it(k) || {}, hit = q.p.filter((_, j) => DRILL.hit[j]).length, note = $('#snote').value.trim(); put(k, { n: (o.n || 0) + 1, hit, note }); if (hit < q.p.length / 2) logMistake(`s-${n}-${i}`, { cat: 'talk', text: q.q, fix: note || 'Missed: ' + q.p.filter((_, j) => !DRILL.hit[j]).join('; ') + '.' }); else { const m = S.items[`m:s-${n}-${i}`]; if (m && !m.gone) put(`m:s-${n}-${i}`, { fixed: true }, true); } DRILL = null; checkDay(n); location.hash = i < D(n).speak.length ? `speak-${n}-${i + 1}` : `day-${n}`; },
  projdone: b => { flush(); const n = +b.dataset.n, a = $$(`[data-w="${n}"]`).map(x => x.value); if (a.join('').trim().length < 40) return toast('Write a few notes first. A line for each point is enough.'); put('w:' + n, { a, done: true }); toast('Saved.'); checkDay(n); render(true); },
  reveal: b => { RV[b.dataset.k] = true; render(true); }, recall: b => { const k = b.dataset.k, ok = +b.dataset.v, [n, i] = k.split('-').map(Number), q = D(n).recall[i]; put('r:' + k, { ok }); if (!ok) logMistake('r-' + k, { text: q.q, fix: q.a }); else if (S.items['m:r-' + k]) put('m:r-' + k, { fixed: true }, true); checkDay(n); render(true); },
  pf: b => { PF.lang = b.dataset.k; render(true); }, mf: b => { MF = b.dataset.k; render(true); }, mfix: b => { put(b.dataset.k, { fixed: !S.items[b.dataset.k].fixed }, true); render(true); }, mdel: async b => { if (await ask('Delete this mistake?', 'It leaves your log on every device.', 'Delete')) { S.items[b.dataset.k] = { gone: true, at: Date.now() }; save(); render(true); } },
  copysheet: async () => { const t = 'My revision sheet\n\n' + Object.entries(CATS).map(([k, l]) => { const m = mistakes().filter(x => (x.cat || 'concept') === k); return m.length ? l + '\n' + m.map(x => `- ${x.text}${x.fix ? '\n  ' + x.fix : ''}`).join('\n') : ''; }).filter(Boolean).join('\n\n'); try { await navigator.clipboard.writeText(t); toast('Copied. Paste it anywhere.'); } catch (e) { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); const ok = document.execCommand('copy'); x.remove(); toast(ok ? 'Copied. Paste it anywhere.' : 'Couldn’t copy on this device.'); } },
  pad: b => runPad(b.dataset.l, EDIT['pad-' + b.dataset.l].code), stop: () => PY.stop(), explain: () => runPad('sql', EDIT['pad-sql'].code, true), peek: b => { setEditor('pad-sql', `SELECT * FROM ${b.dataset.t} LIMIT 20;`); runPad('sql', EDIT['pad-sql'].code).then(() => $('#res').scrollIntoView({ block: 'nearest', behavior: 'smooth' })); }, resetdb: async () => { try { await SQLR.call('reset'); RES['pad-sql'] = null; if ($('#res')) $('#res').innerHTML = ''; toast('The data is back to the start.'); } catch (e) { toast(e.message); } },
  send: () => sendApi(false), send2: () => sendApi(true),
  act: b => { IN.picks.push(+b.dataset.i); if (IN.picks.length === 5) { const x = C.incidents.find(y => y.id === IN.id), s = inScore(x, IN.picks), o = it('i:' + x.id) || {}; put('i:' + x.id, { best: Math.max(o.best || 0, s), n: (o.n || 0) + 1 }); } render(true); const e = $$('.ev').pop(); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, inagain: () => { IN = null; render(); scrollTo(0, 0); },
  exstart: async () => { if (await ask('Start the final exam?', 'You have 3 hours, and the clock can’t be paused. Put your notes away.', 'Start the clock', 'Not now')) { exT = null; for (const k in RES) if (k.startsWith('ex-')) delete RES[k]; EXQ = 'A1'; S.items['e:draft'] = { stage: 'run', start: Date.now(), ans: {}, at: Date.now() }; studied(); save(); location.hash = 'exam-A1'; } },
  exrun: async () => { const q = C.exam.qs.find(y => y.id === EXQ), k = 'ex-' + q.id, src = EDIT[k].code, show = r => { RES[k] = r; if (EXQ === q.id && EX() && EX().stage === 'run' && $('#res')) $('#res').innerHTML = padOut(r); }; flush(); show({ busy: q.sql ? 'Running…' : pyWait() }); try { if (q.sql) { const r = await SQLR.call('run', src); show({ sql: r.res, changed: r.changed }); } else show(await PY.call('run', { src }, 20000)); } catch (e) { show({ err: { type: e.stopped ? 'Stopped' : 'Error', msg: e.message } }); } },
  exsubmit: async () => { flush(); const x = EX(), l = C.exam.qs.filter(q => !exHas((x.ans || {})[q.id])).length; if (await ask('Submit the exam?', l ? `${plural(l, 'question')} unanswered. You can’t change answers after this.` : 'You can’t change answers after this.', 'Submit', 'Keep working')) submitExam(); },
  exquit: async () => { if (await ask('Give up this attempt?', 'Your answers will be deleted and it won’t count.', 'Give up', 'Keep working')) { S.items['e:draft'] = { gone: true, at: Date.now() }; save(); location.hash = 'exam'; render(); } },
  regrade: () => { put('e:draft', { graded: false }); render(true); },
  rub: b => { const x = EX(), t = Object.assign({}, x.tick), q = b.dataset.q, a = (t[q] || []).slice(); for (let i = 0; i < +b.dataset.j; i++) if (a[i] === undefined) a[i] = undefined; a[+b.dataset.j] = +b.dataset.v; t[q] = Array.from(a, v => v === null ? undefined : v); put('e:draft', { tick: t }); $$('button', b.parentElement).forEach(y => y.setAttribute('aria-pressed', y === b)); const n = EX(), Q = C.exam.qs.find(y => y.id === q); $(`[data-qs="${q}"]`).textContent = `${qScore(n, Q)} / ${Q.pts}`; $('#mktotal').textContent = `${total(n)} / 100`; const left = C.exam.qs.reduce((m, y) => m + y.rubric.filter((_, j) => { const v = (t[y.id] || [])[j]; return v === undefined || v === null; }).length, 0); $('#mkleft').textContent = left ? plural(left, 'point') + ' left to mark' : 'All marked'; },
  exfinish: async () => { const x = EX(), left = C.exam.qs.reduce((m, y) => m + y.rubric.filter((_, j) => { const v = ((x.tick || {})[y.id] || [])[j]; return v === undefined || v === null; }).length, 0); if (left && !await ask('Finish marking?', `${plural(left, 'point')} not marked yet. They will count as 0.`, 'Finish', 'Keep marking')) return; const id = String(Date.now()); put('e:' + id, { kind: 'final', date: today(), total: total(x), max: 100, mins: x.mins, ans: x.ans, auto: x.auto, tick: x.tick }); S.items['e:draft'] = { gone: true, at: Date.now() }; const old = finals(); old.slice(0, -4).forEach(f => { put(f.k, { ans: {} }, true); }); save(); location.hash = 'result-' + id; checkDay(7); },
  theme: b => setTheme(b.dataset.k), apps: () => AppSwitch.open(), syncnow: async () => { await sync(); toast(NET === 'ok' ? 'Synced.' : 'Can’t reach the server. Your work is safe on this device.'); if (route() === 'me') render(true); },
  signout: async () => { if (await ask('Sign out?', C ? 'Your progress stays in your account.' : 'You can sign in again at any time.', 'Sign out')) { flush(); clearTimeout(save.t); if (C) await sync(); if (NET === 'off' && C && !await ask('You’re offline', 'Your latest work hasn’t reached your account. It stays on this device for the next time you sign in here.', 'Sign out anyway')) return; signOut(); } },
  authmode: () => { AM = AM === 'in' ? 'up' : 'in'; AMSG = ''; render(); }, recheck: async b => { b.disabled = true; b.textContent = 'Checking…'; const was = ACC.access; await enter(true); if (!C) { render(); if (ACC && ACC.access === was && was === 'pending') toast('Not approved yet.'); } }, torrb: () => AppSwitch.remember('index.html')
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a] && !b.disabled) A[b.dataset.a](b); });
/* Drag the dividers in a workspace: left/right width and the results panel height (remembered on this device). */
document.addEventListener('pointerdown', e => {
  const bar = e.target.closest('[data-drag]'); if (!bar) return; const ws = bar.closest('.ws'); if (!ws) return; e.preventDefault();
  const x = bar.dataset.drag === 'x', box = (x ? ws : ws.querySelector('.ws-r')).getBoundingClientRect(); bar.setPointerCapture(e.pointerId); ws.classList.add('dragging');
  const move = ev => { if (x) { const px = Math.max(280, Math.min(box.width - 360, ev.clientX - box.left)); ws.style.setProperty('--lw', px + 'px'); } else { const px = Math.max(110, Math.min(box.height - 140, box.bottom - ev.clientY)); ws.style.setProperty('--oh', px + 'px'); } };
  const up = () => { bar.removeEventListener('pointermove', move); ws.classList.remove('dragging'); lsPut('mr.ws.' + (x ? 'lw' : 'oh'), ws.style.getPropertyValue(x ? '--lw' : '--oh')); };
  bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up, { once: true }); bar.addEventListener('pointercancel', up, { once: true });
});
/* Keep --hh equal to the header's height, so a workspace fills exactly the rest of the screen. */
const hhSync = () => { const t = $('#top'); if (t && !t.hidden) document.documentElement.style.setProperty('--hh', t.offsetHeight + 'px'); };
addEventListener('resize', hhSync);
document.addEventListener('keydown', e => { if (!QZ || QZ.done || e.target.matches('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.asw,.dlg')) return; const i = 'abcd'.indexOf(e.key.toLowerCase()), n = '1234'.indexOf(e.key), b = $$('.opt')[i >= 0 ? i : n]; if (b && !b.disabled) b.click(); });
$('#skip').addEventListener('click', e => { e.preventDefault(); $('#view').focus(); });

/* The Android app's back button: close what is open, then go up one level, then leave. */
window.appBack = () => { const d = $('.dlg'), m = $('.asw'); if (d) { d.end(false); return true; } if (m) { m.remove(); return true; } if (!C || route() === 'today') return false; const c = $('#view .crumb'); location.hash = c ? c.getAttribute('href') : 'today'; return true; };
const reported = new Set();
const report = (m, st) => { const k = String(m); if (reported.has(k) || reported.size > 4 || /ResizeObserver/.test(k)) return; reported.add(k); fetch(window.API + '/api/logs/client', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(AU ? { Authorization: 'Bearer ' + AU.t } : {}) }, body: JSON.stringify({ message: 'Merge Ready: ' + k, stack: String(st || ''), view: route(), platform: window.LineClearNative ? 'android' : 'web' }) }).catch(() => {}); };
addEventListener('error', e => report(e.message, e.error && e.error.stack)); addEventListener('unhandledrejection', e => report((e.reason && e.reason.message) || e.reason, e.reason && e.reason.stack));
if (!AU) render(); else enter();
