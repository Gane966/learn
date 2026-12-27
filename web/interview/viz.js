'use strict';
/* Step-through player. Runs Python with a line tracer (tools/interview/tracer.py, inside the Python worker)
   and plays the recording: the line about to run is highlighted, and every variable is drawn as it changes.
   Lists and strings are rows of cells with the index variables (i, lo, hi, slow …) pointing at them, dicts are
   tables, sets are chips, linked nodes are chains of arrows, other objects are cards. Every object has a #number,
   so two names for the same object are easy to spot. Changed values flash. Nothing here leaves the device.

   Use: vzBox(key) returns the markup; vzStart(key, { src, ex, shown, title }) records and plays. */
const VZ = {};
let VZ_TOP = '';   // title for top-level variables in the player being drawn
const VZ_PTR = /^(i|j|k|lo|hi|mid|left|right|l|r|start|end|read|write|w|idx|pos|top|head|tail|slow|fast|cur|prev|lo_i|hi_i)$/;
const VZ_SPEED = { slow: 1300, normal: 700, fast: 300 };
const vzEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function vzBox(key) { return `<div class="vz" data-vz="${vzEsc(key)}" tabindex="-1">${vzBody(key)}</div>`; }
function vzPaint(key) { const el = document.querySelector(`[data-vz="${CSS.escape(key)}"]`); if (el) { el.innerHTML = vzBody(key); const cur = el.querySelector('.vzc .on'); if (cur) { const box = cur.closest('.vzc'); box.scrollTop = Math.max(0, cur.offsetTop - box.clientHeight / 2 + 12); } } return !!el; }

async function vzStart(key, o) {
  vzStop(key);
  VZ[key] = { busy: true, src: o.src, ex: o.ex || '', shown: o.shown || o.src, title: o.title || '', note: o.note || '', speed: (VZ[key] && VZ[key].speed) || 'normal' };
  vzPaint(key);
  let r;
  try { r = await PY.call('trace', { src: o.src, expr: o.ex || '' }, 25000); }
  catch (e) { VZ[key] = { ...VZ[key], busy: false, fail: e.message }; vzPaint(key); return; }
  VZ[key] = { ...VZ[key], busy: false, ...r, i: 0 };
  if (!vzPaint(key)) return;
  if (r.steps.length > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) vzPlay(key);
}
function vzStop(key) { const s = VZ[key]; if (s && s.timer) { clearInterval(s.timer); s.timer = null; } }
function vzPlay(key) {
  const s = VZ[key]; if (!s || !s.steps) return;
  if (s.timer) { vzStop(key); vzPaint(key); return; }
  if (s.i >= s.steps.length - 1) s.i = 0;
  s.timer = setInterval(() => {
    const t = VZ[key]; if (!t || !document.querySelector(`[data-vz="${CSS.escape(key)}"]`)) { if (t) vzStop(key); return; }
    if (t.i >= t.steps.length - 1) { vzStop(key); vzPaint(key); return; }
    t.i++; vzPaint(key);
  }, VZ_SPEED[s.speed] || 700);
  vzPaint(key);
}
function vzGo(key, i) { const s = VZ[key]; if (!s || !s.steps) return; vzStop(key); s.i = Math.max(0, Math.min(s.steps.length - 1, i)); vzPaint(key); }

/* ---- drawing values ---- */
function vzDeep(v, h, d) {                       // a string that changes when anything inside changes
  if (!v) return '';
  if (v.p !== undefined) return v.p;
  const o = h[v.r]; if (!o || d > 5) return '#' + v.r;
  if (o.k === 'list' || o.k === 'set') return o.c + '#' + v.r + '[' + o.i.map(x => vzDeep(x, h, d + 1)).join(',') + ']';
  if (o.k === 'dict') return '{#' + v.r + o.i.map(([a, b]) => vzDeep(a, h, d + 1) + ':' + vzDeep(b, h, d + 1)).join(',') + '}';
  return o.c + '#' + v.r + '(' + o.f.map(([n, x]) => n + '=' + (o.f.length > 1 && /^(next|prev)$/.test(n) && x.r ? '#' + x.r : vzDeep(x, h, d + 1))).join(',') + ')';
}
function vzVal(v, cx, d) {
  d = d || 0;
  if (!v) return '';
  if (v.p !== undefined) return `<span class="vp${v.s ? ' s' : ''}">${vzEsc(v.p)}</span>`;
  const o = cx.h[v.r]; if (!o) return `<span class="vref">#${v.r}</span>`;
  if (cx.seen.has(v.r) || d > 3) return `<span class="vref" title="The same object as #${v.r}">#${v.r}</span>`;
  cx.seen.add(v.r);
  const tag = `<span class="vtag">${vzEsc(o.c)} <b>#${v.r}</b></span>`;
  let html;
  if (o.k === 'list') {
    const pts = d === 0 ? cx.ptr : [], prev = cx.prevCells && d === 0 ? cx.prevCells : null;
    html = `<div class="vl">${tag}<div class="cells">${o.i.map((x, i) => { const here = pts.filter(p => p[1] === i).map(p => p[0]); const ch = prev && prev[i] !== vzDeep(x, cx.h, 1); return `<div class="cell${ch ? ' chg' : ''}${here.length ? ' at' : ''}"><i class="ix">${i}</i><div class="cv">${vzVal(x, cx, d + 1)}</div>${here.length ? `<span class="ptr">${here.map(vzEsc).join(' ')}</span>` : ''}</div>`; }).join('')}${o.m ? `<div class="cell more">+${o.m}</div>` : ''}${!o.i.length ? '<span class="empty">empty</span>' : ''}</div></div>`;
  } else if (o.k === 'dict') {
    html = `<div class="vd">${tag}${o.i.length ? `<table>${o.i.map(([a, b]) => `<tr><th>${vzVal(a, cx, d + 1)}</th><td>${vzVal(b, cx, d + 1)}</td></tr>`).join('')}</table>` : '<span class="empty">empty</span>'}${o.m ? `<span class="fine">+${o.m} more</span>` : ''}</div>`;
  } else if (o.k === 'set') {
    html = `<div class="vs">${tag}<div class="chipz">${o.i.map(x => `<span>${vzVal(x, cx, d + 1)}</span>`).join('') || '<span class="empty">empty</span>'}</div></div>`;
  } else {
    const nx = o.f.find(([n]) => /^(next|nxt)$/.test(n));
    if (nx) {                                    // a linked node: draw the chain
      const parts = []; let cur = v, guard = 0; const been = new Set();
      while (cur && cur.r && guard++ < 14) {
        if (been.has(cur.r)) { parts.push(`<span class="loop">↺ back to #${cur.r}</span>`); break; }
        been.add(cur.r); cx.seen.add(cur.r); const n = cx.h[cur.r]; if (!n) break;
        const val = n.f.find(([k]) => !/^(next|nxt|prev)$/.test(k));
        parts.push(`<span class="node"><b>${val ? vzVal(val[1], cx, d + 2) : ''}</b><i>#${cur.r}</i></span>`);
        const nn = n.f.find(([k]) => /^(next|nxt)$/.test(k)); cur = nn ? nn[1] : null;
        if (cur && cur.r) parts.push('<span class="arr" aria-hidden="true">→</span>'); else { parts.push('<span class="arr" aria-hidden="true">→</span><span class="vp">None</span>'); break; }
      }
      html = `<div class="vchain">${parts.join('')}</div>`;
    } else html = `<div class="vo">${tag}${o.f.map(([n, x]) => `<div class="vrow"><span class="vn">${vzEsc(n)}</span>${vzVal(x, cx, d + 1)}</div>`).join('') || '<span class="empty">no fields</span>'}</div>`;
  }
  return html;
}
function vzFrame(fr, i, all, st, prev, h) {
  const inner = i === all.length - 1, ints = fr[1].filter(([n, v]) => v.p !== undefined && /^-?\d+$/.test(v.p) && VZ_PTR.test(n)).map(([n, v]) => [n, +v.p]);
  const pv = prev && prev.f.find(f => f[0] === fr[0]) ? Object.fromEntries(prev.f.find(f => f[0] === fr[0])[1].map(([n, v]) => [n, [v, prev.h]])) : {};
  const rows = fr[1].map(([n, v]) => {
    const now = vzDeep(v, h, 0), was = pv[n] ? vzDeep(pv[n][0], pv[n][1], 0) : null, isNew = prev && was === null, ch = was !== null && was !== now;
    let cells = null;                          // per-cell change marks for lists
    if (pv[n] && v.r && pv[n][0].r) { const a = h[v.r], b = pv[n][1][pv[n][0].r]; if (a && b && a.k === 'list' && b.k === 'list') cells = b.i.map(x => vzDeep(x, pv[n][1], 1)); }
    let val;
    if (v.p !== undefined && v.s && ints.length && v.p.length <= 44 && inner) {   // a string with index pointers: draw it as cells
      const txt = (() => { try { return JSON.parse(v.p.replace(/^'|'$/g, '"')); } catch (e) { return null; } })();
      if (txt !== null) val = `<div class="vl"><span class="vtag">str</span><div class="cells">${[...txt].map((c, k) => { const here = ints.filter(p => p[1] === k).map(p => p[0]); return `<div class="cell${here.length ? ' at' : ''}"><i class="ix">${k}</i><div class="cv"><span class="vp s">${vzEsc(c)}</span></div>${here.length ? `<span class="ptr">${here.map(vzEsc).join(' ')}</span>` : ''}</div>`; }).join('')}</div></div>`;
    }
    if (!val) val = vzVal(v, { h, seen: new Set(), ptr: inner ? ints : [], prevCells: cells }, 0);
    return `<div class="vrow${ch ? ' chg' : ''}${isNew ? ' new' : ''}"><span class="vn">${vzEsc(n)}</span><div class="vv">${val}</div></div>`;
  }).join('');
  return `<div class="vf${inner ? ' cur' : ''}"><div class="vfh"><b>${vzEsc(fr[0] === 'module' ? (VZ_TOP || 'Your example') : fr[0] + '()')}</b>${inner ? '<span>running</span>' : '<span>waiting for the call below</span>'}</div>${rows || '<p class="fine">No variables yet.</p>'}</div>`;
}
function vzBody(key) {
  const s = VZ[key];
  if (!s) return '';
  if (s.busy) return `<div class="vzwait" role="status"><span class="spin" aria-hidden="true"></span>${PY.live ? 'Recording each step…' : 'Getting Python ready. The first time downloads about 13 MB…'}</div>`;
  if (s.fail) return `<div class="con"><span class="er">${vzEsc(s.fail)}</span></div>`;
  VZ_TOP = /^code-/.test(key) ? 'Your example' : 'Your program';
  const N = s.steps.length, st = s.steps[s.i], prev = s.i ? s.steps[s.i - 1] : null;
  const main = s.shown.split('\n'), ex = s.ex ? s.ex.split('\n') : [];
  const codeBlock = (lines, x, label) => `<div class="vzc"${x ? ' data-x="1"' : ''}><div class="vzcl">${label}</div>${lines.map((t, k) => `<div class="ln${st && st.x === x && st.l === k + 1 ? ' on' : ''}${s.err && !st && s.err.line === k + 1 && (s.err.x || 0) === x ? ' bad' : ''}"><i>${k + 1}</i><code>${hl(t, 'py') || ' '}</code></div>`).join('')}</div>`;
  if (!N) {
    return `${codeBlock(main, 0, 'Code')}<div class="vzmsg">${s.err ? `<div class="con"><span class="er">${vzEsc(s.err.type + ': ' + s.err.msg)}</span></div>` : `<p>Nothing ran inside the code yet. ${s.note || 'Write the function first, then step through it.'}</p>`}${s.out ? `<div class="con">${vzEsc(s.out)}</div>` : ''}</div>`;
  }
  const line = st.x ? ex[st.l - 1] : main[st.l - 1], fname = st.f.length ? st.f[st.f.length - 1][0] : '';
  const say = st.e === 'return' ? `<b>${vzEsc(fname)}()</b> returns ${vzVal(st.rv, { h: st.h, seen: new Set(), ptr: [] })}` : `Next: line ${st.l}${st.x ? ' of the example' : ''} <code>${vzEsc((line || '').trim())}</code>`;
  const out = (s.out || '').slice(0, st.o);
  const last = s.i === N - 1;
  return `<div class="vzg">
  <div class="vzcode">${codeBlock(main, 0, s.ex ? 'Code' : 'Code')}${ex.length ? codeBlock(ex, 1, 'Example') : ''}</div>
  <div class="vzst"><div class="vzsay${st.e === 'return' ? ' ret' : ''}" aria-live="polite">${say}</div>
   <div class="vzfr">${st.f.map((fr, i) => fr[1].length || i === st.f.length - 1 ? vzFrame(fr, i, st.f, st, prev, st.h) : '').join('') || '<p class="fine">Starting…</p>'}</div>
   ${out ? `<div class="vzout"><b>Printed</b><div class="con">${vzEsc(out)}</div></div>` : ''}
   ${last && s.result ? `<div class="vzres"><b>Result</b> <code>${vzEsc(s.result.repr)}</code></div>` : ''}${last && s.err ? `<div class="con"><span class="er">${vzEsc(s.err.type + ': ' + s.err.msg)}</span></div>` : ''}${last && s.cut ? '<p class="fine">Stopped after 500 steps.</p>' : ''}</div>
  </div>
  <div class="vzctl" role="group" aria-label="Step controls">
   <button class="vb" data-vza="first" data-vzk="${vzEsc(key)}" aria-label="First step" ${s.i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 5v14M18 6l-8 6 8 6z"/></svg></button>
   <button class="vb" data-vza="prev" data-vzk="${vzEsc(key)}" aria-label="Previous step" ${s.i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
   <button class="vb play" data-vza="play" data-vzk="${vzEsc(key)}" aria-label="${s.timer ? 'Pause' : 'Play'}">${s.timer ? '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'}</button>
   <button class="vb" data-vza="next" data-vzk="${vzEsc(key)}" aria-label="Next step" ${last ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
   <button class="vb" data-vza="last" data-vzk="${vzEsc(key)}" aria-label="Last step" ${last ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M18 5v14M6 6l8 6-8 6z"/></svg></button>
   <input type="range" min="0" max="${N - 1}" value="${s.i}" data-vzr="${vzEsc(key)}" aria-label="Step ${s.i + 1} of ${N}" style="--p:${N > 1 ? s.i / (N - 1) * 100 : 100}%">
   <span class="vzn">${s.i + 1}<small>/${N}</small></span>
   <select data-vzs="${vzEsc(key)}" aria-label="Speed">${Object.keys(VZ_SPEED).map(k => `<option value="${k}" ${s.speed === k ? 'selected' : ''}>${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select>
  </div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vza]'); if (!b) return; const k = b.dataset.vzk, s = VZ[k]; if (!s || !s.steps) return;
  const a = b.dataset.vza; if (a === 'play') vzPlay(k); else vzGo(k, a === 'first' ? 0 : a === 'prev' ? s.i - 1 : a === 'next' ? s.i + 1 : s.steps.length - 1);
  const again = document.querySelector(`[data-vz="${CSS.escape(k)}"] [data-vza="${a}"]`); if (again && !again.disabled) again.focus();
});
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.vzr; if (k !== undefined && VZ[k]) { vzGo(k, +e.target.value); const r = document.querySelector(`[data-vzr="${CSS.escape(k)}"]`); if (r) r.focus(); } });
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.vzs; if (k !== undefined && VZ[k]) { VZ[k].speed = e.target.value; if (VZ[k].timer) { vzStop(k); vzPlay(k); } } });
document.addEventListener('keydown', e => {
  const box = e.target.closest && e.target.closest('.vz'); if (!box || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range') return;
  const k = box.dataset.vz, s = VZ[k]; if (!s || !s.steps) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); vzGo(k, s.i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); vzGo(k, s.i - 1); } else if (e.key === ' ' && e.target.type !== 'range') { e.preventDefault(); vzPlay(k); } else return;
  const r = box.querySelector('[data-vzr]'); if (r && e.target.type === 'range') r.focus();
});
