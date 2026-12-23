'use strict';
/* The Day 7 final exam: 180 minutes, 100 points. Code questions are marked by running tests (auto points);
   the rest is marked by the learner against a rubric after submitting. rubric: [points, what earns them]. */
const P = Object.fromEntries(require('./problems.js').map(p => [p.id, p]));
const code = [{
  id: 'exam-fresh', title: 'Fresh state', start: `def add_item(item, bucket=[]):
    bucket.append(item)
    return bucket
`, cases: [], checks: [['Each call starts fresh', 'add_item("a")\nassert add_item("b") == ["b"]'], ['A given bucket is used', 'assert add_item("c", ["x"])[-1] == "c"\nassert add_item("c", []) == ["c"]']],
  sol: `def add_item(item, bucket=None):
    if bucket is None:
        bucket = []
    bucket.append(item)
    return bucket
`
}, { ...P['lru-cache'], id: 'exam-lru' }, {
  id: 'exam-subarray', title: 'Longest subarray with sum k', start: `def longest_subarray(nums, k):
    pass
`, cases: [['longest_subarray([1, -1, 5, -2, 3], 3)', '4'], ['longest_subarray([-2, -1, 2, 1], 1)', '2'], ['longest_subarray([1, 2, 3], 7)', '0'], ['longest_subarray([], 0)', '0'], ['longest_subarray([0, 0, 0], 0)', '3'], ['longest_subarray([3], 3)', '1'], ['longest_subarray([1, 0, -1, 2, -2], 0)', '5']],
  checks: [['O(n): 200,000 numbers', `n = 200000
assert longest_subarray([1, -1] * (n // 2), 0) == n
assert longest_subarray([1] * n, n + 1) == 0`]],
  sol: `def longest_subarray(nums, k):
    first = {0: -1}                    # prefix sum -> earliest index
    total = best = 0
    for i, x in enumerate(nums):
        total += x
        if total - k in first:
            best = max(best, i - first[total - k])
        first.setdefault(total, i)     # keep only the earliest
    return best
`
}];
module.exports = {
  mins: 180, total: 100, code,
  rules: ['180 minutes, 100 points', 'Closed book: no notes, internet or AI assistant', 'State your assumptions', 'Partial credit for sound reasoning', 'Attempt every section before you submit'],
  sections: [
    { k: 'A', name: 'Python and concurrency', mins: 25, pts: 15 }, { k: 'B', name: 'DSA coding', mins: 45, pts: 25 },
    { k: 'C', name: 'API, SQL and security', mins: 35, pts: 20 }, { k: 'D', name: 'System design', mins: 40, pts: 25 },
    { k: 'E', name: 'Project defence and incident response', mins: 25, pts: 15 }],
  qs: [
    { id: 'A1', s: 'A', pts: 5, title: 'Predict the output, then fix it',
      ask: '```\ndef add_item(item, bucket=[]):\n    bucket.append(item)\n    return bucket\n\nprint(add_item(\'a\'))\nprint(add_item(\'b\'))\nprint(add_item(\'c\', []))\nprint(add_item(\'d\'))\n```\n\nWrite the four printed lines, explain why, and rewrite the function so each call starts with fresh state.',
      predict: ["['a']", "['a', 'b']", "['c']", "['a', 'b', 'd']"], predictPts: 2, code: 'exam-fresh', codePts: 2, text: 'Why does this happen?',
      rubric: [[1, 'Explains that the default list is created once, when the function is defined, and then reused']],
      guide: 'Output: `[\'a\']`, `[\'a\', \'b\']`, `[\'c\']`, `[\'a\', \'b\', \'d\']`. The third call passes its own list, so the shared one is untouched until the fourth. Fix: default to `None` and create the list inside.' },
    { id: 'A2', s: 'A', pts: 5, title: 'Blocking calls in an async endpoint',
      ask: 'A FastAPI `async def` endpoint calls `requests.get()` three times, one after another. Each request typically takes 400 ms. Explain the latency and the event-loop risk. Propose a safer concurrent design with a timeout, bounded concurrency and failure handling.',
      text: 'Your answer', rubric: [[1, 'About 1.2 s in total, before other overhead'], [1, 'Blocking calls hold the event-loop thread and delay unrelated requests'], [1, 'Async client with gather or a TaskGroup'], [1, 'Timeout per call, total deadline and a concurrency limit'], [1, 'States partial-failure behaviour, and does not retry without limit']],
      guide: 'Sequential calls add up to about 1.2 s, and `requests` blocks the loop for all of it. Use `httpx.AsyncClient`, run the calls together, set per-call timeouts and an overall deadline, cap concurrency with a semaphore, and say whether one failure fails the request.' },
    { id: 'A3', s: 'A', pts: 5, title: 'Pick the tool',
      ask: 'Choose threading, multiprocessing or asyncio for each, and explain the trade-offs:\n\n- 500 outbound HTTP calls\n- CPU-heavy image transformations in Python\n- waiting on a synchronous third-party library that can’t be replaced',
      text: 'Your answer', rubric: [[1, '500 HTTP calls: asyncio with an async client'], [1, 'CPU-heavy Python: a process pool'], [1, 'Synchronous library: threads or an executor'], [1, 'Mentions process costs: serialisation, memory and startup'], [1, 'Bounds the worker count or concurrency, and adds timeouts']],
      guide: 'asyncio for many waiting calls; processes for CPU work if the gain outweighs sending data between them; a bounded thread pool for a blocking library.' },
    { id: 'B1', s: 'B', pts: 15, title: 'LRU cache', mins: 30,
      ask: 'Implement `LRUCache(capacity)` with `get(key)` and `put(key, value)` in O(1) average time. Capacity is positive. `get` returns -1 when absent. Updating a key refreshes it. When full, evict the least recently used key. Don’t use an existing LRU library. Then explain your invariants and edge cases.',
      code: 'exam-lru', codePts: 11, text: 'Invariants, complexity and edge cases',
      rubric: [[1, 'Explains why it needs both a map and a doubly linked list'], [1, 'States the ordering invariant: most recent to least recent'], [1, 'O(1) average time, O(capacity) space'], [1, 'Names edge cases: capacity 1, updating a key, a missing key, eviction order']],
      guide: 'A hash map from key to node, plus a doubly linked list from most to least recent. `get` moves the node to the front. `put` updates and moves, or inserts and then removes the tail when over capacity.' },
    { id: 'B2', s: 'B', pts: 10, title: 'Longest subarray with sum k', mins: 15,
      ask: 'Return the length of the longest **contiguous** subarray whose sum is `k`, or 0. Numbers may be negative. Aim for O(n) average time, and explain why a sliding window isn’t valid in general.',
      code: 'exam-subarray', codePts: 7, text: 'Why not a sliding window? What is the complexity?',
      rubric: [[1, 'Negative numbers mean a longer window can have a smaller sum'], [1, 'Stores only the earliest index for each prefix sum'], [1, 'O(n) average time and O(n) space']],
      guide: 'Keep prefix sums and the earliest index of each, starting with `{0: -1}`. At index i with prefix p, if `p - k` was seen, the length is `i - first[p - k]`.' },
    { id: 'C1', s: 'C', pts: 6, title: 'Idempotent job creation',
      ask: 'An endpoint creates a document-processing job. Clients may retry after a timeout, and two retries can arrive at the same time. Design the idempotency behaviour, the persistence constraints and the response. Explain the race in a simple check-then-insert version.',
      text: 'Your answer', rubric: [[1, 'Idempotency key scoped to the tenant or caller, and the operation'], [1, 'Stores a request fingerprint and the job or result'], [1, 'Unique constraint in the database'], [1, 'Key and job created atomically, or with an outbox'], [1, 'Duplicates get the same job; same key with a different body is rejected'], [1, 'Explains the race: both requests see nothing, then both insert']],
      guide: 'Require a key scoped to the authenticated tenant and operation. Save key, fingerprint and job in one transaction under a unique constraint. Return a stable job ID, usually with 202. A check alone fails because both requests can look before either writes.' },
    { id: 'C2', s: 'C', pts: 7, title: 'Latest order per customer',
      ask: 'Table `orders(id, customer_id, created_at, amount, status)`. Write SQL to return the latest order per customer, including ties when two orders share the latest time. Return `customer_id`, `id`, `created_at`, and skip rows without a customer. Then propose an index and explain its trade-offs.',
      sql: 'sql-latest-ties', codePts: 4, text: 'Your index and its trade-offs',
      rubric: [[1, 'Index on (customer_id, created_at)'], [1, 'Costs storage and slows writes'], [1, 'Mentions a covering index, NULL times, or checking the query plan']],
      guide: 'Use `RANK()` partitioned by customer, or join to each customer’s `MAX(created_at)`. An index on `(customer_id, created_at)` supports both. Including more columns can avoid table reads, at the cost of space and write work.' },
    { id: 'C3', s: 'C', pts: 7, title: 'The tenant_id flaw',
      ask: 'A multi-tenant FastAPI endpoint accepts `tenant_id` in the JSON body and uses it directly in a database filter. Identify the security flaw and propose a layered fix, including testing.',
      text: 'Your answer', rubric: [[1, 'Names it: broken access control, insecure direct object reference or cross-tenant exposure'], [1, 'Tenant comes from verified claims or server-side membership'], [1, 'Checks authorisation on the object, not only the role'], [1, 'Central tenant filter in data access'], [1, 'Row-level security or limited database access as a second layer'], [1, 'Tests that request another tenant’s IDs'], [1, 'Avoids logging sensitive payloads, or audits past access']],
      guide: 'Trusting a tenant ID from the body lets any user read another tenant’s data. Take it from the verified identity, check the object, filter in one place, add row-level security, and test with another tenant’s IDs.' },
    { id: 'D1', s: 'D', pts: 25, title: 'Document-intelligence API', mins: 40,
      ask: 'Design an API that accepts large PDFs, extracts structured fields with an LLM, compares two technical documents and serves results. Assume 10,000 users, bursts of uploads, occasional model timeouts and sensitive business data. You may use FastAPI, a relational database, MongoDB, Redis, a queue, and a local or hosted model.',
      parts: ['Requirements and assumptions (3)', 'API contracts, job states, data model, idempotency (4)', 'Architecture and end-to-end flow (5)', 'Backpressure, limits, retries, timeouts, dead letters (4)', 'LLM validation, evaluation, versioning (3)', 'Security, tenant isolation, secrets, sensitive data (3)', 'Observability, bottlenecks, trade-offs (3)'],
      rubric: [[1, 'Separates upload, processing, comparison and result retrieval'], [1, 'States latency, availability and size assumptions'], [1, 'States data-retention assumptions'],
        [1, 'Job endpoints with a job ID and 202'], [1, 'State machine: accepted, processing, succeeded, failed'], [1, 'Data model with tenant ownership and result versions'], [1, 'Idempotency key'],
        [1, 'API validates and stores metadata'], [1, 'File goes to object storage, not through the queue'], [1, 'Durable queue between API and workers'], [1, 'Worker stages: parse, chunk, extract, compare'], [1, 'Client polls or is notified'],
        [1, 'Bounded queue and worker concurrency'], [1, 'A timeout for each stage'], [1, 'Retries only transient errors, with backoff and jitter'], [1, 'Dead-letter queue, poison jobs and safe-to-repeat steps'],
        [1, 'Schema validation and deterministic checks'], [1, 'Evaluation set with quality metrics'], [1, 'Prompt and model versions, source provenance, untrusted document text'],
        [1, 'Authentication, authorisation and tenant isolation'], [1, 'Encryption, access-controlled storage and managed secrets'], [1, 'Retention and deletion rules; no unrestricted tools for the model'],
        [1, 'Queue age, stage latency, p95/p99 and error rate'], [1, 'Tracing with correlation IDs, and model quality metrics'], [1, 'Names the likely bottleneck and at least one trade-off']],
      guide: 'A strong path: the API validates, stores the file and metadata, and records the job with an outbox message in one transaction. Workers parse, chunk, extract, validate and compare. Results are saved with their versions and sources. Clients poll a job endpoint. Every queue is bounded and every step can be repeated.' },
    { id: 'E1', s: 'E', pts: 8, title: 'Project defence', mins: 10,
      ask: 'Choose one real project. In 8 to 10 minutes explain the architecture, your personal contribution, one hard technical decision, one failure mode, tests, deployment, and what you would change at 10× scale. Speak it aloud, then write the key points. Do not invent metrics.',
      text: 'Key points of what you said', rubric: [[1, 'Clear purpose and users'], [1, 'Architecture and main flow, not a list of technologies'], [1, 'Separates your work from the team’s'], [1, 'A hard decision, with the alternative you rejected'], [1, 'A real failure mode and how it is handled'], [1, 'Tests and deployment'], [1, 'Realistic changes at 10× scale'], [1, 'Honest: no invented numbers, and says how to measure']],
      guide: 'Strong answers are specific and truthful, give reasons for decisions, and discuss alternatives. A list of technologies without reasons doesn’t earn full marks.' },
    { id: 'E2', s: 'E', pts: 7, title: 'Production incident',
      ask: 'p95 API latency rises from 250 ms to 4 seconds, database CPU is 90%, queue depth is growing and model calls occasionally time out. Give your first five actions in order, what evidence each one gathers, and how you reduce impact without hiding the root cause.',
      text: 'Your five actions, in order', rubric: [[1, 'Acknowledges first; checks dashboards, traces and recent changes'], [1, 'Inspects active queries, locks, the pool and query plans'], [1, 'Reduces load safely: admission control, limits, or pausing non-critical work'], [1, 'Checks queue age and model timeouts; adds deadlines or circuit breaking'], [1, 'Rolls back or applies a targeted fix, then verifies the trends'], [1, 'Says what evidence each action gives'], [1, 'Communicates impact, keeps evidence, and doesn’t blindly add workers']],
      guide: '1. Acknowledge, check dashboards and recent changes. 2. Look at active queries, locks, the pool and plans. 3. Reduce load safely. 4. Check queue age and timeouts, and protect workers. 5. Apply a targeted fix or roll back, and verify.' }
  ],
  bands: [[90, 'Strong performance', 'Your reasoning is precise and your trade-offs are explicit.'], [80, 'Good interview foundation', 'A few gaps remain. Fix them while they are fresh.'], [70, 'Mixed readiness', 'Review your weak areas before senior interviews.'], [60, 'Important gaps', 'Some coding or engineering fundamentals need work.'], [0, 'Rebuild the base', 'Go through the week again, then retake after targeted practice.']],
  retake: [[85, 'Ask someone to challenge your assumptions, and to add a failure scenario to your design defence.'], [70, 'Redo the questions you lost points on under timed conditions, and explain the system design aloud.'], [0, 'Review the days below, then retake the exam after 3 to 5 focused sessions.']],
  // which day to revisit when a question scores low
  days: { A1: 1, A2: 3, A3: 3, B1: 5, B2: 3, C1: 4, C2: 5, C3: 6, D1: 7, E1: 7, E2: 7 }
};
