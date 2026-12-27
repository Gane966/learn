'use strict';
/* Runs every worked example (interview/examples.js) against its problem's model solution with the same
   step-through tracer the app uses, and writes interview/examples.json: the real output of each example
   and how many steps it takes. Fails if any example errors, prints nothing and returns None, or takes
   more steps than the player can show.   node tools/interview/build_examples.js */
const fs = require('fs'), path = require('path');
const { loadPyodide } = require('pyodide');
const ROOT = path.join(__dirname, '..', '..');
(async () => {
  const py = await loadPyodide({ indexURL: path.join(ROOT, 'node_modules', 'pyodide') + '/' });
  py.runPython(fs.readFileSync(path.join(__dirname, 'tracer.py'), 'utf8'));
  const trace = py.globals.get('_mr_trace');
  const P = require(path.join(ROOT, 'interview', 'problems.js')), EX = require(path.join(ROOT, 'interview', 'examples.js'));
  const out = {}, bad = [];
  for (const p of P) {
    const list = EX[p.id];
    if (!list || list.length < 3) { bad.push(`${p.id}: needs 3 examples`); continue; }
    out[p.id] = [];
    for (const e of list) {
      const r = JSON.parse(await trace(p.sol + '\n' + (p.prep || ''), e.run));
      const shown = (r.out || '').trim() || (r.result && r.result.repr !== 'None' ? r.result.repr : (r.result ? 'None' : ''));
      if (r.err) bad.push(`${p.id}: ${e.run.split('\n')[0]} -> ${r.err.type}: ${r.err.msg}`);
      else if (!shown) bad.push(`${p.id}: ${e.run.split('\n')[0]} -> shows nothing`);
      else if (r.cut) bad.push(`${p.id}: ${e.run.split('\n')[0]} -> more than 500 steps`);
      out[p.id].push({ out: shown, steps: r.steps.length });
    }
  }
  // lesson pictures: every "Try it" program must run, and diagrams must be well formed
  const V = require(path.join(ROOT, 'interview', 'visuals.js')), DAYS = require(path.join(ROOT, 'interview', 'days.js'));
  let runs = 0, diagrams = 0;
  for (const d of DAYS) d.learn.forEach((l, j) => { if (!V[d.n + '-' + j]) bad.push(`lesson ${d.n}-${j} (${l.t}): no picture`); });
  for (const [k, v] of Object.entries(V)) {
    const [dn, j] = k.split('-').map(Number), lesson = (DAYS.find(d => d.n === dn) || { learn: [] }).learn[j];
    if (!lesson) { bad.push(`visual ${k}: no such lesson`); continue; }
    if (v.d) { diagrams++; const ids = new Set(v.d.nodes.map(n => n.id));
      for (const e of v.d.edges || []) if (!ids.has(e[0]) || !ids.has(e[1])) bad.push(`visual ${k}: arrow ${e[0]} → ${e[1]} has a missing box`);
      for (const [i, st] of v.d.steps.entries()) { for (const id of [...(st.on || []), ...Object.keys(st.set || {}), ...(st.hide || [])]) if (!ids.has(id)) bad.push(`visual ${k} step ${i + 1}: no box "${id}"`); for (const g of st.go || []) if (!ids.has(g[0]) || !ids.has(g[1])) bad.push(`visual ${k} step ${i + 1}: dot on a missing arrow`); if (!st.cap) bad.push(`visual ${k} step ${i + 1}: no caption`); }
      for (const n of v.d.nodes) if (n.x < 0 || n.y < 0 || n.x + (n.w || 130) > (v.d.w || 640) + 1 || n.y + (n.h || 56) > (v.d.h || 300) + 1) bad.push(`visual ${k}: box ${n.id} is outside the picture`); }
    const prog = v.run || (v.lesson ? lesson.c : null);
    if (prog) { const r = JSON.parse(await trace(prog, '')); runs++; if (r.err) bad.push(`visual ${k}: Try it fails: ${r.err.type}: ${r.err.msg}`); else if (r.steps.length < 2) bad.push(`visual ${k}: Try it has nothing to step through`); else if (r.cut) bad.push(`visual ${k}: Try it takes more than 500 steps`); }
  }
  console.log(`Lessons: ${diagrams} diagrams checked, ${runs} Try it programs run.`);
  if (bad.length) { console.error('FAILED:\n  ' + bad.join('\n  ')); process.exit(1); }
  fs.writeFileSync(path.join(ROOT, 'interview', 'examples.json'), JSON.stringify(out, null, 1));
  const n = Object.values(out).reduce((a, x) => a + x.length, 0);
  console.log(`OK: ${n} examples for ${Object.keys(out).length} problems; every one runs against the model solution.`);
})();
