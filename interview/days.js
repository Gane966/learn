'use strict';
/* The 7-day plan: lessons, spoken interview questions, recall tests and project prompts.
   Text uses a tiny markup: **bold**, `code`, blank line = new paragraph, "- " = bullet.
   Lesson: t title, b body, c code sample (optional), x the trap interviewers look for.
   Speak:  q question, a model answer, p points a strong answer covers, f follow-up.
   Recall: q question, a answer. */
module.exports = [
{ n: 1, title: 'Python foundations', sub: 'Core behaviour, copying and complexity',
  goal: 'Refresh core Python behaviour and get a repeatable way to explain a coding solution.',
  learn: [
    { t: 'Lists, tuples, sets and dicts', b: `Pick the structure from the question you ask most often.

- **list**: ordered and changeable. Index and append are O(1); \`x in list\`, insert at the front and delete from the middle are O(n).
- **tuple**: ordered and fixed. Good for records and dict keys, as long as everything inside is hashable.
- **set** and **dict**: hash tables. Lookup, insert and delete are O(1) on average, O(n) in the worst case when many keys collide.

A dict keeps insertion order. A set does not promise any order.`,
      c: `seen = set()
for user_id in stream:        # n items
    if user_id in seen:       # O(1) average
        continue
    seen.add(user_id)         # O(n) extra space in total`,
      x: 'Saying "dict lookup is O(1)" without the word **average**. Add that collisions can degrade it, and that keys must be hashable.' },
    { t: 'Names, identity and equality', b: `A Python variable is a name attached to an object. Assignment attaches another name; it never copies.

\`==\` asks "are the values equal?" and calls \`__eq__\`. \`is\` asks "is this the very same object?". Use \`is\` for \`None\` and other singletons only.`,
      c: `a = [1, 2]
b = a              # same object, two names
c = [1, 2]         # equal value, new object

a == c             # True
a is c             # False
b.append(3)
a                  # [1, 2, 3]`,
      x: 'Small integers and some strings are cached, so `is` can look as if it works. That is an implementation detail, not something to rely on.' },
    { t: 'Shallow and deep copies', b: `A **shallow** copy (\`list(x)\`, \`x[:]\`, \`x.copy()\`, \`copy.copy(x)\`) builds a new outer container that still points at the same inner objects.

A **deep** copy (\`copy.deepcopy\`) copies the inner objects too. It costs time and memory in proportion to the whole structure, and custom objects can change how they are copied.

If the inner values are immutable, a shallow copy is all you need.`,
      c: `import copy
base = {"model": "small", "limits": {"rpm": 60}}

shallow = base.copy()
shallow["limits"]["rpm"] = 5
base["limits"]["rpm"]      # 5   <- changed by accident

safe = copy.deepcopy(base)
safe["limits"]["rpm"] = 99
base["limits"]["rpm"]      # 5   <- untouched`,
      x: '`[[0] * 3] * 3` makes three references to **one** row. Use `[[0] * 3 for _ in range(3)]`.' },
    { t: 'Function arguments and defaults', b: `Python passes object references. Changing an argument in place is visible to the caller; rebinding the name is not.

Default values are evaluated **once**, when \`def\` runs. A list or dict default is therefore shared by every call that doesn't pass its own.

\`*args\` collects extra positional arguments into a tuple, \`**kwargs\` collects extra keyword arguments into a dict. A bare \`*\` makes everything after it keyword-only, which keeps call sites readable.`,
      c: `def enqueue(job, *, retries=3, tags=None):
    tags = [] if tags is None else tags   # fresh list per call
    tags.append("queued")
    return job, retries, tags`,
      x: 'The same trap hides in `def f(now=datetime.utcnow())`: the time is frozen when the module is imported.' },
    { t: 'Talking about Big-O', b: `State three things without being asked: **time**, **extra space**, and **which case** you mean.

- Loops one after another add; loops inside each other multiply.
- Halving the input each step gives O(log n).
- Sorting costs O(n log n) and usually dominates.
- Auxiliary space is what you allocate beyond the input. Recursion depth counts.

A clear way to talk through any problem: restate it, give the brute force and its cost, name what is being recomputed, remove it, then test edge cases out loud.`,
      c: `# O(n^2) time, O(1) space
any(a[i] + a[j] == t for i in range(n) for j in range(i + 1, n))

# O(n) average time, O(n) space: trade memory for speed
seen = {}
for i, x in enumerate(a):
    if t - x in seen: break
    seen[x] = i`,
      x: 'String building with `s += part` in a loop can be O(n²). Collect the parts and use `"".join(parts)`.' }
  ],
  speak: [
    { q: 'What is the difference between a list and a tuple?', p: ['Lists can change; tuples cannot', 'A tuple can still hold a mutable object, so immutability is shallow', 'A tuple is hashable only if everything in it is', 'Choose by intent: a collection that grows, or a fixed record'],
      a: 'A list is a mutable sequence and a tuple is an immutable one. I use a list for a collection that will grow or be reordered, and a tuple for a fixed record such as a (tenant_id, document_id) pair. Because a tuple can’t change, it can be a dictionary key, but only if every element is hashable. The immutability is shallow: a tuple holding a list still lets you modify that list, and that tuple isn’t hashable.', f: 'Can you use a tuple containing a list as a dict key? Why not?' },
    { q: 'Explain `is` versus `==`.', p: ['`==` compares values through `__eq__`', '`is` compares object identity', 'Use `is None`', 'Never compare strings or numbers with `is`'],
      a: 'Double equals compares values and can be customised with __eq__. “is” checks whether both names refer to the same object in memory. I use “is” for None, because there is only one None and a class could define equality in a surprising way. I never use it on strings or numbers: CPython caches some of them, so the check can pass in a test and fail in production.', f: 'What could go wrong with `x == None` when x is a NumPy array?' },
    { q: 'What is the difference between a shallow and a deep copy?', p: ['Shallow: new outer container, shared inner objects', 'Deep: copies nested objects recursively', 'Deep copies cost time and memory', 'When a deep copy is unnecessary', 'A concrete bug as an example'],
      a: 'A shallow copy creates a new outer container but keeps references to the same nested objects. A deep copy recursively copies the nested objects too. A typical bug is copying a default config with .copy() and then editing a nested limits dictionary: every caller sees the change. Deep copy fixes that but costs time and memory, so if the nested values are immutable, or I only replace top-level keys, a shallow copy is enough.', f: 'How would you avoid the copy completely?' },
    { q: 'Why can a mutable default argument be dangerous?', p: ['Defaults are evaluated once, at definition', 'State leaks between calls', 'Use `None` and create a fresh object inside', 'Mention a production effect, such as data from one request in another'],
      a: 'The default expression runs once, when the function is defined, and the same object is reused on every call. If the default is a list, items added in one call are still there in the next. In a web service that could leak one request’s data into another. The fix is to default to None and create a new list inside the function.', f: 'When might someone use this behaviour on purpose?' },
    { q: 'How do you explain the complexity of a dictionary lookup?', p: ['O(1) on average with well-spread hashes', 'Worst case O(n) with collisions', 'Space grows with stored entries', 'Occasional resizing makes insert O(1) amortised'],
      a: 'On average it’s constant time: Python hashes the key, jumps to a slot and compares for equality. If many keys land on the same slots it can degrade to linear. Inserts are constant on an amortised basis, because the table is occasionally resized. Space is proportional to the number of entries, with some spare room kept free to limit collisions.', f: 'What two methods must a custom key class get right?' }
  ],
  project: { t: 'Trace one request', b: 'Choose your strongest backend or document-processing project. Explain the request flow, the key data structures, and one place where input validation matters.', p: ['What it does, for whom, in one sentence', 'The path of one request, step by step', 'Key data structures and why you chose them', 'One input that must be validated, and what breaks if it isn’t'] },
  recall: [
    { q: 'Two Sum in 12 minutes. Which two tests catch most wrong solutions?', a: 'Duplicates, such as `[3, 3]` with target 6 (the answer is `[0, 1]`, so you must check before storing), and an input with no solution, where you state what you return.' },
    { q: 'Explain a shallow-copy bug using a nested list.', a: '`b = a[:]` copies only the outer list. After `b[0].append(9)`, `a[0]` also contains 9 because both outer lists point at the same inner list. `copy.deepcopy(a)` or `[row[:] for row in a]` avoids it.' },
    { q: 'Give time and space for Two Sum and Valid Anagram.', a: 'Two Sum with a hash map: O(n) average time, O(n) space. Valid Anagram with a counter: O(n) time and O(k) space, where k is the number of distinct characters (constant for a fixed alphabet). Sorting instead costs O(n log n).' }
  ] },

{ n: 2, title: 'OOP and linked lists', sub: 'Clean design, decorators, generators, pointers',
  goal: 'Show clean design, and reason about pointer changes and edge cases.',
  learn: [
    { t: 'Four ideas, one service', b: `- **Encapsulation**: keep state and the rules that protect it together.
- **Abstraction**: callers see what it does, not how.
- **Inheritance**: a genuine "is-a" where the child can stand in for the parent.
- **Polymorphism**: different classes answer the same call.

**Composition** builds behaviour from collaborators you pass in. It is usually the better default, because you can swap a part without touching a class hierarchy.`,
      c: `class DocumentService:
    def __init__(self, repo, extractor):   # collaborators passed in
        self.repo, self.extractor = repo, extractor

    def process(self, doc_id):
        doc = self.repo.get(doc_id)
        fields = self.extractor.extract(doc.text)
        self.repo.save_fields(doc_id, fields)
        return fields`,
      x: 'Inheriting just to reuse a helper method. If the subclass can’t replace the parent everywhere, use composition.' },
    { t: 'SOLID in a backend', b: `- **S**ingle responsibility: a route parses HTTP; a service holds rules; a repository talks to the database.
- **O**pen/closed: add a new extractor class instead of another \`if\` branch.
- **L**iskov substitution: a subclass keeps the parent’s promises, including errors and return types.
- **I**nterface segregation: depend on a small \`Reader\`, not a 20-method client.
- **D**ependency inversion: business logic depends on an interface; the database client implements it.`,
      c: `from typing import Protocol

class Extractor(Protocol):
    def extract(self, text: str) -> dict: ...

class FakeExtractor:                 # used in tests, no network
    def extract(self, text): return {"total": "120.00"}`,
      x: 'Listing five definitions. Interviewers want **one** example that shows easier testing or safer change.' },
    { t: 'Decorators', b: `A decorator takes a function and returns a replacement, so you can add timing, authorisation, caching or retries around it.

\`functools.wraps\` keeps the original name, docstring and signature details, which logging and frameworks depend on. Decide what happens to exceptions: re-raise them unless swallowing is the point.`,
      c: `import functools, time

def timed(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return fn(*args, **kwargs)
        finally:                       # runs on success and error
            print(fn.__name__, time.perf_counter() - start)
    return wrapper`,
      x: 'Wrapping an `async def` with a normal wrapper measures only the time to create the coroutine. The wrapper must be async and `await` it.' },
    { t: 'Generators and context managers', b: `A **generator** produces values one at a time with \`yield\` and pauses in between. Memory stays flat even for a file bigger than RAM. It can be read once; after that it is empty.

A **context manager** guarantees cleanup. \`__enter__\` acquires, \`__exit__\` releases, even when the body raises.`,
      c: `from contextlib import contextmanager

@contextmanager
def transaction(conn):
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise`,
      x: 'Returning a generator that reads from a file or session **after** the `with` block has closed it.' },
    { t: 'Linked-list invariants', b: `Most linked-list bugs are lost references. Before you overwrite \`node.next\`, save what it pointed to.

State a loop invariant and check it at the start, during and at the end. For reversal: "\`prev\` is the head of the part already reversed, \`cur\` is the head of the part still to do."

Test empty, one node, two nodes, and a cycle if the question allows it. A **dummy node** removes the special case for the head.`,
      c: `prev, cur = None, head
while cur:
    nxt = cur.next      # 1. save
    cur.next = prev     # 2. reverse
    prev, cur = cur, nxt  # 3. advance
return prev`,
      x: 'Returning `head` after reversing. It is now the **tail**.' }
  ],
  speak: [
    { q: 'When would you choose composition over inheritance?', p: ['Behaviour assembled from collaborators', 'Inheritance couples child to parent internals', 'Inheritance fits a real, substitutable is-a', 'Easier to swap and test'],
      a: 'I default to composition when an object needs a capability rather than being a kind of something. A document service has a repository and an extractor; I pass both in and can replace either in a test. Inheritance ties the child to the parent’s internals, so a base-class change can break it. I use inheritance when the child genuinely can stand in for the parent everywhere, such as custom exceptions under one base error.', f: 'Describe a hierarchy you would flatten and how.' },
    { q: 'Explain a decorator and give a backend use case.', p: ['Wraps a callable to add behaviour', 'Uses: timing, auth, retries, caching', '`functools.wraps` keeps metadata', 'Passes arguments through; clear exception behaviour', 'Async functions need an async wrapper'],
      a: 'A decorator takes a function and returns another one with extra behaviour around it. A backend example is a retry decorator for a flaky model client: it catches only transient errors, waits with backoff and jitter, and gives up after a few attempts. I use functools.wraps so logs and frameworks still see the original name, pass args and kwargs through, and re-raise the final exception. For async functions the wrapper has to be async too.', f: 'Why is it risky to put a retry decorator on a POST call?' },
    { q: 'What is a generator, and why use one?', p: ['Yields values lazily', 'Flat memory on large streams', 'Single-pass; can be exhausted', 'Example: processing a file or records in batches'],
      a: 'A generator is a function that yields values one at a time and keeps its state between them. I use one when the data is large or endless, such as reading a million-row export in batches of 500 to insert into a database. Memory stays flat because only one batch exists at a time. The trade-off is that it’s single-pass: once consumed it’s empty, and you can’t index it or take its length.', f: 'What happens if you call list() on it twice?' },
    { q: 'Explain SOLID with one example.', p: ['Names the five principles briefly', 'Goes deep on one with real code', 'Injecting a repository instead of building a DB client', 'Connects it to testing'],
      a: 'The five are single responsibility, open/closed, Liskov substitution, interface segregation and dependency inversion. The one I use daily is dependency inversion. If my job service creates its own database client, I can’t test it without a database. If it accepts a repository interface, production passes the PostgreSQL version and tests pass an in-memory one. That also gives single responsibility: the service holds rules and the repository holds queries.', f: 'When does applying SOLID make code worse?' },
    { q: 'What makes a linked-list reversal correct?', p: ['Saves next before overwriting it', 'States the loop invariant', 'Returns prev, not head', 'Tests empty, one and many nodes', 'O(n) time, O(1) space'],
      a: 'The key is saving the next node before overwriting the pointer. My invariant is that prev heads the reversed part and cur heads what’s left. Each step moves one node across, so when cur is None, prev is the new head. An empty list returns None straight away and a single node returns itself. It’s linear time and constant space, whereas the recursive version uses O(n) stack.', f: 'How would you reverse only nodes m to n?' }
  ],
  project: { t: 'Draw the layers', b: 'Explain how you would separate FastAPI routes, business logic, data access and external AI clients so each can be tested on its own.', p: ['Route: parse, authorise, map errors to status codes', 'Service: rules, no HTTP or SQL', 'Repository: queries and transactions', 'Model client: timeouts, retries, one interface', 'What you fake in each layer’s tests'] },
  recall: [
    { q: 'Reverse a linked list without looking it up. What is the invariant?', a: '`prev` is the head of the reversed part and `cur` is the head of the unprocessed part. Save `cur.next`, point `cur.next` at `prev`, advance both. Return `prev`.' },
    { q: 'What is the difference between a generator and returning a list?', a: 'A list is built completely before returning: O(n) memory, reusable, has a length. A generator produces items on demand: constant memory, usable once, no length or index. It also lets the caller stop early without paying for the rest.' },
    { q: 'Name a design smell that dependency injection removes.', a: 'Business logic that constructs its own database or model client. It hides the dependency, forces tests to use a network or patch imports, and ties the logic to one vendor.' }
  ] },

{ n: 3, title: 'Concurrency', sub: 'asyncio, threads, processes, backpressure',
  goal: 'Choose the right concurrency tool, and avoid blocked or unbounded work in a service.',
  learn: [
    { t: 'Concurrency is not parallelism', b: `**Concurrency** is making progress on several tasks by switching between them. **Parallelism** is running at the same instant on several cores.

In standard CPython, the **GIL** lets one thread run Python bytecode at a time. It is released during blocking I/O and inside many C extensions.

- Waiting on the network or disk: **asyncio** or **threads**.
- Heavy Python computation: **processes**.
- A blocking library you can’t replace: a **thread** pool.`,
      c: `I/O-bound   |==wait==|run|==wait==|     many can wait together
CPU-bound   |runrunrunrunrunrun|         needs another core`,
      x: 'The GIL does **not** make your code thread-safe. `counter += 1` is several steps, and another thread can run between them. (Python also ships an optional free-threaded build without the GIL.)' },
    { t: 'The event loop', b: `One thread runs the loop. A coroutine runs until it reaches an \`await\` that has to wait, then hands control back.

So any blocking call inside \`async def\` freezes **every** request on that loop: \`requests.get\`, \`time.sleep\`, a synchronous database driver, or a long CPU loop.

Use an async client. If you must block, move it off the loop with \`asyncio.to_thread\`.`,
      c: `# blocks every other request for 400 ms
async def bad():
    return requests.get(url)

async def good(client):                     # httpx.AsyncClient
    return await client.get(url, timeout=2)

async def unavoidable():
    return await asyncio.to_thread(legacy_sdk.call, arg)`,
      x: 'Adding `async` to a function does not make it non-blocking. What matters is what it awaits.' },
    { t: 'Fan-out with limits', b: `Three awaits in a row take the **sum** of their times. Running them together takes about the time of the **slowest**.

A safe fan-out has: a concurrency cap (semaphore), a timeout per call, a deadline for the whole thing, and a decision about partial failure.

\`gather(return_exceptions=True)\` returns errors alongside results. A \`TaskGroup\` cancels the siblings when one fails, which suits all-or-nothing work.`,
      c: `async def fetch_all(urls, client, cap=10):
    sem = asyncio.Semaphore(cap)
    async def one(u):
        async with sem:
            async with asyncio.timeout(2):       # per call
                return (await client.get(u)).json()
    async with asyncio.timeout(5):               # whole job
        return await asyncio.gather(*map(one, urls),
                                    return_exceptions=True)`,
      x: 'Retrying everything. Retry only **transient** errors on **idempotent** calls, a few times, with backoff and jitter.' },
    { t: 'Races and shared state', b: `A race condition is a result that depends on timing. It appears wherever you **read, decide, then write** and someone else can act in between.

In asyncio, the danger is an \`await\` between the check and the write. With threads it can happen between any two steps. Across several servers, an in-process lock can’t help: use a database constraint or an atomic update.`,
      c: `# two requests can both pass the check
if not await repo.exists(key):
    await repo.insert(key)          # duplicate

# let the database decide
await repo.insert_on_conflict_do_nothing(key)`,
      x: 'Using `threading.Lock` to protect data that three app instances share.' },
    { t: 'Backpressure and shutdown', b: `If work arrives faster than it is done, a queue grows until memory runs out, and everything in it is already late. **Backpressure** pushes the limit back to the producer.

- Bound the queue. When it’s full: wait, reject with 429 or 503, or drop.
- For live video, drop the **oldest** frame: a late frame has no value.
- On shutdown: stop accepting, finish or hand back work in progress, then close clients.`,
      c: `queue = asyncio.Queue(maxsize=100)

async def submit(job):
    try:
        queue.put_nowait(job)
    except asyncio.QueueFull:
        raise HTTPException(503, headers={"Retry-After": "5"})`,
      x: 'Treating a bigger queue as a fix. It hides overload and adds latency.' }
  ],
  speak: [
    { q: 'What happens if you call blocking I/O inside `async def`?', p: ['It blocks the event-loop thread', 'Every other coroutine stops, including health checks', 'Use an async-native library', 'Otherwise a thread or process executor', 'How you would detect it'],
      a: 'The event loop runs on one thread, so a blocking call stops everything on it, not just that request. Under load, latency climbs for unrelated endpoints and health checks can fail. I replace the call with an async client such as httpx. If the library is synchronous and can’t be replaced, I run it in a bounded thread pool with asyncio.to_thread. To find these, I turn on asyncio debug mode, which logs slow callbacks, and watch event-loop lag.', f: 'Why does FastAPI not have this problem with plain `def` endpoints?' },
    { q: 'When would you use multiprocessing instead of threads?', p: ['CPU-heavy Python work', 'Costs: serialisation, memory, startup', 'Threads for I/O', 'C libraries may release the GIL already'],
      a: 'When the work is CPU-heavy Python code, because the GIL stops threads running bytecode in parallel. Separate processes each have their own interpreter, so they can use several cores. The costs are pickling data between processes, more memory and startup time, so tasks should be big enough to be worth it. For I/O I use threads or asyncio. And I check first whether the heavy part is in NumPy or OpenCV, since those often release the GIL and threads may be enough.', f: 'How would you pass a large image between processes cheaply?' },
    { q: 'How would you call five independent APIs concurrently?', p: ['Async client with gather or a TaskGroup', 'Timeout per call and an overall deadline', 'Concurrency limit', 'Explicit partial-failure policy', 'Not every call should be retried'],
      a: 'I’d use one shared async HTTP client and run the five calls with gather or a task group, so the total is close to the slowest call. Each call gets its own timeout, and the whole operation has a deadline. A semaphore caps concurrency across requests. Then I decide per call: if the price service fails I fail the request; if recommendations fail I return without them. I retry only transient errors on idempotent calls, with backoff and jitter.', f: 'What changes if it’s 500 calls to the same API?' },
    { q: 'What is backpressure?', p: ['Stops producers overwhelming consumers', 'Bounded queues, admission control, rate limits, load shedding', 'Unbounded queues turn overload into memory and latency problems', 'A concrete example'],
      a: 'Backpressure is how a slow consumer tells producers to slow down. Without it, a queue grows until memory runs out, and by then every item is late. I use bounded queues, and decide what happens when they’re full: wait, reject with 429 or 503 and a Retry-After, or drop. In a video pipeline I drop the oldest frame, because the newest one is the useful one.', f: 'Why can returning 503 quickly be better than accepting the work?' },
    { q: 'How do you stop a service being overwhelmed by incoming work?', p: ['Bound concurrency and queue size', 'Deadlines and resource limits', 'Reject or defer the excess', 'Monitor queue depth and age, latency, errors'],
      a: 'I put a limit at every layer: rate limits per tenant at the edge, a cap on concurrent requests, a bounded queue and a fixed worker pool. Every job has a deadline, so workers don’t spend time on results nobody is waiting for. When limits are reached I reject quickly with a clear retry hint, or defer lower-priority work. I watch queue age as well as depth, plus p95 latency and error rate, because age shows whether we’re keeping up.', f: 'Which of these would you alert on, and at what level?' }
  ],
  project: { t: 'Cap the pipeline', b: 'Take a pipeline you know, such as a video stream with object detection. Separate decoding, inference and API work. Explain how you cap work, avoid unbounded queues and handle slow inference.', p: ['Which stage is I/O-bound and which is CPU or GPU-bound', 'The queue between stages, its size, and what happens when it fills', 'What you do when inference is slower than the frame rate', 'What you measure to know it is healthy'] },
  recall: [
    { q: 'Why doesn’t async make CPU-heavy work faster?', a: 'Async only helps while a task is waiting. CPU work never waits, so it holds the single event-loop thread and blocks every other coroutine. Use processes, or a library that releases the GIL.' },
    { q: 'Sketch a safe fan-out to five services.', a: 'A shared async client, a semaphore, a timeout around each call, a deadline around the group, `gather(return_exceptions=True)` or a TaskGroup, a rule for partial failure, and limited retries with jitter for idempotent calls only.' },
    { q: 'What is the complexity of the sliding-window solution for the longest substring?', a: 'O(n) time: each character enters and leaves the window at most once. O(min(n, k)) space, where k is the alphabet size.' }
  ] },

{ n: 4, title: 'FastAPI and REST', sub: 'Contracts, validation, errors, testing',
  goal: 'Design APIs that are consistent, secure, testable and resilient.',
  learn: [
    { t: 'Methods and status codes', b: `**Safe** means no change (GET). **Idempotent** means repeating it has the same intended effect as doing it once (GET, PUT, DELETE). POST is neither, unless you add an idempotency key.

- 201 created · 202 accepted, still working · 204 done, no body
- 400 malformed · 401 not signed in · 403 signed in, not allowed · 404 not found
- 409 conflict · 422 understood but invalid · 429 too many requests
- 500 our bug · 503 temporarily unavailable, with \`Retry-After\``,
      c: `POST /jobs            202 Accepted
Location: /jobs/job_81
{"id": "job_81", "status": "accepted"}`,
      x: 'Returning 200 with `{"error": …}` inside. Clients, caches and monitoring all read the status code.' },
    { t: 'Pydantic and dependencies', b: `Request models reject bad input before your code runs, and FastAPI returns 422 with the exact field. Add limits: lengths, ranges, allowed values, and \`extra="forbid"\`.

Keep separate models for input and output, so an internal field never leaks out.

**Dependencies** provide sessions, settings and the current user. A dependency with \`yield\` cleans up after the response. In tests, \`app.dependency_overrides\` swaps them.`,
      c: `class JobIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    document_id: str = Field(min_length=1, max_length=64)
    kind: Literal["extract", "compare"]

@app.post("/jobs", status_code=202, response_model=JobOut)
async def create_job(body: JobIn, user=Depends(current_user),
                     svc: JobService = Depends(get_service)):
    return await svc.create(user.tenant_id, body)`,
      x: 'Accepting `tenant_id` or `role` in the request body. Identity comes from the verified token.' },
    { t: 'One error shape', b: `Give every error the same structure: a stable machine-readable \`code\`, a readable message, field details when useful, and a correlation ID.

Log the full detail inside with that same ID. Never send stack traces, SQL or secrets to the client. Map known domain errors in exception handlers, so routes stay simple.`,
      c: `{
  "error": {
    "code": "document_not_found",
    "message": "No document with that ID.",
    "request_id": "req_7f3a"
  }
}`,
      x: 'Returning 403 for another tenant’s document confirms that it exists. Many teams return 404 instead.' },
    { t: 'Pagination and versions', b: `**Offset** paging (\`LIMIT 20 OFFSET 4000\`) is simple but reads and discards 4,000 rows, and it skips or repeats items when rows are inserted.

**Keyset** (cursor) paging remembers the last item: \`WHERE (created_at, id) < (?, ?)\`. It stays fast at any depth, but you can’t jump to page 200.

Always cap \`limit\`. Version when you break a contract; adding an optional field is not a break.`,
      c: `GET /documents?limit=20&cursor=eyJjIjoi…
{
  "items": [ … ],
  "next_cursor": "eyJjIjoi…"      // null on the last page
}`,
      x: 'Sorting by `created_at` only. Two rows can share a timestamp, so add `id` as a tie-breaker.' },
    { t: 'API security basics', b: `- **Input limits**: body size, list lengths, file type and page count.
- **CORS** is a browser rule about which sites may read responses. It is not authentication.
- **SSRF**: if users give you a URL to fetch, they can point it at internal services. Allow-list hosts, block private addresses, and check again after redirects.
- **Rate limits** per user or tenant, not only per IP.
- **Logs**: no tokens, passwords or document contents.`,
      c: `# user-supplied URL aimed at a cloud metadata service
{"source_url": "http://169.254.169.254/latest/meta-data/"}`,
      x: '`allow_origins=["*"]` together with credentials. Name the exact origins.' }
  ],
  speak: [
    { q: 'When should an endpoint use `async def` versus `def`?', p: ['async when its I/O is awaitable', '`def` runs in a thread pool', 'Blocking inside async def is the worst of both', 'The thread pool is limited', 'Choose by what it calls'],
      a: 'I look at what the endpoint calls. If its I/O uses async clients, async def lets one worker handle many waiting requests. If it uses a blocking library, a plain def is safer, because FastAPI runs it in a thread pool and the event loop stays free. The mistake is async def with blocking code inside. The thread pool is limited too, so many slow def endpoints can queue up. CPU-heavy work belongs in a worker process either way.', f: 'Your async endpoint uses a sync ORM. What are your options?' },
    { q: 'What makes a REST operation idempotent?', p: ['Same intended effect once or many times', 'PUT and DELETE by definition', 'POST is not, but an idempotency key can make it so', 'The response may differ (DELETE: 204, then 404)'],
      a: 'An operation is idempotent if repeating the same request has the same intended effect as sending it once. PUT and DELETE are defined that way; the second DELETE may return 404 but the state is the same. POST isn’t, so for creating a job I accept an idempotency key, store it with a unique constraint and return the original job on a repeat. That makes client retries after a timeout safe.', f: 'Is PATCH idempotent?' },
    { q: 'How should API errors be designed?', p: ['Correct status codes', 'One stable schema with a machine-readable code', 'No stack traces or secrets', 'Correlation ID shared with the logs', 'Messages that say what to do'],
      a: 'I use the right status code and one error shape everywhere: a stable code, a readable message, field details for validation, and a request ID. Clients branch on the code, never on the message. Internally I log the full exception with the same request ID, so support can find it. Nothing internal, such as stack traces or SQL, goes to the client. I map domain exceptions in handlers so routes don’t repeat the logic.', f: 'How do you change an error format without breaking clients?' },
    { q: 'How do FastAPI dependencies help?', p: ['Shared concerns: auth, sessions, settings', 'Easy to override in tests', '`yield` handles cleanup', 'Cached once per request'],
      a: 'They let an endpoint declare what it needs, such as the current user, a database session or settings, and FastAPI provides it. That removes repeated auth and session code, and in tests I override one dependency to inject a fake. A dependency that yields can close the session even if the handler fails. Results are cached within a request, so the user is loaded once.', f: 'Where would you commit the transaction: in the dependency or the service?' },
    { q: 'How do you test an endpoint that calls an external model?', p: ['Fake client for fast, repeatable tests', 'Cover timeout, rate limit and malformed output', 'A few contract or integration tests', 'Model quality is evaluated separately'],
      a: 'I put the model behind an interface and override it with a fake, so API tests are fast and give the same result every time. I test the good answer, and also a timeout, a rate limit and malformed output, because those are what break in production. A small set of integration tests runs against a controlled environment to catch contract changes. Output quality is a separate job: an evaluation set with metrics, run when the prompt or model changes.', f: 'Why not assert on the exact text the model returns?' }
  ],
  project: { t: 'Map the failures', b: 'Draw the flow for one real endpoint: validation → auth → business logic → persistence or model call → response. Mark where each failure is mapped to a status code.', p: ['The route and its contract', 'What each step can fail with', 'Which status code and error code the client sees', 'What you log, and what you keep out of logs'] },
  recall: [
    { q: 'Define a POST /jobs request and response.', a: 'Request: `Idempotency-Key` header and `{"document_id": "doc_12", "kind": "extract"}`. Response: 202 with `Location: /jobs/job_81` and `{"id", "status": "accepted", "created_at"}`. Tenant comes from the token, never the body.' },
    { q: 'How do you test 401, 403, 422, 404 and 500?', a: '401: no token or an expired one. 403: valid token, wrong role. 422: missing or invalid field. 404: unknown ID, and another tenant’s ID. 500: override a dependency to raise, then check the body has the standard shape and leaks nothing.' },
    { q: 'When does a POST need an idempotency key?', a: 'When a client may retry and doing it twice causes harm: payments, creating jobs, sending messages, or anything that costs money.' }
  ] },

{ n: 5, title: 'SQL and data access', sub: 'Joins, indexes, transactions, N+1',
  goal: 'Diagnose slow queries, and reason about consistency, isolation and ORM behaviour.',
  learn: [
    { t: 'Joins, grouping and windows', b: `\`WHERE\` filters rows before grouping; \`HAVING\` filters groups after. A \`LEFT JOIN\` keeps unmatched rows, but a condition on the right table in \`WHERE\` quietly turns it into an inner join. Put it in \`ON\`.

A **window function** calculates across related rows without collapsing them.

- \`ROW_NUMBER\`: 1, 2, 3 (one winner)
- \`RANK\`: 1, 1, 3 (ties, with a gap)
- \`DENSE_RANK\`: 1, 1, 2 (ties, no gap)`,
      c: `SELECT * FROM (
  SELECT o.*, RANK() OVER (
           PARTITION BY customer_id
           ORDER BY created_at DESC) AS rnk
  FROM orders o
) t
WHERE rnk = 1;          -- latest order, ties kept`,
      x: '`NOT IN (subquery)` returns nothing if the subquery contains a NULL. Use `NOT EXISTS`.' },
    { t: 'Indexes', b: `A B-tree index keeps keys sorted, so the database can jump to a range instead of reading the whole table.

For a **composite** index, order matters: equality columns first, then the range or sort column. \`(tenant_id, created_at)\` serves "this tenant, newest first" but not "everyone, by date".

Indexes cost storage and slow every write. The planner ignores one when most rows match, or when you wrap the column in a function.`,
      c: `CREATE INDEX idx_docs_tenant_created
    ON documents (tenant_id, created_at DESC);

-- uses it, and needs no separate sort
SELECT id, title FROM documents
WHERE tenant_id = 7
ORDER BY created_at DESC LIMIT 20;`,
      x: 'Adding one index per column. Two single-column indexes rarely replace the right composite one.' },
    { t: 'Transactions and isolation', b: `**ACID**: atomic, consistent, isolated, durable. Isolation decides which of other transactions’ changes you can see.

- **Lost update**: two people read 10, both write 9.
- **Non-repeatable read**: the same row changes between two reads.
- **Phantom**: new rows appear in a repeated range query.

Databases implement the levels differently. PostgreSQL’s Read Uncommitted behaves like Read Committed, for example. Know your engine’s default.`,
      c: `-- lost update: the read and write are separate
SELECT stock FROM items WHERE id = 5;    -- both see 10
UPDATE items SET stock = 9 WHERE id = 5;

-- safe: one atomic statement
UPDATE items SET stock = stock - 1
WHERE id = 5 AND stock > 0;`,
      x: 'Holding a transaction open while waiting for an LLM. It keeps a pooled connection, and possibly locks, for seconds.' },
    { t: 'Deadlocks and connection pools', b: `A **deadlock** is two transactions each holding a lock the other needs. The database kills one. Reduce them by locking rows in a consistent order, keeping transactions short, and retrying the one that was killed.

A **pool** reuses connections. Total connections = pool size × processes × instances, and it must stay below the database limit. A pool that’s too big moves the queue into the database.`,
      c: `T1: lock A ......... wants B  (waits for T2)
T2: lock B ......... wants A  (waits for T1)

# fix: both always lock the lower id first`,
      x: 'Raising the pool size when queries are slow. That adds load to a database that is already struggling.' },
    { t: 'N+1 and safe migrations', b: `**N+1**: one query loads 50 documents, then a loop runs 50 more for their fields. It looks fine with 3 rows in development. Fix it with a join, \`selectinload\` or a batch query, and assert the query count in a test.

**Migrations** should let old and new code run together: add a nullable column, deploy code that writes both, backfill in batches, switch reads, then remove the old column later.`,
      c: `# 1 + N queries
for doc in session.scalars(select(Document)):
    print(len(doc.fields))

# 2 queries in total
stmt = select(Document).options(selectinload(Document.fields))`,
      x: 'Dropping or renaming a column in the same release that stops using it. Old instances are still running.' }
  ],
  speak: [
    { q: 'Why can an index make a query faster but writes slower?', p: ['Reads touch fewer rows', 'Every write also updates each index', 'Storage and cache cost', 'The planner may skip an unselective index'],
      a: 'An index is a sorted structure, so a selective query can jump to a few rows instead of scanning the table. But every insert, delete and update of an indexed column must also maintain that structure, and it takes storage and memory. The planner also won’t use it if the filter matches a large share of rows, since a scan is cheaper. So I add indexes for real query patterns, check the plan, and remove unused ones.', f: 'Would you index a boolean column? When?' },
    { q: 'What is a transaction isolation level?', p: ['Controls which concurrent changes are visible', 'Names the common anomalies', 'Engines implement levels differently', 'Higher isolation costs waits or retries'],
      a: 'It decides how much a transaction can see of others running at the same time. Read Committed avoids dirty reads but allows a row to change between two reads. Repeatable Read keeps those reads stable, and Serializable behaves as if transactions ran one after another. Higher levels cost more blocking or more retries. Engines differ in detail, so I check the documentation. Often a single atomic UPDATE or a row lock solves the problem without raising the level.', f: 'How would you prevent a lost update without Serializable?' },
    { q: 'What is the N+1 query problem?', p: ['One query for the list, one more per item', 'Hidden by lazy loading', 'Fix with eager loading, a join or batching', 'Verify by counting queries'],
      a: 'You load a list with one query, then touching a related field on each item triggers another query. With 100 documents that’s 101 round trips, and lazy loading hides it in the code. I fix it with eager loading such as selectinload, a join, or one batched query. I verify it by logging SQL or asserting the number of queries in a test, because it’s invisible with small development data.', f: 'When can a join make it worse than two queries?' },
    { q: 'How would you debug a slow SQL query?', p: ['EXPLAIN ANALYZE with realistic data', 'Estimated versus actual rows', 'Index use, locks, how often it runs', 'One change at a time, then measure'],
      a: 'First I find out whether the query is slow, waiting on a lock, or simply called too often. Then I run EXPLAIN ANALYZE with production-like data and compare estimated with actual rows; a big gap points to stale statistics or skewed data. I look for large scans, sorts that spill to disk and nested loops over many rows. Then I change one thing, such as a composite index or a rewritten predicate, and measure again under a realistic load.', f: 'The query is fast in psql but slow from the app. What do you check?' },
    { q: 'How do you avoid duplicate writes during retries?', p: ['Business or idempotency key', 'Unique constraint in the database', 'Defined behaviour for a duplicate', 'Checking first in the app can race'],
      a: 'I give each logical operation a key, either a natural business key or a client-supplied idempotency key, and enforce it with a unique constraint. A retry then hits the constraint, and I return the original result. Checking for the row first isn’t enough, because two retries can both see nothing and both insert. If the same key arrives with a different body, I reject it, since that’s a client bug.', f: 'What if the first attempt is still running when the retry arrives?' }
  ],
  project: { t: 'Tables or documents?', b: 'Explain how you would store document metadata and extracted fields. Decide what belongs in relational tables and what in MongoDB documents, and justify it from the queries and consistency you need.', p: ['The three most common queries', 'What needs constraints or transactions', 'What varies in shape between document types', 'Your choice, and what would make you change it'] },
  recall: [
    { q: 'Design an index for a query filtering by tenant_id and sorting by created_at.', a: '`(tenant_id, created_at)`: equality column first, then the sort or range column. It finds the tenant’s rows already in date order, so no sort is needed. The reverse order would scan other tenants’ rows.' },
    { q: 'Describe a deadlock and two ways to reduce the risk.', a: 'Two transactions each hold a lock the other needs. Lock rows in the same order everywhere, and keep transactions short. Also retry the transaction the database cancels.' },
    { q: 'Why isn’t checking for a record before inserting enough?', a: 'Two requests can both run the check before either inserts, so both see nothing and both insert. A unique constraint makes the database reject the second one.' }
  ] },

{ n: 6, title: 'Auth, security and testing', sub: 'Tokens, tenants, OWASP risks, pytest',
  goal: 'Connect secure design to code, and prove correctness with tests.',
  learn: [
    { t: 'Passwords and JWTs', b: `**Hash** passwords with a slow, salted algorithm (Argon2, scrypt or bcrypt). Hashing is one-way; encryption can be reversed by whoever has the key.

A signed **JWT** is encoded and signed, not encrypted. Anyone holding it can read it. The signature only proves it wasn’t changed.

On every request verify the signature with a **fixed** algorithm, plus \`exp\`, \`iss\` and \`aud\`.`,
      c: `header.payload.signature
        |
        base64 -> {"sub": "u_17", "tenant": "acme",
                   "role": "editor", "exp": 1798761600}`,
      x: 'Decoding the token without verifying it, or trusting the algorithm named in its own header.' },
    { t: 'Access and refresh tokens', b: `An **access token** is short-lived (minutes) and sent on every call. A **refresh token** lasts longer, goes only to the token endpoint, and can be revoked.

**Rotation**: each refresh returns a new refresh token and cancels the old one. If a cancelled one is used again, someone copied it, so revoke the whole family.

In browsers, store the refresh token in an \`HttpOnly\`, \`Secure\`, \`SameSite\` cookie. Cookies are sent automatically, so state-changing calls also need **CSRF** protection.`,
      c: `login   -> access A1 (10 min) + refresh R1
refresh R1 -> A2 + R2        R1 is now cancelled
refresh R1 again -> reuse!   revoke R1, R2 and the session`,
      x: 'Putting tokens in `localStorage`. Any injected script can read them.' },
    { t: 'Roles and tenant isolation', b: `**Authentication**: who are you? **Authorisation**: may you do this to **this** object? Check both on the server, every time.

Tenant isolation in layers:
- tenant comes from the verified token
- one repository layer adds the tenant filter to every query
- row-level security in the database as a safety net
- tests that try to read another tenant’s IDs`,
      c: `def get_document(self, user, doc_id):
    row = self.db.one(
        "SELECT * FROM documents WHERE id = ? AND tenant_id = ?",
        (doc_id, user.tenant_id))        # both, always
    if row is None:
        raise NotFound()                 # same answer for "not yours"
    return row`,
      x: 'Checking the role but not the object. An editor in Globex must not edit an Acme document.' },
    { t: 'Common attacks', b: `- **Injection**: user text becomes code. Use bound parameters, never string formatting.
- **Broken access control**: change an ID in the URL and see someone else’s data.
- **SSRF**: your server fetches an attacker’s URL.
- **Unsafe deserialisation**: \`pickle.loads\` on untrusted bytes can run code. Use JSON.
- **Data exposure**: secrets in logs, URLs or error messages.
- **Prompt injection**: text inside a document tells your LLM what to do. Treat it as data, and give the model no unrestricted tools.`,
      c: `# injectable
db.execute(f"SELECT * FROM users WHERE name = '{name}'")

# safe: the driver sends the value separately
db.execute("SELECT * FROM users WHERE name = ?", (name,))`,
      x: 'Bound parameters can’t be used for table or column names. Allow-list those.' },
    { t: 'Tests that prove something', b: `- **Unit**: logic alone, with fakes at the edges (network, clock, model).
- **Integration**: your code with a real database.
- **Contract**: does the other service still answer as expected?

Test boundaries: empty, one, maximum, maximum + 1, just expired. A **fixture** sets up what a test needs; use a factory fixture when tests need variations. If a test only checks that a mock was called, it proves little.`,
      c: `@pytest.mark.parametrize("token, status", [
    (None, 401), (expired(), 401),
    (viewer(), 403), (editor(), 202),
])
def test_create_job_auth(client, token, status):
    r = client.post("/jobs", json=VALID, headers=auth(token))
    assert r.status_code == status`,
      x: 'Mocking the function under test, or using `sleep` to wait. Inject a fake clock instead.' }
  ],
  speak: [
    { q: 'Is a JWT encrypted?', p: ['Signed and encoded, not encrypted', 'Anyone holding it can read the claims', 'No secrets in the payload', 'Verify signature, expiry, issuer and audience'],
      a: 'A normal signed JWT is not encrypted. The payload is only base64-encoded, so anyone who holds the token can read it. The signature proves it was issued by us and hasn’t been changed. So I never put secrets in the claims, and on each request I verify the signature with a fixed algorithm, then expiry, issuer and audience. If the contents had to be confidential there is an encrypted form, JWE, but usually I just leave sensitive data out.', f: 'How do you revoke a JWT before it expires?' },
    { q: 'How do authentication and authorisation differ?', p: ['Who you are, versus what you may do', '401 versus 403', 'Both enforced on the server', 'Includes object-level checks'],
      a: 'Authentication establishes who the caller is; authorisation decides what that caller may do. If the token is missing or expired I return 401. If it’s valid but the role isn’t allowed, 403. Authorisation has two parts that are easy to confuse: may this role perform this action, and may this user touch this particular object? The second is where cross-tenant bugs happen. Hiding a button in the UI is not authorisation; the server must check.', f: 'Where in a FastAPI app would you put each check?' },
    { q: 'What is the purpose of refresh-token rotation?', p: ['Each use issues a new token and cancels the old', 'Reuse of an old token reveals theft', 'Revoke the whole family', 'Still needs secure storage and transport'],
      a: 'Rotation limits how long a stolen refresh token is useful. Every refresh returns a new token and invalidates the previous one. If the old one shows up again, either the attacker or the real user is replaying it, so I revoke the whole chain and ask for a new sign-in. It requires storing token state on the server, usually as a hash, and a small grace period for network retries. It doesn’t replace secure cookies and TLS.', f: 'What happens when two browser tabs refresh at the same moment?' },
    { q: 'What should you mock in unit tests?', p: ['External boundaries: models, network, clock, repositories', 'Don’t mock the logic being tested', 'Prefer simple fakes', 'Add integration tests for the real edges'],
      a: 'I replace things that are slow, random or outside my control: model clients, HTTP services, the clock and sometimes the repository. I prefer a small fake with real behaviour, like an in-memory repository, to a mock with a list of expected calls. If I mock too much, the test only repeats the implementation and passes even when the system is broken. So I add integration tests with a real database for queries, constraints and transactions.', f: 'How do you test something that depends on the current time?' },
    { q: 'How would you prevent cross-tenant data exposure?', p: ['Tenant from the verified token, not the request', 'Central tenant filter in data access', 'Row-level security as a safety net', 'Adversarial tests with another tenant’s IDs', 'Caches, files and search indexes too'],
      a: 'The tenant always comes from the verified token or a server-side membership check, never from the request body. One data-access layer adds the tenant filter, so a developer can’t forget it, and row-level security in the database catches mistakes. Cache keys, file paths and search indexes need the tenant as well. Then I test like an attacker: sign in as tenant B, request tenant A’s IDs on every endpoint, and expect 404.', f: 'How would you find out whether it has already happened?' }
  ],
  project: { t: 'One STAR story', b: 'Prepare a story about a difficult bug, deployment issue or design decision. State your own role accurately, explain the alternatives, and say what you learned.', p: ['Situation: the system and what was at stake', 'Task: what you personally were responsible for', 'Action: what you did, and what you rejected', 'Result: what changed, and how you know', 'Lesson: what you do differently now'] },
  recall: [
    { q: 'Explain a secure access and refresh token lifecycle.', a: 'Sign in returns a short access token and a longer refresh token in an HttpOnly cookie. Each refresh rotates the refresh token. Reusing an old one revokes the family. Sign-out and password change revoke on the server.' },
    { q: 'Write a test matrix for a protected multi-tenant API.', a: 'Rows: no token, expired, wrong signature, viewer, editor, editor of another tenant. Columns: list, read, create, delete. Expect 401 for the first three, 403 where the role is not allowed, and 404 for another tenant’s objects.' },
    { q: 'Explain one project and one production failure in 90 seconds.', a: 'Purpose (10 s), request path (30 s), one decision and its trade-off (20 s), one failure: how you noticed, fixed and prevented it (30 s). Don’t quote numbers you didn’t measure.' }
  ] },

{ n: 7, title: 'System design and final exam', sub: 'The design frame, AI reliability, then 3 hours',
  goal: 'Reason, code, design and defend decisions under pressure. Read these lessons, then sit the exam.',
  learn: [
    { t: 'A frame for any design question', b: `Use the time on purpose. For 40 minutes:

- **5 min** requirements: who uses it, what must it do, size, latency, retention. Say your assumptions aloud.
- **5 min** API and data: endpoints, states, keys, ownership.
- **12 min** architecture: draw the main path end to end.
- **12 min** failure: limits, timeouts, retries, dead letters, security.
- **6 min** operations and trade-offs: metrics, bottlenecks, what you’d change at 10×.

Estimate roughly: 10,000 users × 3 uploads a day ≈ 30,000 jobs a day. Averaged over the day that is under 1 a second, so **bursts** decide the design.`,
      x: 'Drawing Kafka and Kubernetes before asking how many documents arrive.' },
    { t: 'The async job pattern', b: `Long work doesn’t belong in a request. Accept it, store it, queue it, answer 202, and let workers do it.

Save the job and the message together. If you write to the database and then fail to publish, the job is lost. An **outbox** table fixes that: insert both in one transaction, and a separate process publishes.

Queues usually deliver **at least once**, so every worker step must be safe to repeat.`,
      c: `client -> API -> object storage (PDF)
             \\-> DB: job + outbox (one transaction)
outbox -> queue -> workers: parse > chunk > extract > validate
                      | fails 5 times
                      v
                   dead-letter queue -> alert + replay
client <- GET /jobs/{id}   accepted > processing > succeeded | failed`,
      x: 'Sending the whole PDF through the queue. Send a reference to storage.' },
    { t: 'Timeouts, retries and dead letters', b: `- **Timeout** on every network call, shorter than the caller’s own.
- **Retry** only transient failures (timeouts, 429, 503), with exponential backoff and **jitter**, so clients don’t all return at once.
- **Retry budget**: three layers retrying three times each is up to 27 calls.
- **Circuit breaker**: after repeated failures, stop calling for a while.
- **Dead-letter queue**: a job that keeps failing leaves the main queue, keeps its error, and alerts someone.`,
      c: `delay = min(cap, base * 2 ** attempt)
sleep(random.uniform(0, delay))        # "full jitter"`,
      x: 'Retrying a 400 or a validation error. It will fail the same way every time.' },
    { t: 'Making LLM output reliable', b: `Treat a model like an unreliable external service that can also be confidently wrong.

- Ask for a **schema**, validate it, and allow one repair attempt.
- Add **deterministic checks**: do the line items add up? Is the date real?
- Keep **provenance**: the page and text each value came from.
- Save the **model and prompt version** with every result, so you can compare and re-run.
- Keep an **evaluation set** with known answers; run it before changing either.
- Send low-confidence results to a person.`,
      c: `{"field": "invoice_total", "value": "1240.00",
 "page": 3, "source_text": "Total due: 1,240.00",
 "model": "extractor-v4", "prompt": "invoice@12"}`,
      x: 'Trusting the confidence number the model gives itself without checking it against real results.' },
    { t: 'Running an incident', b: `Reduce harm first, explain later, and keep the evidence.

1. **Acknowledge** and say who is leading. Check dashboards and **recent changes**.
2. **Find the saturated part**: database, pool, queue, or a dependency.
3. **Reduce load** safely: limit admission, pause non-critical work.
4. **Protect** workers with deadlines and a circuit breaker.
5. **Roll back or fix**, then confirm p95, errors and queue age recover.

Afterwards, write a blameless review with actions that have owners.`,
      x: 'Adding workers while the database is at 90% CPU. More workers send it more queries.' }
  ],
  speak: [
    { q: 'How would you present one project in 90 seconds?', p: ['Purpose and users first', 'Main path, not a list of tools', 'Your own contribution', 'One decision and its trade-off', 'One failure and the fix'],
      a: 'I start with who it’s for and the problem. Then I follow one request through the system, naming only the parts that matter. I say clearly which part I built. Then one decision: what I chose, what I rejected and why. I finish with one failure, how we noticed it and what we changed. If I don’t have a measured number I say how I would measure it, rather than guess.', f: 'What would you change at 10 times the load?' },
    { q: 'Your model provider times out on 5% of calls. What do you do?', p: ['Check whether it’s our timeout, size or their service', 'Deadlines and limited retries with jitter', 'Circuit breaker and fallback', 'Tell users the state of the job', 'Make sure retries are idempotent'],
      a: 'First I look at which calls time out: long documents, one region, or everything. I set a deadline per call that suits its size, retry once or twice with jitter for transient errors, and open a circuit breaker if failures continue. Because it’s a background job, the user sees “processing”, not an error. A fallback model is an option if its quality is evaluated. Jobs that still fail go to a dead-letter queue with an alert, and can be replayed.', f: 'How do you stop retries doubling your cost?' },
    { q: 'How do you know an LLM feature is good enough to release?', p: ['A labelled evaluation set', 'Metrics per field, not one average', 'Compared with a baseline', 'Cost and latency too', 'Gradual rollout and monitoring'],
      a: 'I build an evaluation set from real, permitted documents with checked answers, including awkward ones. I measure precision and recall per field, because an average can hide that totals are often wrong. I compare against the current process and agree a threshold with the business for each field. Then I check cost and latency, release to a small group, sample the output for review, and re-run the evaluation whenever the model or prompt changes.', f: 'What do you do when the evaluation set and users disagree?' }
  ],
  project: { t: 'Full project defence', b: 'Prepare 8 to 10 minutes on one project: architecture, your contribution, one hard decision, one failure, tests, deployment, and what changes at 10× scale. Do not invent metrics.', p: ['Architecture in five boxes or fewer', 'What you personally built', 'The hardest decision and the option you rejected', 'A failure, and how it was detected', 'How it is tested and deployed', 'What breaks first at 10×'] },
  recall: [] }
];
