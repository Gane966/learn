/* Code editor, Python runner and SQL runner for Merge Ready.
   Code runs in Web Workers on the user's own device, never on the server, and is stopped if it runs too long. */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- syntax colours ---------- */
const PY_KW = 'and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|None|True|False|self';
const SQL_KW = 'select|from|where|group|by|having|order|limit|offset|join|left|right|inner|outer|on|as|and|or|not|in|is|null|exists|case|when|then|else|end|distinct|union|all|with|over|partition|desc|asc|insert|into|values|update|set|delete|create|table|index|unique|primary|key|references|integer|text|real|conflict|do|nothing|begin|commit|rollback|explain|query|plan|default|check|between|like|drop|if|returning|recursive|for';
const HL = {
  py: new RegExp(`(#[^\\n]*)|("""[\\s\\S]*?"""|'''[\\s\\S]*?'''|[frbFRB]?"(?:\\\\.|[^"\\\\\\n])*"|[frbFRB]?'(?:\\\\.|[^'\\\\\\n])*')|\\b(${PY_KW})\\b|\\b(\\d[\\d_.]*)\\b|(@[\\w.]+|\\b[A-Za-z_]\\w*(?=\\())`, 'g'),
  sql: new RegExp(`(--[^\\n]*)|('(?:''|[^'])*')|\\b(${SQL_KW})\\b|\\b(\\d[\\d.]*)\\b|(\\b[A-Za-z_]\\w*(?=\\())`, 'gi')
};
function hl(code, lang) {
  let out = '', at = 0;
  for (const m of String(code).matchAll(HL[lang] || HL.py)) {
    out += esc(code.slice(at, m.index));
    out += `<i class="h${m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : 'f'}">${esc(m[0])}</i>`;
    at = m.index + m[0].length;
  }
  return out + esc(code.slice(at));
}

/* ---------- small markup: **bold**, `code`, ``` blocks, "- " and "1. " lists ---------- */
function md(t) {
  const inline = s => s.split(/(`[^`\n]+`)/).map(p => /^`.+`$/.test(p) ? `<code>${esc(p.slice(1, -1))}</code>` : esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')).join('');
  return String(t || '').split(/(^```\n[\s\S]*?\n```$)/m).map(part => {
    if (part.startsWith('```\n')) { const c = part.slice(4, -4); return `<pre class="code">${hl(c, /select |create |insert /i.test(c) && !/def /.test(c) ? 'sql' : 'py')}</pre>`; }
    return part.trim().split(/\n{2,}/).filter(Boolean).map(b => {
      const L = b.split('\n'); let h = '', buf = [], list = [], tag = '';
      const flush = () => { if (buf.length) h += `<p>${buf.map(inline).join('<br>')}</p>`; buf = []; if (list.length) h += `<${tag}>${list.map(x => `<li>${inline(x)}</li>`).join('')}</${tag}>`; list = []; };
      for (const l of L) { const m = l.match(/^(- |\d+\. )(.*)/); if (m) { if (buf.length) flush(); tag = m[1] === '- ' ? 'ul' : 'ol'; list.push(m[2]); } else { if (list.length) flush(); buf.push(l); } }
      flush(); return h;
    }).join('');
  }).join('');
}

/* ---------- editor: a textarea over coloured text, with line numbers ---------- */
const KEYS = { py: ['Tab', '(', ')', '[', ']', '{', '}', ':', '=', '_', '"', '#', '<', '>', '-', '+', '*', '.'], sql: ['Tab', '(', ')', ',', '*', "'", '=', '<', '>', '_', '.', ';', '-', '%'] };
const EDIT = {};
function editorHtml(id, code, lang, label, small) {
  EDIT[id] = { code, lang };
  return `<div class="ed${small ? ' small' : ''}" data-ed="${id}"><div class="ed-s"><div class="ed-n" aria-hidden="true"></div><div class="ed-b"><pre aria-hidden="true"></pre><textarea id="${id}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="${esc(label)}">${esc(code)}</textarea></div></div>
  <div class="ed-k" aria-label="Quick keys">${KEYS[lang].map(k => `<button type="button" tabindex="-1" data-key="${esc(k)}">${esc(k)}</button>`).join('')}</div></div>`;
}
function mountEditors(root, onChange) {
  root.querySelectorAll('.ed').forEach(box => {
    if (box.dataset.on) return; box.dataset.on = 1;
    const id = box.dataset.ed, ta = box.querySelector('textarea'), pre = box.querySelector('pre'), num = box.querySelector('.ed-n'), lang = EDIT[id].lang;
    let lines = 0;
    const paint = () => {
      pre.innerHTML = hl(ta.value, lang) + '\n';
      const n = ta.value.split('\n').length;
      if (n !== lines) { lines = n; num.innerHTML = Array.from({ length: n }, (_, i) => i + 1).join('<br>'); ta.rows = n; }
      const widest = Math.max(...ta.value.split('\n').map(l => l.length)); ta.style.width = pre.style.width = `max(100%, ${widest + 4}ch)`;
    };
    const put = (text, from, to, back) => {     // keeps the browser's own undo history where it can
      ta.focus(); ta.setSelectionRange(from, to);
      let ok = false; try { ok = document.execCommand('insertText', false, text); } catch (e) { /* older browsers */ }
      if (!ok || (text && ta.value.slice(from, from + text.length) !== text)) ta.setRangeText(text, from, to, 'end');
      if (back) ta.setSelectionRange(from + text.length - back, from + text.length - back);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const tab = shift => {
      const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, ls = v.lastIndexOf('\n', a - 1) + 1;
      if (a === b && !shift) return put(' '.repeat(4 - (a - ls) % 4), a, b);
      const end = b > a && v[b - 1] === '\n' ? b - 1 : b, block = v.slice(ls, end);
      const next = block.split('\n').map(l => shift ? l.replace(/^ {1,4}/, '') : '    ' + l).join('\n');
      if (next === block) return;
      put(next, ls, end); if (a !== b) ta.setSelectionRange(ls, ls + next.length); else ta.setSelectionRange(Math.max(ls, a - (block.length - next.length)), Math.max(ls, a - (block.length - next.length)));
    };
    ta.addEventListener('input', () => { EDIT[id].code = ta.value; paint(); if (onChange) onChange(id, ta.value); });
    let esced = false;                          // Escape, then Tab, leaves the editor with the keyboard
    ta.addEventListener('keydown', e => {
      if (e.key === 'Escape') { esced = true; return; }
      if (e.key === 'Tab' && !esced) { e.preventDefault(); tab(e.shiftKey); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); const b = document.querySelector(`[data-run="${id}"]`); if (b) b.click(); }
      else if (e.key === 'Enter' && !e.isComposing) {
        const a = ta.selectionStart, line = ta.value.slice(ta.value.lastIndexOf('\n', a - 1) + 1, a), ind = line.match(/^ */)[0];
        e.preventDefault(); put('\n' + ind + (lang === 'py' && /:\s*(#.*)?$/.test(line) ? '    ' : ''), a, ta.selectionEnd);
      }
      if (e.key !== 'Tab') esced = false;
    });
    box.querySelector('.ed-k').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); });
    box.querySelector('.ed-k').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.key; if (k === 'Tab') tab(false); else put(k, ta.selectionStart, ta.selectionEnd); });
    paint();
  });
}
function setEditor(id, code) { const t = document.getElementById(id); if (t) { t.value = code; t.dispatchEvent(new Event('input', { bubbles: true })); } }

/* ---------- workers with a time limit ---------- */
function makeRunner(source, first) {
  let w = null, url = null, seq = 0, ready = null; const wait = new Map();
  function start() {
    url = url || URL.createObjectURL(new Blob([source()], { type: 'text/javascript' }));
    w = new Worker(url);
    w.onmessage = e => { const p = wait.get(e.data.id); if (p) { wait.delete(e.data.id); clearTimeout(p.t); e.data.fail ? p.no(new Error(e.data.fail)) : p.ok(e.data.r); } };
    w.onerror = e => { e.preventDefault(); stop(e.message || 'The code runner stopped.'); };
    ready = send('init', first(), 180000); ready.catch(() => {});
    return ready;
  }
  function stop(msg) { if (w) w.terminate(); w = null; ready = null; for (const p of wait.values()) { clearTimeout(p.t); p.no(Object.assign(new Error(msg), { stopped: true })); } wait.clear(); }
  function send(type, data, ms) {
    return new Promise((ok, no) => { const id = ++seq; const t = setTimeout(() => stop(type === 'init' ? 'It took too long to start. Check your internet and try again.' : `Stopped after ${ms / 1000} seconds. Is there an endless loop?`), ms); wait.set(id, { ok, no, t }); w.postMessage({ id, type, data }); });
  }
  return {
    get live() { return !!w; },
    warm() { return ready || start(); },
    async call(type, data, ms) { try { await (ready || start()); } catch (e) { stop(e.message); throw e; } return send(type, data, ms || 12000); },
    stop: () => stop('Stopped.')
  };
}

const PY_HARNESS = `
import ast, asyncio, builtins, contextlib, io, json, sys, traceback
class _Out(io.TextIOBase):
    def __init__(self): self.parts, self.n = [], 0
    def write(self, s):
        if self.n < 20000: self.parts.append(s[:20000 - self.n])
        self.n += len(s); return len(s)
    def text(self): return "".join(self.parts) + ("\\n… output cut at 20,000 characters" if self.n > 20000 else "")
def _no_input(*a): raise RuntimeError("input() isn't available here. Put your test values in the code.")
builtins.input = _no_input
def _err(e):
    if isinstance(e, SyntaxError) and e.filename == "main.py":
        return {"type": type(e).__name__, "msg": e.msg, "line": e.lineno, "trace": "".join(traceback.format_exception_only(type(e), e))}
    fr = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "main.py"]
    head = "".join(f'  line {f.lineno}, in {f.name}\\n' for f in (fr[-6:] if len(fr) > 6 else fr))
    return {"type": type(e).__name__, "msg": str(e), "line": fr[-1].lineno if fr else None, "trace": head + "".join(traceback.format_exception_only(type(e), e))}
async def _exec(src, ns, name="main.py"):
    r = eval(compile(src, name, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT), ns)
    if asyncio.iscoroutine(r): await r
async def _settle():
    me = asyncio.current_task()
    rest = [t for t in asyncio.all_tasks() if t is not me]
    if rest:
        for r in await asyncio.gather(*rest, return_exceptions=True):
            if isinstance(r, Exception): raise r
async def _mr(kind, src, prep="", cases="[]", checks="[]"):
    ns, out, tests, err = {"__name__": "__main__"}, _Out(), [], None
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        try:
            await _exec(src, ns)
            if kind == "run": await _settle()
        except (Exception, SystemExit) as e: err = _err(e)
        if kind == "test" and not err:
            exec(prep, ns)
            for expr, want in json.loads(cases):
                try:
                    w = eval(want, ns); g = eval(expr, ns)
                    tests.append({"name": expr, "ok": type(g) == type(w) and g == w or (g == w and not isinstance(g, bool) and not isinstance(w, bool)), "got": repr(g)[:300], "want": want})
                except Exception as e: tests.append({"name": expr, "ok": False, "err": _err(e), "want": want})
            for name, code in json.loads(checks):
                try: await _exec(code, ns, "check.py"); tests.append({"name": name, "ok": True})
                except AssertionError as e:
                    ln = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == "check.py"]
                    msg = (e.args[0] if isinstance(e.args[0], str) else "got " + repr(e.args[0])[:200]) if e.args else ""
                    tests.append({"name": name, "ok": False, "msg": msg, "code": code.split("\\n")[ln[-1] - 1].strip() if ln and not msg else "", "err": _err(e) if any(f.filename == "main.py" for f in traceback.extract_tb(e.__traceback__)) and not msg else None})
                except Exception as e: tests.append({"name": name, "ok": False, "err": _err(e)})
    return json.dumps({"out": out.text(), "err": err, "tests": tests})
`;
/* Step-through tracer: a copy of tools/interview/tracer.py (tools/interview/build_examples.js checks they match). */
const PY_TRACER = `/* TRACER-START */
import ast, asyncio, contextlib, io, json, sys, types, collections, warnings
_TMAX = 500
_TR_FILES = ("main.py", "example.py")
class _TrOut(io.TextIOBase):
    def __init__(self): self.parts, self.n = [], 0
    def write(self, s):
        if self.n < 20000: self.parts.append(s[:20000 - self.n])
        self.n += len(s); return len(s)
    def text(self): return "".join(self.parts)
def _tr_skip(k, v):
    return k.startswith("_") or isinstance(v, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type, types.MethodType)) or callable(v) and not hasattr(v, "__dict__")
class _Snap:
    def __init__(self): self.ids, self.heap, self.n = {}, {}, 0
    def enc(self, v, depth=0):
        if v is None or isinstance(v, (bool, int, float, complex)): return {"p": repr(v)}
        if isinstance(v, str): return {"p": repr(v) if len(v) <= 70 else repr(v[:67]) + "…", "s": 1}
        if isinstance(v, (bytes, range)): return {"p": repr(v)[:70]}
        key = id(v)
        if key not in self.ids: self.ids[key] = len(self.ids) + 1
        oid = self.ids[key]
        if oid in self.heap or depth > 6 or len(self.heap) >= 60: return {"r": oid} if oid in self.heap else {"p": repr(v)[:60]}
        self.heap[oid] = None
        if isinstance(v, (list, tuple, collections.deque)):
            items = list(v)
            o = {"k": "list", "c": type(v).__name__, "i": [self.enc(x, depth + 1) for x in items[:40]], "m": max(0, len(items) - 40)}
        elif isinstance(v, dict):
            items = list(v.items())
            o = {"k": "dict", "c": type(v).__name__, "i": [[self.enc(a, depth + 1), self.enc(b, depth + 1)] for a, b in items[:30]], "m": max(0, len(items) - 30)}
        elif isinstance(v, (set, frozenset)):
            items = sorted(v, key=repr)
            o = {"k": "set", "c": type(v).__name__, "i": [self.enc(x, depth + 1) for x in items[:40]], "m": max(0, len(items) - 40)}
        elif hasattr(v, "__dict__") and not isinstance(v, (types.ModuleType, type)) and not callable(v):
            o = {"k": "obj", "c": type(v).__name__, "f": [[k, self.enc(x, depth + 1)] for k, x in list(vars(v).items())[:12] if not k.startswith("__")]}
        else:
            del self.heap[oid]; return {"p": repr(v)[:60]}
        self.heap[oid] = o
        return {"r": oid}
def _tr_vars(fr, top):
    loc = fr.f_locals
    return [[k, v] for k, v in loc.items() if not (top and _tr_skip(k, v)) and not (not top and (k.startswith("__") or isinstance(v, types.ModuleType)))]
async def _mr_trace(src, expr=""):
    steps, out, state = [], _TrOut(), {"cut": False, "ids": {}}
    def snap(fr, ev, arg=None):
        frames, f = [], fr
        while f is not None:
            if f.f_code.co_filename in _TR_FILES and not f.f_code.co_name.startswith("_"): frames.append(f)
            f = f.f_back
        frames.reverse()
        s = _Snap(); s.ids = state["ids"]
        fs = [[("module" if f.f_code.co_name == "<module>" else f.f_code.co_name), [[k, s.enc(v)] for k, v in _tr_vars(f, f.f_code.co_name == "<module>")]] for f in frames]
        st = {"l": fr.f_lineno, "x": 1 if fr.f_code.co_filename == "example.py" else 0, "f": fs, "h": {str(k): v for k, v in s.heap.items()}, "o": out.n, "e": ev}
        if ev == "return": st["rv"] = s.enc(arg); st["h"] = {str(k): v for k, v in s.heap.items()}
        steps.append(st)
    def tracer(frame, event, arg):
        if frame.f_code.co_filename not in _TR_FILES: return None
        if state["cut"]: return None
        if frame.f_code.co_name.startswith("_"): return tracer
        if event in ("line", "return"):
            if len(steps) >= _TMAX: state["cut"] = True; sys.settrace(None); return None
            snap(frame, event, arg)
        return tracer
    ns, err, result = {"__name__": "__main__"}, None, None
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out), warnings.catch_warnings():
        warnings.simplefilter("ignore")
        try:
            code = compile(src, "main.py", "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
            if expr:
                r = eval(code, ns)
                if asyncio.iscoroutine(r): await r
                tree = ast.parse(expr, "example.py", "exec")
                last = tree.body.pop() if tree.body and isinstance(tree.body[-1], ast.Expr) else None
                head = compile(tree, "example.py", "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT) if tree.body else None
                tail = compile(ast.fix_missing_locations(ast.Expression(last.value)), "example.py", "eval", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT) if last else None
                r = None
                sys.settrace(tracer)
                try:
                    if head is not None:
                        x = eval(head, ns)
                        if asyncio.iscoroutine(x): await x
                    if tail is not None:
                        r = eval(tail, ns)
                        if asyncio.iscoroutine(r): r = await r
                finally: sys.settrace(None)
                s = _Snap(); s.ids = state["ids"]; result = {"v": s.enc(r), "h": {str(k): v for k, v in s.heap.items()}, "repr": repr(r)[:300]}
            else:
                sys.settrace(tracer)
                try:
                    r = eval(code, ns)
                    if asyncio.iscoroutine(r): await r
                finally: sys.settrace(None)
        except (Exception, SystemExit) as e:
            sys.settrace(None)
            import traceback
            fr = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "main.py"]
            fr = [f for f in traceback.extract_tb(e.__traceback__) if f.filename in _TR_FILES]
            err = {"type": type(e).__name__, "msg": str(e), "line": fr[-1].lineno if fr else getattr(e, "lineno", None), "x": 1 if fr and fr[-1].filename == "example.py" else 0}
    return json.dumps({"steps": steps, "out": out.text(), "err": err, "cut": state["cut"], "result": result})
/* TRACER-END */`.slice(19, -16);
const PY = makeRunner(() => `
let py;
onmessage = async e => {
  const { id, type, data } = e.data;
  try {
    if (type === 'init') {
      let last;
      for (const base of data.bases) { try { importScripts(base + 'pyodide.js'); py = await loadPyodide({ indexURL: base }); break; } catch (x) { last = x; py = null; } }
      if (!py) throw new Error("Couldn't download Python. Check your internet and try again.");
      py.runPython(data.harness); py.runPython(data.tracer); postMessage({ id, r: true }); return;
    }
    if (type === 'trace') { const t = py.globals.get('_mr_trace'); const r = await t(data.src, data.expr || ''); t.destroy(); postMessage({ id, r: JSON.parse(r) }); return; }
    const f = py.globals.get('_mr'); const r = await f(type, data.src, data.prep || '', JSON.stringify(data.cases || []), JSON.stringify(data.checks || [])); f.destroy();
    postMessage({ id, r: JSON.parse(r) });
  } catch (x) { postMessage({ id, fail: String((x && x.message) || x).slice(-1500) }); }
};`, () => ({ harness: PY_HARNESS, tracer: PY_TRACER, bases: ['https://cdn.jsdelivr.net/pyodide/v0.27.7/full/', new URL((window.API || '') + '/vendor/pyodide/', /^http/.test(location.href) ? location.href : 'http://localhost').href] }));

/* SQL: SQLite, shipped with the app, so it also works offline. */
const SQLR = makeRunner(() => `
var initSqlJsPromise; var initSqlJs = ${window.initSqlJs.toString()};
let SQL, main, seeds;
const open = s => { const d = new SQL.Database(); d.run('PRAGMA foreign_keys = ON'); d.run(s); return d; };
const all = (d, sql) => d.exec(sql).map(r => ({ cols: r.columns, rows: r.values.slice(0, 300), total: r.values.length }));
const norm = v => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v;
const rowsOf = (d, sql) => { const r = d.exec(sql); return r.length ? { n: r[r.length - 1].columns.length, cols: r[r.length - 1].columns, rows: r[r.length - 1].values.map(x => JSON.stringify(x.map(norm))) } : null; };
const plan = (d, q) => d.exec('EXPLAIN QUERY PLAN ' + q)[0].values.map(r => r[3]);
function diff(mine, good) { const left = good.rows.slice(), extra = []; for (const r of mine.rows) { const i = left.indexOf(r); if (i < 0) extra.push(r); else left.splice(i, 1); } return { missing: left, extra }; }
function check(p, src) {
  const T = [], add = (name, ok, msg) => { T.push({ name, ok, msg: msg || '' }); return ok; };
  if (p.kind === 'query') {
    const d = open(seeds[0]); const shown = all(d, src).pop(); const mine = rowsOf(d, src), good = rowsOf(open(seeds[0]), p.sol);
    if (!mine && good.rows.length) { add('Returns rows', false, 'Your query returned no rows. Expected ' + good.rows.length + '.'); return { T, shown }; }
    if (mine && !add('Right columns', mine.n === good.n, 'Expected ' + good.n + ' column' + (good.n > 1 ? 's' : '') + ' (' + good.cols.join(', ') + '), got ' + mine.n + '.')) return { T, shown };
    const m = mine || { rows: [] }, x = diff(m, good);
    let ok = add('Right rows', !x.missing.length && !x.extra.length, (x.missing.length ? x.missing.length + ' missing, such as ' + x.missing[0] + '. ' : '') + (x.extra.length ? x.extra.length + ' that should not be there, such as ' + x.extra[0] + '.' : ''));
    if (ok && p.ordered) ok = add('Right order', JSON.stringify(m.rows) === JSON.stringify(good.rows), 'The rows are right, but the order is different.');
    if (ok) for (const extra of (p.extraSetup || [''])) {
      const a = open(seeds[1]), b = open(seeds[1]); if (extra) { a.run(extra); b.run(extra); }
      const u = rowsOf(a, src) || { rows: [] }, g = rowsOf(b, p.sol) || { rows: [] }, y = diff(u, g);
      if (!add(extra ? 'Works in the edge case' : 'Works on a second set of data', p.ordered ? JSON.stringify(u.rows) === JSON.stringify(g.rows) : !y.missing.length && !y.extra.length, extra ? 'It fails when there is no second value. Expected ' + g.rows.join(' ') + ', got ' + (u.rows.join(' ') || 'no rows') + '.' : 'It fits this data but not other data. Check ties, NULLs and fixed values.')) break;
    }
    return { T, shown };
  }
  if (p.kind === 'plan') {
    const d = open(seeds[0]), before = plan(d, p.target); d.run(src); const after = plan(d, p.target), t = after.join(' | ');
    add('Finds rows with an index', /SEARCH documents USING (COVERING )?INDEX/.test(t), 'The plan is still: ' + t);
    add('Does not need to sort', !/TEMP B-TREE/.test(t), 'It still sorts the rows afterwards. Which column should come second?');
    add('Adds only one index', d.exec("SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND sql IS NOT NULL")[0].values[0][0] === 1, 'Use a single index.');
    return { T, plan: { before, after } };
  }
  const d = open(seeds[0]); d.run(src);
  for (const [name, q, want] of p.checks) { let got; try { const r = d.exec(q); got = JSON.stringify(r.length ? r[r.length - 1].values : []); } catch (e) { got = 'error'; if (want !== 'error') got = e.message; } add(name, got === want, want === 'error' ? 'The database accepted a duplicate row.' : 'Got ' + got); }
  return { T };
}
onmessage = async e => {
  const { id, type, data } = e.data;
  try {
    let r = true;
    if (type === 'init') { SQL = await initSqlJs(); seeds = data; main = open(seeds[0]); }
    else if (type === 'reset') main = open(seeds[0]);
    else if (type === 'run') { r = { res: all(main, data) }; r.changed = main.getRowsModified(); }
    else if (type === 'plan') r = plan(main, data);
    else if (type === 'fresh') r = { res: all(open(seeds[0]), data) };
    else if (type === 'expect') r = data.kind === 'query' ? (all(open(seeds[0]), data.sol).pop() || null) : null;
    else if (type === 'check') r = check(data.p, data.src);
    postMessage({ id, r });
  } catch (x) { postMessage({ id, fail: String((x && x.message) || x) }); }
};`, () => window.DB_SEEDS);

/* One result shape for both: { pass, tests: [{name, ok, msg, got, want}], out, err, … } */
async function runTests(p, src) {
  try {
    if (p.lang === 'sql') {
      if (!src.replace(/--.*$/gm, '').trim()) return { pass: false, tests: [], err: { type: 'Nothing to run', msg: 'Write a query first.' } };
      const r = await SQLR.call('check', { p, src }); return { pass: r.T.length > 0 && r.T.every(t => t.ok), tests: r.T, table: r.shown, plan: r.plan };
    }
    const r = await PY.call('test', { src, prep: p.prep, cases: p.cases, checks: p.checks });
    return { pass: !r.err && r.tests.length > 0 && r.tests.every(t => t.ok), tests: r.tests, out: r.out, err: r.err };
  } catch (e) { return { pass: false, tests: [], err: { type: e.stopped ? 'Stopped' : p.lang === 'sql' ? 'SQL error' : 'Could not run', msg: e.message } }; }
}
