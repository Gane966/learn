'use strict';
/* Pictures for each lesson, keyed "day-lesson" (lesson counted from 0).
   d:   an animated diagram (played by web/interview/flow.js): nodes (boxes), edges (arrows) and steps.
        A step has cap (caption, light markup), on (boxes to light up), go (arrows a dot travels along),
        set (new text for a box at that step). Kinds: svc, db, q (queue), user, bad, ok, note.
   run: a small Python program to watch in the step-through player ("Try it").
   lesson: true means the lesson's own code sample runs as it is, so "Try it" uses that.
   sql: a query to run on the sample database ("Try it" for SQL lessons).
   tools/interview/build_examples.js checks that every run and lesson program finishes without an error. */
const row = (y, items, o = {}) => { const W = o.W || 640, w = o.w || 120, n = items.length, gap = (W - n * w) / (n + 1); return items.map((it, i) => ({ x: Math.round(gap + i * (w + gap)), y, w, h: o.h || 56, ...it })); };

module.exports = {
  /* ---------------- Day 1 ---------------- */
  '1-0': {
    d: { title: 'How a dict or set finds a key', h: 290, nodes: [
      { id: 'k', x: 20, y: 30, w: 120, label: 'key 42', kind: 'user' }, { id: 'h', x: 190, y: 30, w: 120, label: 'hash(42)', sub: '→ slot 2', kind: 'svc' },
      ...row(170, [{ id: 'b0', label: 'slot 0', kind: 'db' }, { id: 'b1', label: 'slot 1', kind: 'db' }, { id: 'b2', label: 'slot 2', sub: '42 → "Asha"', kind: 'db' }, { id: 'b3', label: 'slot 3', kind: 'db' }], { w: 120, h: 62 }),
      { id: 'n', x: 400, y: 30, w: 220, label: 'list: check items', sub: 'one by one, O(n)', kind: 'note' }],
      edges: [['k', 'h'], ['h', 'b2']],
      steps: [
        { cap: 'The key is hashed to a number, and the number picks a slot.', on: ['k', 'h'], go: [['k', 'h']] },
        { cap: 'Lookup goes straight to that slot: **O(1) on average**, however many keys there are.', on: ['h', 'b2'], go: [['h', 'b2']] },
        { cap: 'A list has no hash, so `x in list` checks items one by one: **O(n)**.', on: ['n'] },
        { cap: 'If many keys land in the same slot (collisions), lookup slows towards **O(n)**. Keys must be hashable: no lists as dict keys.', on: ['b2'], set: { b2: 'slot 2\n42, 7, 19…' } }] },
    run: 'stream = [3, 1, 3, 2, 1]\nseen = set()\nunique = []\nfor user_id in stream:\n    if user_id in seen:\n        continue\n    seen.add(user_id)\n    unique.append(user_id)\nprint(unique)' },
  '1-1': {
    d: { title: 'Names point at objects', h: 250, nodes: [
      { id: 'a', x: 30, y: 30, w: 90, label: 'a', kind: 'user' }, { id: 'b', x: 30, y: 110, w: 90, label: 'b', kind: 'user' }, { id: 'c', x: 30, y: 190, w: 90, label: 'c', kind: 'user' },
      { id: 'o1', x: 300, y: 60, w: 170, label: '[1, 2]', sub: 'object #1', kind: 'db' }, { id: 'o2', x: 300, y: 180, w: 170, label: '[1, 2]', sub: 'object #2', kind: 'db' }],
      edges: [['a', 'o1'], ['b', 'o1'], ['c', 'o2']],
      steps: [
        { cap: '`a = [1, 2]` makes one list object and attaches the name `a` to it.', on: ['a', 'o1'], go: [['a', 'o1']], hide: ['b', 'c', 'o2'] },
        { cap: '`b = a` attaches a second name to the **same** object. Nothing is copied.', on: ['b', 'o1'], go: [['b', 'o1']], hide: ['c', 'o2'] },
        { cap: '`c = [1, 2]` builds a new object with an equal value. `a == c` is True, `a is c` is False.', on: ['c', 'o2'], go: [['c', 'o2']] },
        { cap: '`b.append(3)` changes object #1, so `a` sees `[1, 2, 3]` too.', on: ['a', 'b', 'o1'], set: { o1: '[1, 2, 3]' } }] },
    lesson: true },
  '1-2': {
    d: { title: 'Shallow copy versus deep copy', h: 300, nodes: [
      { id: 'base', x: 20, y: 20, w: 110, label: 'base', kind: 'user' }, { id: 'sh', x: 20, y: 120, w: 110, label: 'shallow', kind: 'user' }, { id: 'dp', x: 20, y: 220, w: 110, label: 'safe', kind: 'user' },
      { id: 'd1', x: 200, y: 20, w: 150, label: 'dict #1', sub: 'model, limits', kind: 'db' }, { id: 'd3', x: 200, y: 120, w: 150, label: 'dict #3', sub: 'new outer dict', kind: 'db' }, { id: 'd4', x: 200, y: 220, w: 150, label: 'dict #4', sub: 'new outer dict', kind: 'db' },
      { id: 'l2', x: 450, y: 70, w: 160, label: 'limits #2', sub: '{"rpm": 60}', kind: 'q' }, { id: 'l5', x: 450, y: 220, w: 160, label: 'limits #5', sub: '{"rpm": 60}', kind: 'q' }],
      edges: [['base', 'd1'], ['sh', 'd3'], ['dp', 'd4'], ['d1', 'l2'], ['d3', 'l2'], ['d4', 'l5']],
      steps: [
        { cap: '`base` holds a nested dict: the outer dict #1 points at the limits dict #2.', on: ['base', 'd1', 'l2'], go: [['d1', 'l2']], hide: ['sh', 'd3', 'dp', 'd4', 'l5'] },
        { cap: '`base.copy()` makes a **new outer dict** that still points at the **same** inner dict #2.', on: ['sh', 'd3', 'l2'], go: [['d3', 'l2']], hide: ['dp', 'd4', 'l5'] },
        { cap: 'So `shallow["limits"]["rpm"] = 5` changes #2, and `base` sees it too.', on: ['l2', 'base', 'sh'], set: { l2: 'limits #2\n{"rpm": 5}' }, hide: ['dp', 'd4', 'l5'] },
        { cap: '`copy.deepcopy(base)` copies the inner dict as well (#5). Changing it leaves `base` alone.', on: ['dp', 'd4', 'l5'], go: [['d4', 'l5']], set: { l2: 'limits #2\n{"rpm": 5}', l5: 'limits #5\n{"rpm": 99}' } }] },
    lesson: true },
  '1-3': {
    d: { title: 'A list default is made once', h: 250, nodes: [
      { id: 'def', x: 20, y: 20, w: 200, label: 'def add(item, bag=[])', kind: 'svc' }, { id: 'bag', x: 400, y: 20, w: 200, label: 'default list #1', sub: '[]', kind: 'db' },
      { id: 'c1', x: 20, y: 160, w: 170, label: 'add("pen")', kind: 'user' }, { id: 'c2', x: 230, y: 160, w: 170, label: 'add("ink")', kind: 'user' }, { id: 'fix', x: 430, y: 160, w: 190, label: 'bag=None', sub: 'new list per call', kind: 'ok' }],
      edges: [['def', 'bag', 'made once'], ['c1', 'bag'], ['c2', 'bag']],
      steps: [
        { cap: 'The default value is built **once**, when `def` runs, not on every call.', on: ['def', 'bag'], go: [['def', 'bag']] },
        { cap: 'The first call without a bag appends to that one list.', on: ['c1', 'bag'], go: [['c1', 'bag']], set: { bag: 'default list #1\n["pen"]' } },
        { cap: 'The second call gets the **same** list, so the pen leaks into it.', on: ['c2', 'bag'], go: [['c2', 'bag']], set: { bag: 'default list #1\n["pen", "ink"]' } },
        { cap: 'Fix: default to `None` and make a new list inside the function.', on: ['fix'] }] },
    run: 'def add(item, bag=[]):\n    bag.append(item)\n    return bag\n\nfirst = add("pen")\nsecond = add("ink")\nprint(first, second, first is second)\n\ndef add_safe(item, bag=None):\n    bag = [] if bag is None else bag\n    bag.append(item)\n    return bag\n\nprint(add_safe("pen"), add_safe("ink"))' },
  '1-4': {
    d: { title: 'How the work grows with n', h: 250, nodes: row(40, [{ id: 'o1', label: 'O(1)', sub: '1', kind: 'ok' }, { id: 'lg', label: 'O(log n)', sub: '3', kind: 'ok' }, { id: 'on', label: 'O(n)', sub: '10', kind: 'q' }, { id: 'nl', label: 'O(n log n)', sub: '33', kind: 'q' }, { id: 'n2', label: 'O(n²)', sub: '100', kind: 'bad' }], { w: 112, h: 66 }).concat([{ id: 'n', x: 220, y: 160, w: 200, label: 'n = 10', kind: 'user' }]),
      steps: [
        { cap: 'With 10 items every approach feels instant.', on: ['n'] },
        { cap: 'At 1,000 items, O(n²) needs a million steps while O(n log n) needs about 10,000.', on: ['n', 'n2'], set: { n: 'n = 1,000', lg: 'O(log n)\n10', on: 'O(n)\n1,000', nl: 'O(n log n)\n10,000', n2: 'O(n²)\n1,000,000' } },
        { cap: 'At a million items, O(n²) is a trillion steps: it never finishes. This is why interviewers ask.', on: ['n', 'n2', 'on'], set: { n: 'n = 1,000,000', lg: 'O(log n)\n20', on: 'O(n)\n1,000,000', nl: 'O(n log n)\n20,000,000', n2: 'O(n²)\n10¹²' } },
        { cap: 'Say both **time and space**, name what n is, and give the average and worst case.', on: ['o1', 'lg', 'on', 'nl', 'n2'] }] },
    run: 'def pair_checks(nums):\n    steps = 0\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            steps += 1\n    return steps\n\ndef one_pass(nums):\n    steps = 0\n    seen = set()\n    for x in nums:\n        steps += 1\n        seen.add(x)\n    return steps\n\nnums = list(range(6))\nprint("nested loops:", pair_checks(nums), "one pass:", one_pass(nums))' },
  /* ---------------- Day 2 ---------------- */
  '2-0': {
    d: { title: 'One interface, many implementations', h: 270, nodes: [
      { id: 'svc', x: 30, y: 100, w: 150, label: 'UploadService', sub: 'calls save()', kind: 'svc' }, { id: 'if', x: 250, y: 100, w: 140, label: 'Storage', sub: 'interface', kind: 'note' },
      { id: 's3', x: 470, y: 30, w: 150, label: 'S3Storage', kind: 'db' }, { id: 'loc', x: 470, y: 170, w: 150, label: 'LocalStorage', sub: 'for tests', kind: 'db' }],
      edges: [['svc', 'if'], ['if', 's3'], ['if', 'loc']],
      steps: [
        { cap: '**Abstraction**: the service only knows the `Storage` interface: a `save()` method.', on: ['svc', 'if'], go: [['svc', 'if']] },
        { cap: '**Polymorphism**: in production the same call goes to S3.', on: ['if', 's3'], go: [['if', 's3']] },
        { cap: 'In tests it goes to local storage. The service code does not change.', on: ['if', 'loc'], go: [['if', 'loc']] },
        { cap: '**Encapsulation**: each class hides its details (buckets, paths). **Inheritance** is optional; prefer composition.', on: ['s3', 'loc'] }] },
    lesson: true },
  '2-1': {
    d: { title: 'Depend on what a thing does, not what it is', h: 260, nodes: [
      { id: 'job', x: 30, y: 100, w: 150, label: 'JobService', kind: 'svc' }, { id: 'n', x: 250, y: 100, w: 140, label: 'Notifier', sub: 'interface', kind: 'note' },
      { id: 'em', x: 470, y: 30, w: 140, label: 'EmailNotifier', kind: 'ok' }, { id: 'sl', x: 470, y: 170, w: 140, label: 'SlackNotifier', kind: 'ok' }],
      edges: [['job', 'n'], ['em', 'n'], ['sl', 'n']],
      steps: [
        { cap: '**Single responsibility**: JobService runs jobs; sending messages is someone else\'s job.', on: ['job'] },
        { cap: '**Dependency inversion**: it depends on a small `Notifier` interface, passed in.', on: ['job', 'n'], go: [['job', 'n']] },
        { cap: '**Open/closed**: adding Slack means a new class, not editing JobService.', on: ['sl', 'n'], go: [['sl', 'n']] },
        { cap: '**Liskov** and **interface segregation**: any Notifier works anywhere, and interfaces stay small.', on: ['em', 'sl', 'n'] }] },
    lesson: true },
  '2-2': {
    d: { title: 'What a decorator does to a call', h: 230, nodes: row(80, [{ id: 'c', label: 'caller', kind: 'user' }, { id: 'w', label: 'wrapper', sub: 'before / after', kind: 'svc' }, { id: 'f', label: 'add()', sub: 'original', kind: 'ok' }], { w: 150 }),
      edges: [['c', 'w', '', 30], ['w', 'f', '', 30], ['f', 'w', '', 30], ['w', 'c', '', 30]],
      steps: [
        { cap: '`@logged` replaces `add` with `wrapper`. The caller doesn\'t notice.', on: ['c', 'w'], go: [['c', 'w']] },
        { cap: 'The wrapper runs its "before" code (logging, timing, auth), then calls the original.', on: ['w', 'f'], go: [['w', 'f']] },
        { cap: 'The result comes back through the wrapper, which can log it, retry or change it.', on: ['f', 'w'], go: [['f', 'w'], ['w', 'c']] },
        { cap: '`functools.wraps` copies the name and docstring, so logs and tracing still say `add`.', on: ['w'] }] },
    run: 'import functools\n\ndef logged(fn):\n    @functools.wraps(fn)\n    def wrapper(*args):\n        print("calling", fn.__name__, args)\n        result = fn(*args)\n        print("returned", result)\n        return result\n    return wrapper\n\n@logged\ndef add(a, b):\n    return a + b\n\nadd(2, 3)\nprint(add.__name__)' },
  '2-3': {
    d: { title: 'A generator hands out one batch at a time', h: 230, nodes: row(80, [{ id: 'g', label: 'read_batches()', sub: 'paused at yield', kind: 'svc' }, { id: 'b', label: 'batch', sub: '[0, 1]', kind: 'q' }, { id: 'loop', label: 'for loop', sub: 'asks for next', kind: 'user' }], { w: 160 }),
      edges: [['loop', 'g', 'next()', -30], ['g', 'b'], ['b', 'loop']],
      steps: [
        { cap: 'The for loop asks the generator for the next value.', on: ['loop', 'g'], go: [['loop', 'g']] },
        { cap: 'The generator runs until `yield`, hands out a batch, and **pauses** right there.', on: ['g', 'b'], go: [['g', 'b'], ['b', 'loop']] },
        { cap: 'Only one batch is in memory at a time, so it works on huge or endless streams.', on: ['b'], set: { b: 'batch\n[2, 3]' } },
        { cap: 'A context manager (`with`) is the same idea for setup and clean-up: the code after `yield` always runs.', on: ['g'] }] },
    run: 'def read_batches(rows, size):\n    batch = []\n    for row in rows:\n        batch.append(row)\n        if len(batch) == size:\n            yield batch\n            batch = []\n    if batch:\n        yield batch\n\nfor b in read_batches(range(5), 2):\n    print(b)' },
  '2-4': {
    d: { title: 'Reversing a linked list with three pointers', h: 230, nodes: [...row(110, [{ id: 'n1', label: '1', kind: 'db' }, { id: 'n2', label: '2', kind: 'db' }, { id: 'n3', label: '3', kind: 'db' }, { id: 'nn', label: 'None', kind: 'note' }], { w: 100 }), { id: 'p', x: 30, y: 20, w: 90, h: 44, label: 'prev', kind: 'user' }, { id: 'cu', x: 200, y: 20, w: 90, h: 44, label: 'cur', kind: 'user' }, { id: 'nx', x: 370, y: 20, w: 90, h: 44, label: 'nxt', kind: 'user' }],
      edges: [['n1', 'n2'], ['n2', 'n3'], ['n3', 'nn']],
      steps: [
        { cap: 'Start with `prev = None` and `cur = head` (node 1).', on: ['p', 'cu', 'n1'] },
        { cap: 'Save `nxt = cur.next` **first**, or the rest of the list is lost.', on: ['nx', 'n2'], go: [['n1', 'n2']] },
        { cap: 'Point `cur.next` back at `prev`, then move both pointers one step right.', on: ['n1', 'p'], set: { n1: '1 → None' } },
        { cap: 'Repeat until `cur` is None. `prev` is the new head: 3 → 2 → 1. O(n) time, O(1) space.', on: ['n3', 'p'], set: { n1: '1 → None', n2: '2 → 1', n3: '3 → 2' } }] },
    run: 'class Node:\n    def __init__(self, val, next=None):\n        self.val = val\n        self.next = next\n\nhead = Node(1, Node(2, Node(3)))\nprev, cur = None, head\nwhile cur:\n    nxt = cur.next\n    cur.next = prev\n    prev, cur = cur, nxt\nhead = prev' },
  /* ---------------- Day 3 ---------------- */
  '3-0': {
    d: { title: 'Concurrency versus parallelism', h: 280, nodes: [
      { id: 'c1', x: 20, y: 40, w: 120, label: 'one core', kind: 'svc' }, ...row(40, [{ id: 'a1', label: 'A', kind: 'q' }, { id: 'b1', label: 'B', kind: 'ok' }, { id: 'a2', label: 'A', kind: 'q' }, { id: 'b2', label: 'B', kind: 'ok' }], { W: 560, w: 80 }).map(n => ({ ...n, x: n.x + 70 })),
      { id: 'c2', x: 20, y: 170, w: 120, label: 'two cores', kind: 'svc' }, { id: 'pa', x: 220, y: 150, w: 380, h: 42, label: 'A A A A', kind: 'q' }, { id: 'pb', x: 220, y: 205, w: 380, h: 42, label: 'B B B B', kind: 'ok' }],
      steps: [
        { cap: '**Concurrency**: one core takes turns. While A waits for the network, B runs. Great for I/O.', on: ['c1', 'a1', 'b1', 'a2', 'b2'] },
        { cap: '**Parallelism**: two cores really run A and B at the same moment. Needed for CPU-heavy work.', on: ['c2', 'pa', 'pb'] },
        { cap: 'asyncio and threads give concurrency. In CPython the GIL lets only one thread run Python code at a time.', on: ['c1'] },
        { cap: 'For CPU-bound work use processes (`multiprocessing`, `ProcessPoolExecutor`) or native code.', on: ['c2'] }] },
    run: 'import asyncio\nlog = []\n\nasync def task(name, rounds):\n    for n in range(rounds):\n        log.append(f"{name} step {n}")\n        await asyncio.sleep(0)\n    log.append(f"{name} done")\n\nawait asyncio.gather(task("A", 2), task("B", 2))\nprint(log)' },
  '3-1': {
    d: { title: 'The event loop', h: 290, nodes: [
      { id: 'rq', x: 30, y: 40, w: 160, label: 'ready queue', sub: 'A, B', kind: 'q' }, { id: 'loop', x: 250, y: 40, w: 140, label: 'event loop', sub: 'runs one task', kind: 'svc' },
      { id: 'io', x: 460, y: 40, w: 150, label: 'waiting on I/O', sub: '', kind: 'note' }, { id: 'os', x: 460, y: 190, w: 150, label: 'network / disk', kind: 'db' }],
      edges: [['rq', 'loop'], ['loop', 'io', 'await'], ['io', 'os'], ['os', 'rq', 'done', 40]],
      steps: [
        { cap: 'The loop takes the next ready task and runs it until it hits `await`.', on: ['rq', 'loop'], go: [['rq', 'loop']] },
        { cap: 'At `await`, the task is parked and the loop is free to run the next one.', on: ['loop', 'io'], go: [['loop', 'io']], set: { io: 'waiting on I/O\nA', rq: 'ready queue\nB' } },
        { cap: 'When the reply arrives, the task goes back on the ready queue.', on: ['os', 'rq'], go: [['io', 'os'], ['os', 'rq']], set: { rq: 'ready queue\nB, A' } },
        { cap: 'One blocking call (`time.sleep`, a sync HTTP client, heavy CPU) freezes **every** task.', on: ['loop'], set: { loop: 'event loop\nblocked!' } }] },
    lesson: true },
  '3-2': {
    d: { title: 'A semaphore keeps at most two calls running', h: 260, nodes: [
      { id: 'w', x: 20, y: 90, w: 150, label: 'waiting', sub: 'calls 2, 3, 4', kind: 'q' }, { id: 's', x: 250, y: 90, w: 140, label: 'Semaphore(2)', sub: '2 slots', kind: 'svc' },
      { id: 'r', x: 470, y: 30, w: 150, label: 'running', sub: 'calls 0, 1', kind: 'ok' }, { id: 'api', x: 470, y: 170, w: 150, label: 'model API', kind: 'db' }],
      edges: [['w', 's'], ['s', 'r'], ['r', 'api']],
      steps: [
        { cap: 'Five calls start, but only two may hold the semaphore.', on: ['w', 's'], go: [['w', 's']] },
        { cap: 'Calls 0 and 1 run; the rest wait their turn instead of flooding the API.', on: ['s', 'r'], go: [['s', 'r'], ['r', 'api']] },
        { cap: 'When one finishes it releases its slot and the next waiting call starts.', on: ['r', 'w'], set: { r: 'running\ncalls 1, 2', w: 'waiting\ncalls 3, 4' }, go: [['w', 's'], ['s', 'r']] },
        { cap: 'Add a timeout per call and collect errors, so one slow call doesn\'t stall the batch.', on: ['api'] }] },
    run: 'import asyncio\nlimit = asyncio.Semaphore(2)\nrunning = []\npeak = 0\n\nasync def call(n):\n    global peak\n    async with limit:\n        running.append(n)\n        peak = max(peak, len(running))\n        await asyncio.sleep(0.01)\n        running.remove(n)\n    return n * 10\n\nresults = await asyncio.gather(*(call(n) for n in range(5)))\nprint(results, "peak:", peak)' },
  '3-3': {
    d: { title: 'Check, then act: a race', h: 250, nodes: [
      { id: 'a', x: 30, y: 30, w: 150, label: 'Asha', sub: 'stock > 0? yes', kind: 'user' }, { id: 'b', x: 30, y: 160, w: 150, label: 'Ravi', sub: 'stock > 0? yes', kind: 'user' },
      { id: 's', x: 280, y: 95, w: 130, label: 'stock = 1', kind: 'db' }, { id: 'fix', x: 470, y: 95, w: 150, label: 'one atomic step', sub: 'lock or SQL', kind: 'ok' }],
      edges: [['a', 's'], ['b', 's']],
      steps: [
        { cap: 'Asha checks: stock is 1, so she may buy. Then she awaits (a network call).', on: ['a', 's'], go: [['a', 's']] },
        { cap: 'While she waits, Ravi checks too. Stock is still 1.', on: ['b', 's'], go: [['b', 's']] },
        { cap: 'Both subtract. Stock is now -1: one item sold twice.', on: ['s', 'a', 'b'], set: { s: 'stock = -1' } },
        { cap: 'Fix: make check-and-update one step: `asyncio.Lock`, or `UPDATE … SET stock = stock - 1 WHERE stock > 0`.', on: ['fix'] }] },
    run: 'import asyncio\nstock = 1\n\nasync def buy(who):\n    global stock\n    if stock > 0:               # check\n        await asyncio.sleep(0)  # someone else runs here\n        stock -= 1              # act\n        print(who, "bought it")\n\nawait asyncio.gather(buy("Asha"), buy("Ravi"))\nprint("stock:", stock)' },
  '3-4': {
    d: { title: 'A bounded queue pushes back', h: 240, nodes: row(80, [{ id: 'p', label: 'producer', sub: 'camera', kind: 'user' }, { id: 'q', label: 'queue (max 2)', sub: '□ □', kind: 'q' }, { id: 'c', label: 'consumer', sub: 'model', kind: 'svc' }], { w: 160 }),
      edges: [['p', 'q'], ['q', 'c']],
      steps: [
        { cap: 'The producer puts work on the queue; the consumer takes it off.', on: ['p', 'q'], go: [['p', 'q']], set: { q: 'queue (max 2)\n■ □' } },
        { cap: 'The producer is faster, so the queue fills up.', on: ['q'], go: [['p', 'q']], set: { q: 'queue (max 2)\n■ ■' } },
        { cap: 'With `maxsize`, `put` **waits** when full: back-pressure instead of running out of memory.', on: ['p', 'q'], set: { q: 'queue (max 2)\n■ ■  full', p: 'producer\nwaiting' } },
        { cap: 'The consumer frees a slot, and the producer continues. On shutdown, send a sentinel and drain.', on: ['q', 'c'], go: [['q', 'c']], set: { q: 'queue (max 2)\n■ □' } }] },
    run: 'import asyncio\nq = asyncio.Queue(maxsize=2)\nlog = []\n\nasync def producer():\n    for n in range(4):\n        await q.put(n)\n        log.append(f"put {n}, size {q.qsize()}")\n    await q.put(None)\n\nasync def consumer():\n    while (n := await q.get()) is not None:\n        log.append(f"got {n}")\n        await asyncio.sleep(0)\n\nawait asyncio.gather(producer(), consumer())\nprint("\\n".join(log))' },
  /* ---------------- Day 4 ---------------- */
  '4-0': {
    d: { title: 'Methods and status codes', h: 240, nodes: [{ id: 'c', x: 20, y: 80, w: 150, label: 'client', sub: 'GET /jobs/7', kind: 'user' }, { id: 'api', x: 250, y: 80, w: 140, label: 'API', kind: 'svc' }, { id: 'r', x: 470, y: 80, w: 150, label: '200 OK', sub: 'the job', kind: 'ok' }],
      edges: [['c', 'api'], ['api', 'r']],
      steps: [
        { cap: '`GET` reads and is safe to repeat. Found: **200**.', on: ['c', 'api', 'r'], go: [['c', 'api'], ['api', 'r']] },
        { cap: '`POST /jobs` that starts work in the background: **202 Accepted** with the job id. Created right away: **201**.', on: ['c', 'r'], set: { c: 'client\nPOST /jobs', r: '202 Accepted\njob_7' }, go: [['c', 'api'], ['api', 'r']] },
        { cap: 'Bad body: **422** (or 400). Not signed in: **401**. Signed in but not allowed: **403**. Missing: **404**.', on: ['r'], set: { c: 'client\nPOST /jobs {}', r: '422' }, go: [['c', 'api'], ['api', 'r', 'x']] },
        { cap: 'Same key, different body: **409**. Too many requests: **429** with Retry-After. Our fault: **500**; down: **503**.', on: ['r'], set: { r: '429\nRetry-After: 30' } }] } },
  '4-1': {
    d: { title: 'Validation and dependencies before the handler runs', h: 250, nodes: [
      { id: 'req', x: 20, y: 90, w: 120, label: 'request', sub: 'JSON body', kind: 'user' }, { id: 'val', x: 180, y: 90, w: 130, label: 'Pydantic model', sub: 'types, limits', kind: 'svc' },
      { id: 'dep', x: 350, y: 20, w: 120, label: 'Depends()', sub: 'user, db', kind: 'note' }, { id: 'h', x: 350, y: 160, w: 120, label: 'handler', kind: 'ok' }, { id: 'e', x: 510, y: 90, w: 110, label: '422', sub: 'all errors', kind: 'bad' }],
      edges: [['req', 'val'], ['val', 'h'], ['dep', 'h'], ['val', 'e']],
      steps: [
        { cap: 'The body is parsed into a Pydantic model: types are converted and checked.', on: ['req', 'val'], go: [['req', 'val']] },
        { cap: 'Anything wrong returns **422** listing every bad field. The handler never runs.', on: ['val', 'e'], go: [['val', 'e', 'x']] },
        { cap: '`Depends()` supplies the current user and a DB session, so handlers stay small and testable.', on: ['dep', 'h'], go: [['dep', 'h']] },
        { cap: 'Valid data reaches the handler already typed. In tests, override the dependencies.', on: ['h'], go: [['val', 'h']] }] } },
  '4-2': {
    d: { title: 'Every error, one shape', h: 250, nodes: [
      ...row(20, [{ id: 'v', label: 'validation', kind: 'bad' }, { id: 'nf', label: 'not found', kind: 'bad' }, { id: 'x', label: 'crash', kind: 'bad' }], { w: 140, h: 48 }),
      { id: 'h', x: 245, y: 110, w: 150, label: 'error handler', kind: 'svc' }, { id: 'o', x: 160, y: 190, w: 320, h: 52, label: '{"error": {"code", "message", "request_id"}}', kind: 'note' }],
      edges: [['v', 'h'], ['nf', 'h'], ['x', 'h'], ['h', 'o']],
      steps: [
        { cap: 'Errors come from many places: validation, missing records, bugs.', on: ['v', 'nf', 'x'] },
        { cap: 'One exception handler turns each into the same JSON shape and the right status code.', on: ['h'], go: [['v', 'h'], ['nf', 'h'], ['x', 'h']] },
        { cap: 'Clients branch on a stable `code`, not the message text. `request_id` links to the logs.', on: ['o'], go: [['h', 'o']] },
        { cap: 'For a 500, log the stack trace, but never send it to the client.', on: ['x', 'o'] }] },
    lesson: true },
  '4-3': {
    d: { title: 'Offset pages versus a cursor', h: 260, nodes: [
      { id: 'off', x: 20, y: 30, w: 270, label: 'OFFSET 1000 LIMIT 20', sub: 'reads 1,020 rows, drops 1,000', kind: 'bad' },
      { id: 'cur', x: 340, y: 30, w: 280, label: 'WHERE id > 1020 LIMIT 20', sub: 'jumps there with the index', kind: 'ok' },
      { id: 'ins', x: 20, y: 160, w: 270, label: 'a new row is inserted', sub: 'offset pages shift: repeats', kind: 'q' }, { id: 'nx', x: 340, y: 160, w: 280, label: 'next_cursor = last id', sub: 'stable while data changes', kind: 'ok' }],
      steps: [
        { cap: 'Offset paging reads and throws away every earlier row, so deep pages get slower.', on: ['off'] },
        { cap: 'If rows are added while you page, items shift: you see repeats or miss some.', on: ['off', 'ins'] },
        { cap: 'A cursor remembers the last id seen; the index jumps straight there.', on: ['cur'] },
        { cap: 'Return `next_cursor` (opaque to the client). Version the API in the path or a header; never break old clients.', on: ['cur', 'nx'] }] },
    run: 'rows = [{"id": i} for i in range(1, 8)]\n\ndef page(after_id, limit):\n    items = [r for r in rows if r["id"] > after_id][:limit]\n    next_cursor = items[-1]["id"] if len(items) == limit else None\n    return items, next_cursor\n\ncursor = 0\npages = []\nwhile cursor is not None:\n    items, cursor = page(cursor, 3)\n    pages.append([r["id"] for r in items])\nprint(pages)' },
  '4-4': {
    d: { title: 'Layers every request passes', h: 200, nodes: row(70, [{ id: 'tls', label: 'HTTPS', kind: 'note' }, { id: 'auth', label: 'who?', sub: '401', kind: 'svc' }, { id: 'rl', label: 'rate limit', sub: '429', kind: 'svc' }, { id: 'val', label: 'validate', sub: '422', kind: 'svc' }, { id: 'az', label: 'allowed?', sub: '403 / 404', kind: 'svc' }], { w: 104, h: 62 }),
      edges: [['tls', 'auth'], ['auth', 'rl'], ['rl', 'val'], ['val', 'az']],
      steps: [
        { cap: 'Everything over HTTPS; secrets only in headers, never in URLs (they end up in logs).', on: ['tls'], go: [['tls', 'auth']] },
        { cap: 'Authenticate first (who are you?), then rate-limit per user or key.', on: ['auth', 'rl'], go: [['auth', 'rl']] },
        { cap: 'Validate every input with limits: sizes, lengths, allowed values.', on: ['val'], go: [['rl', 'val']] },
        { cap: 'Authorise per object (this tenant, this document). Missing CORS, CSRF or security headers are common follow-ups.', on: ['az'], go: [['val', 'az']] }] },
    lesson: true },
  /* ---------------- Day 5 ---------------- */
  '5-0': {
    d: { title: 'INNER JOIN versus LEFT JOIN', h: 250, nodes: [
      { id: 'c', x: 20, y: 30, w: 160, label: 'customers', sub: 'Asha, Ravi, Meera', kind: 'db' }, { id: 'o', x: 20, y: 160, w: 160, label: 'orders', sub: 'Asha ×2, Ravi ×1', kind: 'db' },
      { id: 'in', x: 300, y: 30, w: 320, label: 'INNER: Asha, Asha, Ravi', sub: 'only customers with orders', kind: 'ok' }, { id: 'lf', x: 300, y: 160, w: 320, label: 'LEFT: … and Meera with NULL', sub: 'every customer', kind: 'q' }],
      edges: [['c', 'in'], ['o', 'in'], ['c', 'lf'], ['o', 'lf']],
      steps: [
        { cap: 'INNER JOIN keeps only rows that match on both sides.', on: ['c', 'o', 'in'], go: [['c', 'in'], ['o', 'in']] },
        { cap: 'LEFT JOIN keeps every customer; Meera has no orders, so her order columns are NULL.', on: ['c', 'lf'], go: [['c', 'lf'], ['o', 'lf']] },
        { cap: 'Then GROUP BY customer and use COUNT(o.id), not COUNT(*), or Meera counts as 1.', on: ['lf'] },
        { cap: 'Window functions (`RANK() OVER (...)`) rank inside groups without collapsing rows.', on: ['in'] }] },
    sql: 'SELECT c.name,\n       COUNT(o.id) AS orders,\n       COALESCE(SUM(o.amount), 0) AS total\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.id\nORDER BY total DESC;' },
  '5-1': {
    d: { title: 'An index is a sorted tree', h: 270, nodes: [{ id: 'root', x: 250, y: 20, w: 140, label: '[30 | 70]', kind: 'svc' }, ...row(120, [{ id: 'l1', label: '[10 | 20]', kind: 'q' }, { id: 'l2', label: '[40 | 55]', kind: 'q' }, { id: 'l3', label: '[80 | 95]', kind: 'q' }], { w: 140 }), { id: 'row', x: 250, y: 210, w: 140, h: 46, label: 'row 55', kind: 'ok' }],
      edges: [['root', 'l1'], ['root', 'l2'], ['root', 'l3'], ['l2', 'row']],
      steps: [
        { cap: 'Without an index, the database scans every row: O(n).', on: ['l1', 'l2', 'l3'], set: { root: 'full scan' } },
        { cap: 'A B-tree index keeps keys sorted. Looking for 55: it is between 30 and 70.', on: ['root', 'l2'], go: [['root', 'l2']] },
        { cap: 'A few hops reach the row: O(log n). Range queries and ORDER BY use the same order.', on: ['l2', 'row'], go: [['l2', 'row']] },
        { cap: 'Composite index `(customer_id, created_at)`: equality column first, then the one you sort or range on. Each index slows writes.', on: ['root'] }] },
    sql: 'EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 3 ORDER BY created_at DESC;\nCREATE INDEX idx_orders_customer ON orders (customer_id, created_at);\nEXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 3 ORDER BY created_at DESC;' },
  '5-2': {
    d: { title: 'Two transactions, one balance', h: 260, nodes: [
      { id: 't1', x: 20, y: 30, w: 170, label: 'T1 reads 100', kind: 'user' }, { id: 't2', x: 20, y: 160, w: 170, label: 'T2 reads 100', kind: 'user' },
      { id: 'b', x: 260, y: 95, w: 130, label: 'balance 100', kind: 'db' }, { id: 'fix', x: 450, y: 95, w: 170, label: 'one statement', sub: 'or FOR UPDATE', kind: 'ok' }],
      edges: [['t1', 'b'], ['t2', 'b']],
      steps: [
        { cap: 'Both transactions read the balance: 100.', on: ['t1', 't2', 'b'] },
        { cap: 'T1 writes 100 − 30 = 70 and commits.', on: ['t1', 'b'], go: [['t1', 'b']], set: { t1: 'T1 writes 70', b: 'balance 70' } },
        { cap: 'T2 writes 100 − 50 = 50. T1\'s withdrawal is lost: a **lost update**.', on: ['t2', 'b'], go: [['t2', 'b', 'x']], set: { t1: 'T1 writes 70', t2: 'T2 writes 50', b: 'balance 50 ✗' } },
        { cap: 'Fix: `UPDATE … SET balance = balance - 50`, lock the row with `SELECT … FOR UPDATE`, or a stricter isolation level. A transaction is all or nothing (ACID).', on: ['fix'] }] },
    sql: 'BEGIN;\nUPDATE orders SET amount = amount + 100 WHERE id = 1;\nSELECT id, amount FROM orders WHERE id = 1;\nROLLBACK;\nSELECT id, amount FROM orders WHERE id = 1;' },
  '5-3': {
    d: { title: 'A deadlock, and a pool that runs dry', h: 270, nodes: [
      { id: 't1', x: 20, y: 30, w: 140, label: 'T1', sub: 'holds row A', kind: 'user' }, { id: 't2', x: 20, y: 170, w: 140, label: 'T2', sub: 'holds row B', kind: 'user' },
      { id: 'a', x: 260, y: 30, w: 110, label: 'row A', kind: 'db' }, { id: 'b', x: 260, y: 170, w: 110, label: 'row B', kind: 'db' }, { id: 'p', x: 450, y: 100, w: 170, label: 'pool: 5 connections', sub: 'requests wait', kind: 'q' }],
      edges: [['t1', 'b', 'wants', 20], ['t2', 'a', 'wants', -20]],
      steps: [
        { cap: 'T1 has locked row A, T2 has locked row B.', on: ['t1', 't2', 'a', 'b'] },
        { cap: 'Each now waits for the other\'s row: neither can finish. The database kills one.', on: ['t1', 't2'], go: [['t1', 'b'], ['t2', 'a']] },
        { cap: 'Fix: lock rows in the same order everywhere, keep transactions short, and retry the loser.', on: ['a', 'b'] },
        { cap: 'Connection pools are limited. Slow transactions hold connections, and new requests time out waiting.', on: ['p'], set: { p: 'pool: 0 free\n12 waiting' } }] } },
  '5-4': {
    d: { title: 'N+1 queries', h: 240, nodes: [{ id: 'app', x: 20, y: 90, w: 130, label: 'endpoint', kind: 'svc' }, { id: 'db', x: 480, y: 90, w: 140, label: 'database', kind: 'db' }, { id: 'n', x: 230, y: 20, w: 170, label: '1 + 50 queries', kind: 'bad' }, { id: 'j', x: 230, y: 170, w: 170, label: '1 query with JOIN', sub: 'or 2 with IN (...)', kind: 'ok' }],
      edges: [['app', 'db']],
      steps: [
        { cap: 'Load 50 orders with one query…', on: ['app', 'db'], go: [['app', 'db']] },
        { cap: '…then the ORM lazily loads each customer: 50 more round trips. Fine locally, slow in production.', on: ['n'], go: [['app', 'db'], ['app', 'db'], ['app', 'db']] },
        { cap: 'Fix: eager-load (`selectinload`, `joinedload`) or one JOIN. Watch the query count in tests and logs.', on: ['j'], go: [['app', 'db']] },
        { cap: 'Safe migrations: add a nullable column, backfill in batches, deploy code, then add constraints. Never lock a big table.', on: ['db'] }] },
    sql: '-- One query instead of one per order\nSELECT o.id, o.amount, c.name AS customer\nFROM orders o\nJOIN customers c ON c.id = o.customer_id\nORDER BY o.id\nLIMIT 10;' },
  /* ---------------- Day 6 ---------------- */
  '6-0': {
    d: { title: 'Storing passwords, signing tokens', h: 260, nodes: [
      { id: 'pw', x: 20, y: 30, w: 130, label: 'password', kind: 'user' }, { id: 'h', x: 200, y: 30, w: 190, label: 'slow hash + salt', sub: 'argon2 / bcrypt', kind: 'svc' }, { id: 'db', x: 450, y: 30, w: 170, label: 'stored hash', kind: 'db' },
      { id: 'jwt', x: 20, y: 170, w: 600, h: 60, label: 'header . payload (claims) . signature', sub: 'base64url, readable by anyone; the signature proves who made it', kind: 'note' }],
      edges: [['pw', 'h'], ['h', 'db']],
      steps: [
        { cap: 'Never store the password. Hash it with a **slow** algorithm and a unique salt.', on: ['pw', 'h'], go: [['pw', 'h']] },
        { cap: 'Store only the hash. At login, hash the attempt the same way and compare in constant time.', on: ['h', 'db'], go: [['h', 'db']] },
        { cap: 'A JWT is readable by anyone: never put secrets in it. The signature only proves it wasn\'t changed.', on: ['jwt'] },
        { cap: 'Verify the signature with a fixed algorithm (no `alg: none`), then `exp`, `aud` and `iss`.', on: ['jwt'] }] },
    run: 'import hashlib, hmac\nsalt = b"7f3a91"        # unique per user, stored next to the hash\n\ndef hash_pw(password, rounds=3):   # real systems: argon2 or bcrypt, many rounds\n    h = salt + password.encode()\n    for _ in range(rounds):\n        h = hashlib.sha256(h).digest()\n    return h.hex()[:16]\n\nstored = hash_pw("hunter2")\n\ndef check(password):\n    return hmac.compare_digest(hash_pw(password), stored)\n\nprint(stored, check("hunter2"), check("hunter3"))' },
  '6-1': {
    d: { title: 'Access and refresh tokens', h: 260, nodes: [
      { id: 'c', x: 20, y: 90, w: 120, label: 'app', kind: 'user' }, { id: 'auth', x: 250, y: 20, w: 150, label: 'POST /token', sub: 'login', kind: 'svc' }, { id: 'api', x: 250, y: 170, w: 150, label: 'API', kind: 'svc' },
      { id: 'tok', x: 470, y: 90, w: 150, label: 'access 15 min', sub: 'refresh 30 days', kind: 'q' }],
      edges: [['c', 'auth'], ['auth', 'tok'], ['c', 'api']],
      steps: [
        { cap: 'Login returns a short-lived **access** token and a long-lived **refresh** token.', on: ['c', 'auth', 'tok'], go: [['c', 'auth'], ['auth', 'tok']] },
        { cap: 'Every API call sends the access token. If it leaks, it expires in minutes.', on: ['c', 'api'], go: [['c', 'api']] },
        { cap: 'When it expires (401), the app swaps the refresh token for a new pair, and the old refresh token stops working (rotation).', on: ['c', 'auth', 'tok'], go: [['c', 'auth']], set: { tok: 'new access\nnew refresh' } },
        { cap: 'Logout or theft: revoke the refresh token on the server. Store tokens in httpOnly cookies or secure storage.', on: ['auth'] }] } },
  '6-2': {
    d: { title: 'Roles and tenants', h: 250, nodes: [
      { id: 'u', x: 20, y: 90, w: 150, label: 'editor at Acme', kind: 'user' }, { id: 'r', x: 230, y: 20, w: 150, label: 'role allows write?', kind: 'svc' }, { id: 't', x: 230, y: 160, w: 150, label: 'WHERE tenant = acme', kind: 'svc' },
      { id: 'ok', x: 470, y: 20, w: 150, label: '200', kind: 'ok' }, { id: 'nf', x: 470, y: 160, w: 150, label: '404 for Globex docs', kind: 'bad' }],
      edges: [['u', 'r'], ['r', 'ok'], ['u', 't'], ['t', 'nf']],
      steps: [
        { cap: 'The role decides **what** you may do: viewer reads, editor writes, admin deletes.', on: ['u', 'r'], go: [['u', 'r']] },
        { cap: 'Allowed action on your own tenant\'s data: 200.', on: ['r', 'ok'], go: [['r', 'ok']] },
        { cap: 'The tenant decides **which rows** you see: every query is filtered by `tenant_id`.', on: ['t'], go: [['u', 't']] },
        { cap: 'Another tenant\'s document answers 404, not 403, so you don\'t reveal it exists.', on: ['nf'], go: [['t', 'nf']] }] },
    lesson: true },
  '6-3': {
    d: { title: 'SQL injection, and the fix', h: 250, nodes: [
      { id: 'in', x: 20, y: 90, w: 150, label: "name = ' OR '1'='1", kind: 'bad' }, { id: 'cat', x: 230, y: 20, w: 200, label: 'f"... WHERE name = \'{name}\'"', sub: 'string glued in', kind: 'bad' }, { id: 'par', x: 230, y: 160, w: 200, label: 'WHERE name = ?', sub: 'value sent separately', kind: 'ok' },
      { id: 'all', x: 480, y: 20, w: 140, label: 'every row!', kind: 'bad' }, { id: 'none', x: 480, y: 160, w: 140, label: 'no match', kind: 'ok' }],
      edges: [['in', 'cat'], ['cat', 'all'], ['in', 'par'], ['par', 'none']],
      steps: [
        { cap: 'The user types a name that contains SQL.', on: ['in'] },
        { cap: 'Glued into the query string, it becomes code: `OR \'1\'=\'1\'` matches every row.', on: ['cat', 'all'], go: [['in', 'cat'], ['cat', 'all', 'x']] },
        { cap: 'With parameters, the value is only ever data. Nothing matches.', on: ['par', 'none'], go: [['in', 'par'], ['par', 'none']] },
        { cap: 'Also know: XSS (escape output), SSRF (allow-list outgoing URLs), IDOR (check ownership), secrets in code.', on: ['par'] }] },
    sql: "-- What the database runs when someone types  ' OR '1'='1  into a search box\nSELECT id, name FROM customers WHERE name = '' OR '1'='1';" },
  '6-4': {
    d: { title: 'The test pyramid', h: 270, nodes: [
      { id: 'e2e', x: 250, y: 20, w: 140, h: 50, label: 'end to end', sub: 'few, slow', kind: 'bad' }, { id: 'int', x: 175, y: 95, w: 290, h: 56, label: 'integration', sub: 'API + real DB', kind: 'q' }, { id: 'unit', x: 80, y: 180, w: 480, h: 60, label: 'unit tests', sub: 'many, fast, no network', kind: 'ok' }],
      steps: [
        { cap: '**Unit tests**: one function, no network, milliseconds. Most of your tests.', on: ['unit'] },
        { cap: '**Integration**: the API with a real database (in a container), checking SQL and transactions.', on: ['int'] },
        { cap: '**End to end**: a few critical journeys through the whole system.', on: ['e2e'] },
        { cap: 'A good test fails for the right reason: test behaviour and edge cases, mock only what you don\'t own, and keep tests independent.', on: ['unit', 'int', 'e2e'] }] },
    run: 'def apply_discount(price, pct):\n    if not 0 <= pct <= 100:\n        raise ValueError("pct must be 0 to 100")\n    return round(price * (100 - pct) / 100, 2)\n\ndef test_discount():\n    assert apply_discount(200, 10) == 180\n    assert apply_discount(99.99, 0) == 99.99\n    try:\n        apply_discount(10, 120)\n    except ValueError:\n        pass\n    else:\n        raise AssertionError("expected ValueError")\n\ntest_discount()\nprint("all checks passed")' },
  /* ---------------- Day 7 ---------------- */
  '7-0': {
    d: { title: 'A frame for any design question', h: 250, nodes: [...row(20, [{ id: 'r', label: 'requirements', sub: 'users, scale', kind: 'user' }, { id: 'e', label: 'estimates', sub: 'QPS, storage', kind: 'note' }, { id: 'a', label: 'API', sub: 'endpoints', kind: 'svc' }, { id: 'd', label: 'data model', kind: 'db' }], { w: 128, h: 62 }),
      ...row(150, [{ id: 'h', label: 'high-level', sub: 'boxes + arrows', kind: 'svc' }, { id: 'dd', label: 'deep dive', sub: 'the hard part', kind: 'q' }, { id: 'f', label: 'failures', sub: 'scale, faults', kind: 'bad' }, { id: 't', label: 'trade-offs', kind: 'ok' }], { w: 128, h: 62 })],
      edges: [['r', 'e'], ['e', 'a'], ['a', 'd'], ['d', 'h'], ['h', 'dd'], ['dd', 'f'], ['f', 't']],
      steps: [
        { cap: 'Spend the first minutes on **requirements**: who uses it, what must happen, how much traffic.', on: ['r', 'e'], go: [['r', 'e']] },
        { cap: 'Then the **API** and **data model**: they force the important decisions.', on: ['a', 'd'], go: [['e', 'a'], ['a', 'd']] },
        { cap: 'Draw the **high-level** design, then go deep on the hardest part (often the data path or consistency).', on: ['h', 'dd'], go: [['d', 'h'], ['h', 'dd']] },
        { cap: 'Finish with **failures** (what breaks at 10×?) and the **trade-offs** you chose.', on: ['f', 't'], go: [['dd', 'f'], ['f', 't']] }] } },
  '7-1': {
    d: { title: 'The async job pattern', h: 280, nodes: [
      { id: 'c', x: 20, y: 110, w: 110, label: 'client', kind: 'user' }, { id: 'api', x: 180, y: 110, w: 120, label: 'API', kind: 'svc' }, { id: 'q', x: 350, y: 30, w: 120, label: 'queue', kind: 'q' },
      { id: 'w', x: 500, y: 110, w: 120, label: 'worker', sub: 'calls the model', kind: 'svc' }, { id: 'db', x: 350, y: 200, w: 120, label: 'jobs table', sub: 'status', kind: 'db' }],
      edges: [['c', 'api'], ['api', 'q'], ['api', 'db'], ['q', 'w'], ['w', 'db']],
      steps: [
        { cap: '`POST /jobs` saves the job as queued and puts its id on the queue.', on: ['c', 'api', 'q', 'db'], go: [['c', 'api'], ['api', 'db'], ['api', 'q']] },
        { cap: 'The API answers **202** with the job id right away; it doesn\'t wait for the slow work.', on: ['api', 'c'], set: { c: 'client\n202 job_7' } },
        { cap: 'A worker takes the job, calls the model, and writes the result and status.', on: ['q', 'w', 'db'], go: [['q', 'w'], ['w', 'db']], set: { db: 'jobs table\njob_7: done' } },
        { cap: 'The client polls `GET /jobs/7` (or gets a webhook). Use an idempotency key so retries don\'t create twice.', on: ['c', 'api', 'db'], go: [['c', 'api'], ['api', 'db']] }] } },
  '7-2': {
    d: { title: 'Timeouts, retries, dead letters', h: 260, nodes: [
      { id: 'w', x: 20, y: 90, w: 120, label: 'worker', kind: 'svc' }, { id: 's', x: 260, y: 90, w: 130, label: 'model API', sub: 'slow today', kind: 'db' },
      { id: 'r', x: 260, y: 200, w: 130, h: 48, label: 'wait 1, 2, 4 s…', sub: 'plus jitter', kind: 'q' }, { id: 'dlq', x: 480, y: 90, w: 140, label: 'dead letters', sub: 'for a human', kind: 'bad' }],
      edges: [['w', 's', 'timeout 10 s'], ['s', 'r'], ['r', 'w'], ['w', 'dlq', 'after 5 tries', -70]],
      steps: [
        { cap: 'Every outside call gets a **timeout**. Without one, a hung call holds a worker forever.', on: ['w', 's'], go: [['w', 's', 'x']] },
        { cap: 'Retry only temporary failures (timeouts, 429, 503), with **exponential backoff and jitter**.', on: ['r'], go: [['s', 'r'], ['r', 'w']] },
        { cap: 'After a few tries, move the job to a **dead-letter queue** instead of retrying forever.', on: ['dlq'], go: [['w', 'dlq']] },
        { cap: 'Retries need **idempotent** work, or a retry charges twice. A circuit breaker stops calls to a service that is down.', on: ['w'] }] },
    run: 'import random\nrandom.seed(7)\n\ndef delays(retries, base=0.5, cap=8):\n    out = []\n    for attempt in range(retries):\n        limit = min(cap, base * 2 ** attempt)\n        out.append(round(random.uniform(0, limit), 2))\n    return out\n\nprint(delays(6))' },
  '7-3': {
    d: { title: 'Making model output reliable', h: 270, nodes: [
      { id: 'p', x: 20, y: 30, w: 120, label: 'prompt', sub: 'schema + example', kind: 'user' }, { id: 'm', x: 180, y: 30, w: 110, label: 'LLM', kind: 'svc' }, { id: 'parse', x: 330, y: 30, w: 120, label: 'parse JSON', kind: 'svc' }, { id: 'val', x: 490, y: 30, w: 130, label: 'validate', sub: 'schema, sums', kind: 'svc' },
      { id: 'ok', x: 490, y: 180, w: 130, label: 'use it', kind: 'ok' }, { id: 'retry', x: 250, y: 180, w: 170, label: 'retry once', sub: 'with the error', kind: 'q' }, { id: 'h', x: 20, y: 180, w: 150, label: 'human review', kind: 'bad' }],
      edges: [['p', 'm'], ['m', 'parse'], ['parse', 'val'], ['val', 'ok'], ['val', 'retry'], ['retry', 'm'], ['retry', 'h']],
      steps: [
        { cap: 'Ask for a fixed JSON schema, with an example, and low temperature.', on: ['p', 'm'], go: [['p', 'm']] },
        { cap: 'Never trust the text: parse it, then validate types, required fields and business rules (totals add up).', on: ['parse', 'val'], go: [['m', 'parse'], ['parse', 'val']] },
        { cap: 'If it fails, retry once and include the validation error in the prompt.', on: ['retry', 'm'], go: [['val', 'retry'], ['retry', 'm']] },
        { cap: 'Still wrong: send it to a human, and log every failure to improve prompts and evals.', on: ['h', 'ok'], go: [['retry', 'h']] }] },
    lesson: true },
  '7-4': {
    d: { title: 'Running an incident', h: 240, nodes: [...row(30, [{ id: 'd', label: 'detect', sub: 'alert fires', kind: 'bad' }, { id: 't', label: 'triage', sub: 'impact, owner', kind: 'q' }, { id: 'm', label: 'mitigate', sub: 'roll back', kind: 'svc' }], { w: 160 }), ...row(150, [{ id: 'c', label: 'communicate', sub: 'status updates', kind: 'note' }, { id: 'f', label: 'fix the cause', kind: 'svc' }, { id: 'p', label: 'review', sub: 'blameless', kind: 'ok' }], { w: 160 })],
      edges: [['d', 't'], ['t', 'm'], ['m', 'c'], ['c', 'f'], ['f', 'p']],
      steps: [
        { cap: 'An alert on user impact (error rate, latency SLO) fires. Name an incident lead.', on: ['d', 't'], go: [['d', 't']] },
        { cap: '**Mitigate first**: roll back, turn off the feature flag, add capacity. Root cause can wait.', on: ['m'], go: [['t', 'm']] },
        { cap: 'Keep stakeholders informed on a regular rhythm, even when there\'s no news.', on: ['c'], go: [['m', 'c']] },
        { cap: 'Then fix the cause and write a blameless review with actions that prevent a repeat.', on: ['f', 'p'], go: [['c', 'f'], ['f', 'p']] }] } }
};
