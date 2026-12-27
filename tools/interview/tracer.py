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
