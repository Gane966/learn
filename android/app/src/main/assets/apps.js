/* App switcher shared by every app (Line Clear 40 and Merge Ready): switch app, ask for access, and, for the
   admin, approve or decline requests. A page adds it with <button data-appswitch></button> and, before this
   script, window.LC_CONFIG (config.js). It uses the same sign-in as the rest of the app. */
(function () {
  const AUTH = 'lineclear.auth', LAST = 'lineclear.lastapp', SEEN = 'lineclear.access';
  const page = /interview\.html/.test(location.pathname) ? 'interview.html' : 'index.html';
  const cfg = window.LC_CONFIG, API = cfg && typeof cfg.api === 'string' && !/YOUR-/i.test(cfg.api) ? cfg.api.replace(/\/+$/, '') : null;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const auth = () => { try { return JSON.parse(get(AUTH) || 'null'); } catch (e) { return null; } };
  // Open the app the user chose last. Opening Line Clear from its own link still works through the switcher.
  if (page === 'index.html' && API !== null && auth() && get(LAST) === 'interview.html') { location.replace('interview.html'); return; }
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let D = null, REQ = null, box = null, msg = '', busy = false, asking = null, showAll = false;
  async function call(p, o) {
    const a = auth(), r = await fetch(API + p, { method: (o && o.method) || 'GET', headers: { 'Content-Type': 'application/json', ...(a ? { Authorization: 'Bearer ' + a.t } : {}) }, body: o && o.body ? JSON.stringify(o.body) : undefined });
    let j = {}; try { j = await r.json(); } catch (x) { /* not JSON */ } if (!r.ok) throw Object.assign(new Error(j.error || 'Server error ' + r.status), { status: r.status }); return j;
  }
  const why = x => x.status ? x.message : "Can't reach the server. Check your internet. It can take a minute to wake up.";
  const css = document.createElement('style');
  css.textContent = `.asw-btn{position:relative;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 12px;border:0;border-radius:12px;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer}
.asw-btn svg{width:22px;height:22px;flex:none}.asw-btn:hover{background:rgba(127,127,127,.16)}.asw-n{position:absolute;top:2px;left:26px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#C62F1D;color:#fff;font-size:11px;line-height:18px;text-align:center}
@media(max-width:560px){.asw-l{display:none}}.asw{position:fixed;inset:0;z-index:90;background:rgba(15,8,20,.55);display:grid;place-items:end center;color:CanvasText}
.asw-c{background:Canvas;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:22px 22px 0 0;padding:20px 20px calc(24px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
@media(min-width:640px){.asw{place-items:center}.asw-c{border-radius:22px}}
.asw h2{font-size:1.35rem;margin:0}.asw h3{font-size:1.05rem;margin:24px 0 8px}.asw p{margin:4px 0}.asw .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
.asw ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}.asw li{border:1px solid rgba(127,127,127,.35);border-radius:16px;padding:14px}
.asw .ap{display:flex;gap:12px;align-items:center}.asw .ap>div{flex:1;min-width:0}.asw .ap b{display:block;font-size:1.05rem}.asw small,.asw .q{font-size:.875rem;opacity:.78}
.asw .ic{flex:none;width:48px;height:48px;border-radius:13px}
.asw button,.asw a.go{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:12px;border:1px solid rgba(127,127,127,.5);background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer;text-decoration:none}
.asw .pri{background:CanvasText!important;color:Canvas!important;border-color:CanvasText!important}.asw button:disabled{opacity:.55}
.asw textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid rgba(127,127,127,.6);background:transparent;color:inherit;margin:10px 0}
.asw .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.asw .tag{font-size:.8rem;font-weight:700;border-radius:8px;padding:3px 8px;background:rgba(127,127,127,.2);white-space:nowrap}.asw [role=alert]{color:#C62F1D;font-weight:700}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .asw [role=alert]{color:#FF9C8E}}:root[data-theme=dark] .asw [role=alert]{color:#FF9C8E}`;
  document.head.appendChild(css);
  const GRID = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2.5"/><rect x="13" y="3" width="8" height="8" rx="2.5"/><rect x="3" y="13" width="8" height="8" rx="2.5"/><circle cx="17" cy="17" r="4"/></svg>';
  const ICON = { 'interview.html': '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="13" fill="#4A1557"/><path d="M14 11v26M14 31c0-9 20-5 20-15" fill="none" stroke="#FFD9CF" stroke-width="4" stroke-linecap="round"/><circle cx="14" cy="12" r="5" fill="#FF5B3A"/><circle cx="14" cy="36" r="5" fill="#FF5B3A"/><circle cx="34" cy="14" r="5" fill="#FFB52E"/></svg>',
    'index.html': '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="13" fill="#1D3A6E"/><rect x="8" y="13" width="32" height="16" rx="2" fill="#F5C400"/><path d="M14 29v9M34 29v9" stroke="#F5C400" stroke-width="3"/><path d="M15 21h18" stroke="#121212" stroke-width="4"/></svg>' };
  function appRow(a) {
    const here = a.page === page, ok = a.access === 'open' || a.access === 'approved';
    const right = here && ok ? '<span class="tag">You’re here</span>' : ok ? `<a class="go pri" data-as="go" data-p="${e(a.page)}" href="${e(a.page)}">Open</a>` : a.access === 'pending' ? '<span class="tag">Waiting for admin</span>' : asking === a.id ? '' : `<button data-as="ask" data-id="${e(a.id)}">${a.access === 'declined' ? 'Ask again' : 'Ask for access'}</button>`;
    return `<li><div class="ap">${ICON[a.page] || ''}<div><b>${e(a.name)}</b><small>${e(a.about)}</small></div>${right}</div>
    ${a.access === 'declined' ? `<p class="q">You don’t have access right now.${a.reply ? ` The admin wrote: “${e(a.reply)}”` : ''}</p>` : ''}
    ${asking === a.id ? `<form data-as-form="${e(a.id)}"><label class="q" for="asw-note">Message to the admin (optional)</label><textarea id="asw-note" name="note" rows="2" maxlength="300" placeholder="Why you’d like to use it"></textarea><div class="row"><button class="pri">Send request</button><button type="button" data-as="noask">Cancel</button></div></form>` : ''}</li>`;
  }
  const when = d => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  function admin() {
    if (!D.admin) return ''; if (!REQ) return '<h3>Access requests</h3><p class="q">Loading…</p>';
    const open = REQ.filter(r => r.status === 'pending'), rest = REQ.filter(r => r.status !== 'pending');
    return `<h3>Access requests</h3>${open.length ? `<ul>${open.map(r => `<li><b>${e(r.name)}</b> <small>@${e(r.username)}</small><p>Wants to use <b>${e(r.app)}</b> · <small>${when(r.requestedAt)}</small></p>${r.note ? `<p>“${e(r.note)}”</p>` : ''}<div class="row"><button class="pri" data-as="approve" data-id="${e(r.id)}">Approve</button><button data-as="decline" data-id="${e(r.id)}">Decline</button></div></li>`).join('')}</ul>` : '<p class="q">No one is waiting.</p>'}
    ${rest.length ? `<div class="row"><button data-as="all" aria-expanded="${showAll}">${showAll ? 'Hide' : 'Show'} past decisions (${rest.length})</button></div>${showAll ? `<ul style="margin-top:10px">${rest.map(r => `<li><div class="ap"><div><b>${e(r.name)}</b><small>${e(r.app)} · ${r.status === 'approved' ? 'has access' : 'no access'} since ${when(r.decidedAt)}</small></div>${r.status === 'approved' ? `<button data-as="remove" data-id="${e(r.id)}">Remove</button>` : `<button data-as="approve" data-id="${e(r.id)}">Give access</button>`}</div></li>`).join('')}</ul>` : ''}` : ''}`;
  }
  function draw() {
    if (!box) return; const a = auth();
    box.innerHTML = `<div class="asw-c" role="dialog" aria-modal="true" aria-label="Your apps"><div class="hd"><h2>Your apps</h2><button data-as="close" aria-label="Close">Close</button></div>${msg ? `<p role="alert">${e(msg)}</p>` : ''}
    ${API === null || !a ? '<p>Sign in to switch between apps.</p>' : D ? `<ul>${D.apps.map(appRow).join('')}</ul>${admin()}` : msg ? '' : '<p class="q">Loading…</p>'}</div>`;
  }
  function badge() {
    const n = (D && D.admin && D.pending) || 0;
    document.querySelectorAll('[data-appswitch]').forEach(b => { if (!b.dataset.on) { b.dataset.on = 1; b.type = 'button'; b.classList.add('asw-btn'); b.innerHTML = GRID + `<span class="asw-l">${e(b.dataset.appswitch || 'Apps')}</span>`; b.addEventListener('click', open); }
      let x = b.querySelector('.asw-n'); if (n) { if (!x) { x = document.createElement('span'); x.className = 'asw-n'; b.appendChild(x); } x.textContent = n; } else if (x) x.remove(); b.setAttribute('aria-label', 'Switch app' + (n ? `, ${n} access request${n > 1 ? 's' : ''}` : '')); });
  }
  async function refresh() {
    if (API === null || !auth()) { D = null; badge(); return null; }
    try {
      D = await call('/api/my-apps'); msg = '';
      let was = {}; try { was = JSON.parse(get(SEEN) || '{}'); } catch (x) { /* first time */ }
      const me = auth().u, now = {}; for (const a of D.apps) { now[a.id] = a.access; if (was.u === me && was.a && was.a[a.id] === 'pending' && a.access === 'approved') window.dispatchEvent(new CustomEvent('app-approved', { detail: a })); }
      put(SEEN, JSON.stringify({ u: me, a: now }));
    } catch (x) { if (box) msg = why(x); }
    badge(); draw(); return D;
  }
  async function load() { await refresh(); if (D && D.admin && box) { try { REQ = (await call('/api/admin/app-access')).requests; } catch (x) { msg = why(x); } draw(); } }
  let back = null;
  function open() { if (box && box.isConnected) return; back = document.activeElement; box = document.createElement('div'); box.className = 'asw modal'; document.body.appendChild(box); msg = ''; asking = null; draw(); const c = box.querySelector('[data-as=close]'); if (c) c.focus(); load(); }
  function close() { if (!box) return; box.remove(); box = null; if (back && back.focus) back.focus(); }
  document.addEventListener('keydown', x => {
    if (!box || !box.isConnected) return; if (x.key === 'Escape') { x.stopPropagation(); close(); }
    if (x.key === 'Tab') { const f = [...box.querySelectorAll('button,a[href],textarea')].filter(n => !n.disabled); if (!f.length) return; const i = f.indexOf(document.activeElement); if (x.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { x.preventDefault(); f[x.shiftKey ? f.length - 1 : 0].focus(); } }
  }, true);
  document.addEventListener('click', async x => {
    if (!box) return; if (!box.isConnected) { box = null; return; }
    if (x.target === box) return close();
    const b = x.target.closest('[data-as]'); if (!b || !box.contains(b)) return; x.stopPropagation(); const k = b.dataset.as;
    if (k === 'close') close(); else if (k === 'go') { put(LAST, b.dataset.p); } else if (k === 'ask') { asking = b.dataset.id; draw(); box.querySelector('textarea').focus(); } else if (k === 'noask') { asking = null; draw(); } else if (k === 'all') { showAll = !showAll; draw(); }
    else if (!busy) { busy = true; b.disabled = true; try { await call('/api/admin/app-access/' + b.dataset.id, { method: 'POST', body: { action: k } }); msg = ''; } catch (y) { msg = why(y); } busy = false; await load(); }
  }, true);
  document.addEventListener('submit', async x => {
    const id = x.target.dataset && x.target.dataset.asForm; if (!id) return; x.preventDefault(); x.stopPropagation(); const b = x.target.querySelector('button'); b.disabled = true;
    try { await call('/api/app-access/' + id, { method: 'POST', body: { note: x.target.note.value } }); asking = null; msg = ''; } catch (y) { msg = why(y); } await refresh();
  }, true);
  window.addEventListener('hashchange', close);
  window.addEventListener('app-approved', x => { const d = x.detail; if (d.page === page) return; const t = document.createElement('div'); t.className = 'asw-c'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;z-index:80;left:12px;right:12px;bottom:88px;margin:auto;height:max-content;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.35);color:CanvasText;padding:14px 16px'; t.innerHTML = `<b>You can now use ${e(d.name)}.</b> Open it from the Apps button.`; document.body.appendChild(t); setTimeout(() => t.remove(), 9000); });
  window.AppSwitch = { open, refresh, call, why, remember: p => put(LAST, p), page };
  const boot = () => { badge(); refresh(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 5 * 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
})();
