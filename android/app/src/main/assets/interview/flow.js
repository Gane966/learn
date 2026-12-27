'use strict';
/* Animated lesson diagrams. A diagram is plain data (interview/visuals.js): boxes, arrows between them, and
   steps. Each step has a caption, the boxes it lights up, the arrows a dot travels along, and optional new
   text for boxes (to show a value changing). The player moves through the steps on its own, and the
   reader can pause, go back or step forward. With reduced motion, nothing moves on its own.

   flowBox(key, spec) returns the markup; flowMount(root) starts any diagrams inside root. */
const FL = {};
const flEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const FL_KIND = { svc: ['--fl-svc', '--fl-svci'], db: ['--fl-db', '--fl-dbi'], q: ['--fl-q', '--fl-qi'], user: ['--fl-user', '--fl-useri'], bad: ['--fl-bad', '--fl-badi'], ok: ['--fl-ok', '--fl-oki'], note: ['--fl-note', '--fl-notei'] };
function flowBox(key, spec) { FL[key] = FL[key] || { spec, i: 0, timer: null }; FL[key].spec = spec; return `<figure class="flow" data-flow="${flEsc(key)}" aria-label="${flEsc(spec.title || 'Diagram')}">${flowBody(key)}</figure>`; }
function flowBody(key) {
  const f = FL[key], sp = f.spec, st = sp.steps[f.i] || {}, W = sp.w || 640, H = sp.h || 300, N = sp.nodes, by = Object.fromEntries(N.map(n => [n.id, n]));
  const on = new Set(st.on || []), set = st.set || {}, hide = new Set(st.hide || []);
  const c = n => ({ x: n.x + (n.w || 130) / 2, y: n.y + (n.h || 56) / 2 });
  const edge = (a, b) => { const A = by[a], B = by[b]; if (!A || !B) return null; const p = c(A), q = c(B), ax = (A.w || 130) / 2 + 4, ay = (A.h || 56) / 2 + 4, bx = (B.w || 130) / 2 + 8, by2 = (B.h || 56) / 2 + 8;
    const dx = q.x - p.x, dy = q.y - p.y, ta = Math.min(dx ? ax / Math.abs(dx) : 1e9, dy ? ay / Math.abs(dy) : 1e9), tb = Math.min(dx ? bx / Math.abs(dx) : 1e9, dy ? by2 / Math.abs(dy) : 1e9);
    return { x1: p.x + dx * ta, y1: p.y + dy * ta, x2: q.x - dx * tb, y2: q.y - dy * tb }; };
  const curve = e => e.bend ? (() => { const mx = (e.p.x1 + e.p.x2) / 2, my = (e.p.y1 + e.p.y2) / 2, nx = -(e.p.y2 - e.p.y1), ny = e.p.x2 - e.p.x1, L = Math.hypot(nx, ny) || 1; return `M${e.p.x1},${e.p.y1} Q${mx + nx / L * e.bend},${my + ny / L * e.bend} ${e.p.x2},${e.p.y2}`; })() : `M${e.p.x1},${e.p.y1} L${e.p.x2},${e.p.y2}`;
  const edges = (sp.edges || []).filter(([a, b]) => !hide.has(a) && !hide.has(b)).map(([a, b, label, bend]) => ({ a, b, label, bend, p: edge(a, b) })).filter(e => e.p);
  const goes = (st.go || []).map(([a, b, label, bend]) => { const ex = edges.find(e => e.a === a && e.b === b); return { a, b, label, p: edge(a, b), bend: bend !== undefined ? bend : ex ? ex.bend : 0 }; }).filter(e => e.p);
  const motion = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  const svg = `<div class="flsc"><svg viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true" style="--fw:${W}px"><defs><marker id="fa-${flEsc(key)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--fl-edge)"/></marker></defs>
  ${(sp.zones || []).map(z => `<g class="fz"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="18"/><text x="${z.x + 14}" y="${z.y + 22}">${flEsc(z.label)}</text></g>`).join('')}
  ${edges.map(e => `<g class="fe${goes.some(g => g.a === e.a && g.b === e.b) ? ' hot' : ''}"><path d="${curve(e)}" marker-end="url(#fa-${flEsc(key)})"/>${e.label ? `<text x="${(e.p.x1 + e.p.x2) / 2}" y="${(e.p.y1 + e.p.y2) / 2 - 8 + (e.bend ? -e.bend / 2 : 0)}">${flEsc(e.label)}</text>` : ''}</g>`).join('')}
  ${N.map(n => { if (hide.has(n.id)) return ''; const k = FL_KIND[n.kind || 'svc'], w = n.w || 130, h = n.h || 56, txt = set[n.id] !== undefined ? set[n.id] : n.label, lines = String(txt).split('\n'), sub = set[n.id] !== undefined && String(set[n.id]).includes('\n') ? '' : n.sub;
    return `<g class="fn${on.has(n.id) ? ' on' : ''}${(st.go || []).some(g => g[1] === n.id) ? ' dest' : ''}${on.size && !on.has(n.id) ? ' dim' : ''}${set[n.id] !== undefined ? ' chg' : ''}" style="--f:var(${k[0]});--fi:var(${k[1]})" transform="translate(${n.x},${n.y})"><rect width="${w}" height="${h}" rx="${n.round || 14}"/>
    ${lines.map((t, i) => `<text x="${w / 2}" y="${h / 2 + (i - (lines.length - 1) / 2) * 18 + (sub ? -6 : 5)}" class="${i ? 'l2' : ''}">${flEsc(t)}</text>`).join('')}${sub ? `<text x="${w / 2}" y="${h / 2 + 14 + (lines.length - 1) * 9}" class="sub">${flEsc(sub)}</text>` : ''}</g>`; }).join('')}
  ${motion ? goes.map((g, i) => `<circle r="7" class="fdot${g.label === 'x' ? ' bad' : ''}"><animateMotion dur="1.1s" begin="${0.15 + i * 0.25}s" fill="freeze" path="${curve(g)}" calcMode="spline" keySplines="0.4 0 0.2 1" keyTimes="0;1"/></circle>`).join('') : ''}
  </svg></div>`;
  const n = sp.steps.length;
  return `${svg}<figcaption><div class="flcap">${sp.steps.map((x, i) => `<span class="${i === f.i ? 'on' : ''}"${i === f.i ? ' aria-live="polite"' : ' aria-hidden="true"'}><b>${i + 1}.</b> ${md(x.cap || '').replace(/^<p>|<\/p>$/g, '')}</span>`).join('')}</div>
  <div class="flctl"><button class="vb" data-fla="prev" data-flk="${flEsc(key)}" aria-label="Previous step" ${f.i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button class="vb play" data-fla="play" data-flk="${flEsc(key)}" aria-label="${f.timer ? 'Pause' : 'Play'}">${f.timer ? '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'}</button><button class="vb" data-fla="next" data-flk="${flEsc(key)}" aria-label="Next step" ${f.i < n - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
  <span class="fldots">${sp.steps.map((_, i) => `<button class="${i === f.i ? 'on' : i < f.i ? 'past' : ''}" data-fla="go" data-fli="${i}" data-flk="${flEsc(key)}" aria-label="Step ${i + 1}"></button>`).join('')}</span></div></figcaption>`;
}
function flowPaint(key) {
  const el = document.querySelector(`[data-flow="${CSS.escape(key)}"]`); if (!el) return false; const sc = el.querySelector('.flsc'), keep = sc ? sc.scrollLeft : 0;
  el.innerHTML = flowBody(key);
  const box = el.querySelector('.flsc'), svg = box && box.querySelector('svg');           // narrow screens: follow the action
  if (box && svg && svg.clientWidth > box.clientWidth + 4) {
    box.scrollLeft = keep; let on = [...svg.querySelectorAll('.fn.chg rect')]; if (!on.length) on = [...svg.querySelectorAll('.fn.dest rect')]; if (!on.length) on = [...svg.querySelectorAll('.fn.on rect')].slice(-2); if (!on.length) return true;
    const r = box.getBoundingClientRect(), xs = on.map(n => { const b = n.getBoundingClientRect(); return b.left + b.width / 2 - r.left + box.scrollLeft; });
    box.scrollTo({ left: Math.max(0, (Math.min(...xs) + Math.max(...xs)) / 2 - box.clientWidth / 2), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  return true;
}
function flowStop(key) { const f = FL[key]; if (f && f.timer) { clearInterval(f.timer); f.timer = null; } }
function flowPlay(key) {
  const f = FL[key]; if (!f) return; if (f.timer) { flowStop(key); flowPaint(key); return; }
  f.timer = setInterval(() => { if (!document.querySelector(`[data-flow="${CSS.escape(key)}"]`)) return flowStop(key); f.i = (f.i + 1) % f.spec.steps.length; flowPaint(key); }, f.spec.ms || 3200);
  flowPaint(key);
}
function flowMount(root) {
  root.querySelectorAll('[data-flow]').forEach(el => { const k = el.dataset.flow, f = FL[k]; if (!f) return; flowStop(k); f.i = 0; flowPaint(k); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) flowPlay(k); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fla]'); if (!b) return; const k = b.dataset.flk, f = FL[k]; if (!f) return; const a = b.dataset.fla, n = f.spec.steps.length;
  if (a === 'play') flowPlay(k); else { flowStop(k); f.i = a === 'go' ? +b.dataset.fli : Math.max(0, Math.min(n - 1, f.i + (a === 'next' ? 1 : -1))); flowPaint(k); }
  const again = document.querySelector(`[data-flow="${CSS.escape(k)}"] [data-fla="${a}"]${a === 'go' ? `[data-fli="${b.dataset.fli}"]` : ''}`); if (again && !again.disabled) again.focus();
});
