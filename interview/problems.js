'use strict';
/* Python problems. Each has:
   cases:  [expression, expected] compared as Python values
   checks: [name, python code] for behaviour that needs several steps (may use await)
   prep:   helper code that runs before the tests (after the learner's code)
   bonus:  not needed to finish the day */
const NODE = `class Node:
    def __init__(self, val, next=None):
        self.val, self.next = val, next
`;
const NODE_PREP = `
def _L(*xs):
    head = None
    for x in reversed(xs):
        head = Node(x, head)
    return head
def _P(n, cap=50):
    out = []
    while n and len(out) < cap:
        out.append(n.val); n = n.next
    return out
`;
module.exports = [
{ id: 'two-sum', day: 1, title: 'Two Sum', level: 'Easy', mins: 12, tags: ['hash map'],
  ask: 'Return the **indices** of the two numbers that add up to `target`, smaller index first. Return `[]` if there is no such pair. Each element can be used once.',
  ex: 'two_sum([2, 7, 11, 15], 9)  ->  [0, 1]',
  start: `def two_sum(nums, target):
    # your code here
    pass
`,
  cases: [['two_sum([2, 7, 11, 15], 9)', '[0, 1]'], ['two_sum([3, 3], 6)', '[0, 1]'], ['two_sum([3, 2, 4], 6)', '[1, 2]'], ['two_sum([1, 2, 3], 100)', '[]'], ['two_sum([-4, 8, 4, 0], 0)', '[0, 2]'], ['two_sum([], 1)', '[]']],
  checks: [['Fast enough on 200,000 numbers', `n = 200000
assert two_sum(list(range(n)), 2 * n - 3) == [n - 2, n - 1]`]],
  hints: ['For each number, what other number would you need?', 'Remember numbers you have passed, with their index, in a dictionary.', 'Look for the partner **before** you store the current number.'],
  sol: `def two_sum(nums, target):
    seen = {}                          # value -> index
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []
`, why: 'One pass. Every earlier number is in `seen`, so when the second number of a pair arrives, the first is found in O(1).', big: 'O(n) average time, O(n) space. Brute force is O(n²) time, O(1) space.' },
{ id: 'anagram', day: 1, title: 'Valid Anagram', level: 'Easy', mins: 10, tags: ['counting'],
  ask: 'Return `True` if `t` uses exactly the same characters as `s`, the same number of times.',
  ex: 'is_anagram("listen", "silent")  ->  True',
  start: `def is_anagram(s, t):
    pass
`,
  cases: [['is_anagram("listen", "silent")', 'True'], ['is_anagram("rat", "car")', 'False'], ['is_anagram("aab", "abb")', 'False'], ['is_anagram("", "")', 'True'], ['is_anagram("a", "aa")', 'False'], ['is_anagram("ñoño", "ooññ")', 'True']],
  checks: [], hints: ['Different lengths can never be anagrams.', 'Count characters going up for `s` and down for `t`.'],
  sol: `def is_anagram(s, t):
    if len(s) != len(t):
        return False
    counts = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1
    for ch in t:
        if counts.get(ch, 0) == 0:
            return False
        counts[ch] -= 1
    return True
`, why: 'With equal lengths, if every character of `t` can be matched to an unused one in `s`, nothing is left over. `Counter(s) == Counter(t)` is the short version.', big: 'O(n) time, O(k) space for k distinct characters.' },
{ id: 'fix-default', day: 1, title: 'Fix the shared cart', level: 'Easy', mins: 8, tags: ['debugging', 'mutability'],
  ask: 'This function leaks items between customers. Fix it so that:\n\n- a call without a cart starts empty\n- a cart that is passed in is **not** changed\n- the returned cart contains the new item',
  ex: 'add_item("pen"); add_item("ink")  ->  ["ink"]',
  start: `def add_item(item, cart=[]):
    cart.append(item)
    return cart
`,
  cases: [], checks: [['Calls do not share state', `add_item("pen")
assert add_item("ink") == ["ink"], f'got {add_item("ink")}'`], ['Uses the cart you pass in', `assert add_item("b", ["a"]) == ["a", "b"]`], ['Does not change the caller’s list', `mine = ["a"]
add_item("b", mine)
assert mine == ["a"], f"your function changed the caller's list to {mine}"`], ['An empty cart also stays unchanged', `mine = []
assert add_item("x", mine) == ["x"]
assert mine == []`]],
  hints: ['When does Python evaluate a default value?', 'Build a new list instead of appending to the one you were given.'],
  sol: `def add_item(item, cart=None):
    base = [] if cart is None else cart
    return [*base, item]               # a new list every time
`, why: 'The default is `None`, so there is no shared list, and building a new list means the caller’s data is never touched.', big: 'O(n) time and space for a cart of n items, because it is copied.' },
{ id: 'merge-config', day: 1, title: 'Merge settings safely', level: 'Medium', mins: 15, tags: ['copying', 'recursion'], extra: true,
  ask: 'Merge `override` into `base` and return a new dict. Nested dicts are merged key by key; any other value replaces the old one. Neither input may change, now or when the result is edited later.',
  ex: 'merge({"db": {"host": "a", "port": 1}}, {"db": {"port": 2}})\n  ->  {"db": {"host": "a", "port": 2}}',
  start: `def merge(base, override):
    pass
`,
  cases: [['merge({"db": {"host": "a", "port": 1}}, {"db": {"port": 2}})', '{"db": {"host": "a", "port": 2}}'], ['merge({"a": 1}, {})', '{"a": 1}'], ['merge({"a": {"b": 1}}, {"a": 5})', '{"a": 5}'], ['merge({"tags": [1]}, {"tags": [2, 3]})', '{"tags": [2, 3]}']],
  checks: [['Inputs stay unchanged', `b, o = {"x": {"y": 1}}, {"x": {"z": 2}}
merge(b, o)
assert b == {"x": {"y": 1}} and o == {"x": {"z": 2}}`], ['Editing the result does not reach the inputs', `b, o = {"x": {"y": [1]}}, {"q": {"r": [2]}}
m = merge(b, o)
m["x"]["y"].append(9); m["q"]["r"].append(9)
assert b == {"x": {"y": [1]}}, "the base was changed"
assert o == {"q": {"r": [2]}}, "the override was changed"`]],
  hints: ['Start from a deep copy of `base`.', 'If both sides are dicts, call yourself.', 'Deep copy values taken from `override` too.'],
  sol: `import copy

def merge(base, override):
    out = copy.deepcopy(base)
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(out.get(key), dict):
            out[key] = merge(out[key], value)
        else:
            out[key] = copy.deepcopy(value)
    return out
`, why: 'Deep copies on both sides guarantee that nothing in the result is shared with the inputs.', big: 'Roughly O(total size × depth), because nested parts are copied again at each level. Usually fine for settings.' },
{ id: 'remove-dupes', day: 1, title: 'Remove duplicates in place', level: 'Easy', mins: 12, tags: ['two pointers'], bonus: true,
  ask: '`nums` is sorted. Move the unique values to the front **in place** and return how many there are. Use O(1) extra space.',
  ex: 'nums = [1, 1, 2]; dedupe(nums)  ->  2, and nums starts [1, 2]',
  start: `def dedupe(nums):
    pass
`,
  cases: [], checks: [['[1, 1, 2]', `a = [1, 1, 2]
assert dedupe(a) == 2 and a[:2] == [1, 2], a`], ['Longer run of repeats', `a = [0, 0, 1, 1, 1, 2, 3, 3]
assert dedupe(a) == 4 and a[:4] == [0, 1, 2, 3], a`], ['Empty and single', `assert dedupe([]) == 0
assert dedupe([5]) == 1`], ['All the same', `a = [7] * 5
assert dedupe(a) == 1 and a[0] == 7`]],
  hints: ['One pointer reads every item, another marks where to write.', 'Write only when the value differs from the last one written.'],
  sol: `def dedupe(nums):
    write = 0
    for x in nums:
        if write == 0 or x != nums[write - 1]:
            nums[write] = x
            write += 1
    return write
`, why: 'Invariant: `nums[:write]` holds the unique values seen so far, in order. `write` never overtakes the reader.', big: 'O(n) time, O(1) extra space.' },

{ id: 'reverse-list', day: 2, title: 'Reverse a linked list', level: 'Easy', mins: 12, tags: ['linked list'],
  ask: 'Reverse the list and return the new head. Do it by changing pointers, with a loop.',
  ex: '1 -> 2 -> 3   becomes   3 -> 2 -> 1',
  start: NODE + `
def reverse(head):
    pass
`, prep: NODE_PREP,
  cases: [['_P(reverse(_L(1, 2, 3)))', '[3, 2, 1]'], ['_P(reverse(_L(1, 2)))', '[2, 1]'], ['_P(reverse(_L(9)))', '[9]'], ['reverse(None)', 'None']],
  checks: [['Handles 50,000 nodes (no deep recursion)', `r = reverse(_L(*range(50000)))
assert r.val == 49999`], ['Reuses the same nodes', `h = _L(1, 2); second = h.next
assert reverse(h) is second`]],
  hints: ['What do you lose when you overwrite `node.next`?', 'Keep three names: prev, cur, nxt.', 'Return prev.'],
  sol: NODE + `
def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next                 # save before overwriting
        cur.next = prev
        prev, cur = cur, nxt
    return prev
`, why: 'Invariant: `prev` heads the reversed part, `cur` heads the rest. When `cur` is None, everything has moved across.', big: 'O(n) time, O(1) space. The recursive version uses O(n) stack.' },
{ id: 'merge-lists', day: 2, title: 'Merge two sorted lists', level: 'Easy', mins: 15, tags: ['linked list', 'dummy node'],
  ask: 'Merge two sorted linked lists into one sorted list, reusing the nodes. Either may be empty.',
  ex: '1 -> 3   and   2 -> 4   become   1 -> 2 -> 3 -> 4',
  start: NODE + `
def merge_lists(a, b):
    pass
`, prep: NODE_PREP,
  cases: [['_P(merge_lists(_L(1, 3), _L(2, 4)))', '[1, 2, 3, 4]'], ['_P(merge_lists(_L(1, 1), _L(1)))', '[1, 1, 1]'], ['_P(merge_lists(None, _L(5, 6)))', '[5, 6]'], ['merge_lists(None, None)', 'None'], ['_P(merge_lists(_L(7), _L(1, 2, 3)))', '[1, 2, 3, 7]']],
  checks: [['Works on long lists', `r = merge_lists(_L(*range(0, 20000, 2)), _L(*range(1, 20000, 2)))
n = 0
while r: assert r.val == n; n += 1; r = r.next
assert n == 20000`]],
  hints: ['A dummy node means the first node is not a special case.', 'When one list runs out, attach the rest of the other.'],
  sol: NODE + `
def merge_lists(a, b):
    dummy = tail = Node(0)
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next
`, why: '`tail` is always the last merged node. Using `<=` keeps the merge stable.', big: 'O(n + m) time, O(1) space.' },
{ id: 'retry', day: 2, title: 'A retry decorator', level: 'Medium', mins: 20, tags: ['decorators', 'closures'],
  ask: 'Write `retry(times, on)`. The decorated function is called up to `times` times in total. Only exceptions of type `on` are retried; anything else is raised at once. If every attempt fails, raise the last exception. Keep the function’s name.',
  ex: '@retry(times=3, on=TimeoutError)\ndef call_model(): ...',
  start: `import functools

def retry(times, on):
    def decorate(fn):
        # return a wrapper
        return fn
    return decorate
`,
  cases: [], checks: [['Succeeds on the third attempt', `n = []
@retry(times=3, on=TimeoutError)
def f(x, *, y):
    n.append(1)
    if len(n) < 3: raise TimeoutError("slow")
    return x + y
assert f(1, y=2) == 3
assert len(n) == 3, f"called {len(n)} times"`], ['Gives up with the last error', `n = []
@retry(times=2, on=TimeoutError)
def f():
    n.append(1); raise TimeoutError(f"try {len(n)}")
try: f()
except TimeoutError as e: assert str(e) == "try 2", e
else: raise AssertionError("it should raise after 2 attempts")
assert len(n) == 2, f"called {len(n)} times"`], ['Does not retry other errors', `n = []
@retry(times=5, on=TimeoutError)
def f():
    n.append(1); raise ValueError("bad input")
try: f()
except ValueError: pass
assert len(n) == 1, f"called {len(n)} times for a ValueError"`], ['Keeps the function name', `@retry(times=1, on=Exception)
def call_model(): "Calls the model."
assert call_model.__name__ == "call_model"
assert call_model.__doc__ == "Calls the model."`]],
  hints: ['Three levels: options, function, call.', 'Use `functools.wraps(fn)` on the wrapper.', 'On the last attempt, let the exception through.'],
  sol: `import functools

def retry(times, on):
    def decorate(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except on:
                    if attempt == times:
                        raise          # keeps the traceback
        return wrapper
    return decorate
`, why: 'A real one would also wait between attempts, with backoff and jitter, and be used only on calls that are safe to repeat.', big: 'At most `times` calls.' },
{ id: 'batched', day: 2, title: 'Batch a stream', level: 'Easy', mins: 12, tags: ['generators'],
  ask: 'Write a **generator** that yields lists of up to `size` items from any iterable, including an endless one. The last batch may be shorter.',
  ex: 'list(batched(range(5), 2))  ->  [[0, 1], [2, 3], [4]]',
  start: `def batched(items, size):
    pass
`,
  cases: [['list(batched(range(5), 2))', '[[0, 1], [2, 3], [4]]'], ['list(batched([], 3))', '[]'], ['list(batched("abcd", 2))', '[["a", "b"], ["c", "d"]]'], ['list(batched([1], 10))', '[[1]]']],
  checks: [['Is lazy: works on an endless stream', `import itertools
g = batched(itertools.count(), 3)
assert next(g) == [0, 1, 2]
assert next(g) == [3, 4, 5]`], ['Batches are separate lists', `a = list(batched(range(4), 2))
a[0].append(99)
assert a[1] == [2, 3]`]],
  hints: ['You can’t use `len()` or slicing on every iterable.', 'Collect into a list, yield it when full, and start a **new** list.', 'Don’t forget what is left at the end.'],
  sol: `def batched(items, size):
    batch = []
    for item in items:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []                 # new list, not .clear()
    if batch:
        yield batch
`, why: 'Only one batch is in memory at a time. `.clear()` would empty the list you have already given to the caller.', big: 'O(n) time in total, O(size) memory.' },
{ id: 'list-cycle', day: 2, title: 'Linked-list cycle', level: 'Easy', mins: 10, tags: ['linked list', 'two pointers'], bonus: true,
  ask: 'Return `True` if the list loops back on itself. Use O(1) extra space.',
  ex: '1 -> 2 -> 3 -> back to 2   gives   True',
  start: NODE + `
def has_cycle(head):
    pass
`, prep: NODE_PREP,
  cases: [['has_cycle(None)', 'False'], ['has_cycle(_L(1))', 'False'], ['has_cycle(_L(1, 2, 3, 4))', 'False']],
  checks: [['Loop to the middle', `h = _L(1, 2, 3); h.next.next.next = h.next
assert has_cycle(h) is True`], ['A node pointing at itself', `h = _L(1); h.next = h
assert has_cycle(h) is True`]],
  hints: ['Two runners at different speeds on a circular track.', 'Check `fast` and `fast.next` before moving two steps.'],
  sol: NODE + `
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False
`, why: 'Inside a cycle the gap closes by one step each turn, so they must meet. Without a cycle, `fast` reaches the end.', big: 'O(n) time, O(1) space. A set of visited nodes would use O(n) space.' },

{ id: 'longest-substring', day: 3, title: 'Longest substring without repeats', level: 'Medium', mins: 20, tags: ['sliding window'],
  ask: 'Return the length of the longest run of characters in `s` with no repeated character.',
  ex: 'longest("abcabcbb")  ->  3',
  start: `def longest(s):
    pass
`,
  cases: [['longest("abcabcbb")', '3'], ['longest("bbbbb")', '1'], ['longest("pwwkew")', '3'], ['longest("")', '0'], ['longest("abba")', '2'], ['longest("dvdf")', '3'], ['longest(" a b")', '3']],
  checks: [['Fast enough on 300,000 characters', `assert longest("abcdefghij" * 30000) == 10`]],
  hints: ['Keep a window with no repeats. When a repeat arrives, where should the window start?', 'Remember the last index of each character.', 'The start only ever moves forward. Test "abba".'],
  sol: `def longest(s):
    last = {}                          # character -> last index
    start = best = 0
    for i, ch in enumerate(s):
        if last.get(ch, -1) >= start:  # repeat is inside the window
            start = last[ch] + 1
        last[ch] = i
        best = max(best, i - start + 1)
    return best
`, why: 'The `>= start` check matters: in "abba", the last `a` is outside the window and must not pull the start backwards.', big: 'O(n) time, O(min(n, alphabet)) space.' },
{ id: 'binary-search', day: 3, title: 'Binary search', level: 'Easy', mins: 10, tags: ['search'],
  ask: 'Return the index of `target` in the sorted list, or -1. Write the loop yourself.',
  ex: 'search([1, 3, 5, 7], 5)  ->  2',
  start: `def search(nums, target):
    pass
`,
  cases: [['search([1, 3, 5, 7], 5)', '2'], ['search([1, 3, 5, 7], 1)', '0'], ['search([1, 3, 5, 7], 7)', '3'], ['search([1, 3, 5, 7], 4)', '-1'], ['search([], 1)', '-1'], ['search([2], 2)', '0'], ['search([1, 3], 9)', '-1']],
  checks: [['Uses few comparisons', `class Spy(list):
    reads = 0
    def __getitem__(self, i):
        Spy.reads += 1
        return list.__getitem__(self, i)
    def __iter__(self): raise AssertionError("don't loop over every item")
    def index(self, *a): raise AssertionError("write the search yourself")
assert search(Spy(range(1000000)), 777777) == 777777
assert Spy.reads <= 70, f"read {Spy.reads} items"`]],
  hints: ['Decide whether `hi` is included in the range, and stay consistent.', 'With both ends included, loop while `lo <= hi`.', 'Always move past `mid`, or the loop may never end.'],
  sol: `def search(nums, target):
    lo, hi = 0, len(nums) - 1          # both ends included
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
`, why: 'Invariant: if the target exists, it is between `lo` and `hi`. Each step shrinks that range, so the loop ends.', big: 'O(log n) time, O(1) space.' },
{ id: 'fan-out', day: 3, title: 'Safe concurrent fan-out', level: 'Hard', mins: 30, tags: ['asyncio'],
  ask: '`calls` is a list of functions that each return a coroutine. Run them concurrently with:\n\n- at most `limit` running at once\n- a `timeout` in seconds for each call\n- one failure must not stop the others\n\nReturn a list in the **original order**: `("ok", value)` or `("error", ExceptionClassName)`.',
  ex: 'await fan_out([svc_a, svc_b], limit=2, timeout=0.5)\n  ->  [("ok", 1), ("error", "TimeoutError")]',
  start: `import asyncio

async def fan_out(calls, limit, timeout):
    pass
`, prep: `
import asyncio as _a
def _svc(value, delay=0.01, fail=None):
    async def run():
        await _a.sleep(delay)
        if fail: raise fail
        return value
    return run
`,
  cases: [], checks: [['Results keep their order', `r = await fan_out([_svc(1, .04), _svc(2, .01), _svc(3, .02)], limit=3, timeout=1)
assert r == [("ok", 1), ("ok", 2), ("ok", 3)], r`], ['Runs concurrently', `import time
t = time.perf_counter()
await fan_out([_svc(i, .1) for i in range(5)], limit=5, timeout=1)
took = time.perf_counter() - t
assert took < 0.35, f"took {took:.2f}s; one after another would be 0.5s"`], ['Never exceeds the limit', `now = peak = 0
def tracked():
    async def run():
        global now, peak
        now += 1; peak = max(peak, now)
        await _a.sleep(.01); now -= 1
    return run
await fan_out([tracked() for _ in range(12)], limit=3, timeout=1)
assert peak == 3, f"{peak} ran at once"`], ['A failure is reported, not raised', `r = await fan_out([_svc(1), _svc(0, fail=ValueError("no")), _svc(3)], limit=2, timeout=1)
assert r == [("ok", 1), ("error", "ValueError"), ("ok", 3)], r`], ['A slow call times out alone', `r = await fan_out([_svc(1, 5), _svc(2)], limit=2, timeout=.05)
assert r == [("error", "TimeoutError"), ("ok", 2)], r`], ['Waiting for a slot does not use up the timeout', `r = await fan_out([_svc(i, .06) for i in range(4)], limit=1, timeout=.15)
assert [x[0] for x in r] == ["ok"] * 4, r`]],
  hints: ['Write a helper that runs **one** call and always returns a tuple.', '`asyncio.Semaphore(limit)` with `async with`.', 'Put `asyncio.wait_for(call(), timeout)` **inside** the semaphore.', '`gather` keeps the order.'],
  sol: `import asyncio

async def fan_out(calls, limit, timeout):
    sem = asyncio.Semaphore(limit)

    async def one(call):
        async with sem:
            try:
                return "ok", await asyncio.wait_for(call(), timeout)
            except Exception as e:     # not CancelledError
                return "error", type(e).__name__

    return await asyncio.gather(*(one(c) for c in calls))
`, why: 'The semaphore wraps the timeout, so time spent waiting for a slot isn’t counted. `CancelledError` is not an `Exception`, so cancelling the whole job still works.', big: 'About ceil(n / limit) rounds of the slowest calls.' },
{ id: 'drop-oldest', day: 3, title: 'Frame queue that drops the oldest', level: 'Medium', mins: 15, tags: ['backpressure'], extra: true,
  ask: 'A camera is faster than the model. Build `FrameQueue(maxsize)` with:\n\n- `put(frame)`: never blocks. If full, drop the **oldest** frame.\n- `get()`: return the oldest remaining frame, or `None` if empty.\n- `dropped`: how many frames were dropped.',
  ex: 'q = FrameQueue(2); put 1, 2, 3  ->  get() is 2, dropped is 1',
  start: `class FrameQueue:
    def __init__(self, maxsize):
        pass

    def put(self, frame):
        pass

    def get(self):
        pass
`,
  cases: [], checks: [['Keeps the newest frames', `q = FrameQueue(2)
for f in (1, 2, 3): q.put(f)
assert q.get() == 2
assert q.get() == 3
assert q.dropped == 1, q.dropped`], ['Empty queue gives None', `q = FrameQueue(3)
assert q.get() is None
q.put("a"); assert q.get() == "a" and q.get() is None
assert q.dropped == 0`], ['Stays bounded and fast', `q = FrameQueue(100)
for i in range(200000): q.put(i)
assert q.dropped == 199900
assert q.get() == 199900`]],
  hints: ['`collections.deque` removes from both ends in O(1).', '`list.pop(0)` is O(n).'],
  sol: `from collections import deque

class FrameQueue:
    def __init__(self, maxsize):
        self.items, self.maxsize, self.dropped = deque(), maxsize, 0

    def put(self, frame):
        if len(self.items) == self.maxsize:
            self.items.popleft()
            self.dropped += 1
        self.items.append(frame)

    def get(self):
        return self.items.popleft() if self.items else None
`, why: 'Memory is bounded and the model always sees recent frames. `dropped` is the metric you alert on. With threads, add a lock.', big: 'O(1) for each operation, O(maxsize) memory.' },

{ id: 'group-anagrams', day: 4, title: 'Group anagrams', level: 'Medium', mins: 15, tags: ['hash map'],
  ask: 'Group words that are anagrams of each other. The order of groups and of words inside them doesn’t matter.',
  ex: 'group(["eat", "tea", "tan", "ate", "nat", "bat"])\n  ->  [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]',
  start: `def group(words):
    pass
`, prep: `
def _n(gs): return sorted(sorted(g) for g in gs)
`,
  cases: [['_n(group(["eat", "tea", "tan", "ate", "nat", "bat"]))', '[["ate", "eat", "tea"], ["bat"], ["nat", "tan"]]'], ['_n(group([""]))', '[[""]]'], ['_n(group([]))', '[]'], ['_n(group(["ab", "ba", "ab"]))', '[["ab", "ab", "ba"]]']],
  checks: [], hints: ['What is identical for all anagrams of a word?', 'Use the sorted letters as a dictionary key.'],
  sol: `from collections import defaultdict

def group(words):
    groups = defaultdict(list)
    for w in words:
        groups["".join(sorted(w))].append(w)
    return list(groups.values())
`, why: 'Sorted letters give every anagram the same key. For long words, a tuple of letter counts avoids the sort.', big: 'O(n · k log k) time for n words of length k, O(n · k) space.' },
{ id: 'job-service', day: 4, title: 'An idempotent job service', level: 'Hard', mins: 30, tags: ['API design', 'idempotency'],
  ask: 'Write the logic behind `POST /jobs` and `GET /jobs/{id}`. `create` returns `(status_code, body)`:\n\n- new key → `202` and `{"id": …, "status": "accepted"}`\n- same tenant, same key, same body → `202` with the **same** job\n- same tenant, same key, **different** body → `409` and `{"error": "idempotency_conflict"}`\n- the same key from another tenant is unrelated\n\n`get(tenant, job_id)` returns `(200, job)`, or `(404, {"error": "job_not_found"})`, also when the job belongs to someone else.',
  ex: 'svc.create("acme", "k1", {"document_id": "d1"})\n  ->  (202, {"id": "job_1", "status": "accepted"})',
  start: `class JobService:
    def __init__(self):
        pass

    def create(self, tenant, key, body):
        pass

    def get(self, tenant, job_id):
        pass
`,
  cases: [], checks: [['Creates a job', `s = JobService()
code, job = s.create("acme", "k1", {"document_id": "d1"})
assert code == 202, code
assert job["status"] == "accepted" and job["id"]`], ['A retry returns the same job', `s = JobService()
a = s.create("acme", "k1", {"document_id": "d1", "kind": "extract"})
b = s.create("acme", "k1", {"kind": "extract", "document_id": "d1"})
assert a[1]["id"] == b[1]["id"], "the retry made a second job"
assert b[0] == 202`], ['Same key, different body is refused', `s = JobService()
s.create("acme", "k1", {"document_id": "d1"})
assert s.create("acme", "k1", {"document_id": "d2"}) == (409, {"error": "idempotency_conflict"})`], ['Keys belong to a tenant', `s = JobService()
a = s.create("acme", "k1", {"document_id": "d1"})
b = s.create("globex", "k1", {"document_id": "d9"})
assert b[0] == 202 and a[1]["id"] != b[1]["id"]`], ['Different keys make different jobs', `s = JobService()
assert s.create("acme", "k1", {"d": 1})[1]["id"] != s.create("acme", "k2", {"d": 1})[1]["id"]`], ['Reading respects the tenant', `s = JobService()
jid = s.create("acme", "k1", {"document_id": "d1"})[1]["id"]
code, job = s.get("acme", jid)
assert code == 200 and job["id"] == jid
assert s.get("globex", jid) == (404, {"error": "job_not_found"}), "another tenant can see the job"
assert s.get("acme", "nope") == (404, {"error": "job_not_found"})`], ['Later edits to the body don’t matter', `s = JobService()
body = {"document_id": "d1"}
a = s.create("acme", "k1", body)
body["document_id"] = "changed"
assert s.create("acme", "k1", {"document_id": "d1"})[1]["id"] == a[1]["id"]`]],
  hints: ['Store jobs under `(tenant, key)`.', 'Save a **fingerprint** of the body. `json.dumps(body, sort_keys=True)` ignores key order.', 'In a real service a unique constraint on `(tenant_id, key)` does this job, because two servers don’t share a dict.'],
  sol: `import json

class JobService:
    def __init__(self):
        self.by_key, self.jobs = {}, {}

    def create(self, tenant, key, body):
        fingerprint = json.dumps(body, sort_keys=True)
        found = self.by_key.get((tenant, key))
        if found:
            saved_fingerprint, job = found
            if saved_fingerprint != fingerprint:
                return 409, {"error": "idempotency_conflict"}
            return 202, dict(job)
        job = {"id": f"job_{len(self.jobs) + 1}", "status": "accepted"}
        self.jobs[job["id"]] = (tenant, job)
        self.by_key[(tenant, key)] = (fingerprint, job)
        return 202, dict(job)

    def get(self, tenant, job_id):
        owner, job = self.jobs.get(job_id, (None, None))
        if owner != tenant:
            return 404, {"error": "job_not_found"}
        return 200, dict(job)
`, why: 'The FastAPI route stays thin: read the tenant from the token, call the service, return the status. In production, replace the dicts with a table and a unique constraint, or this check-then-insert races.', big: 'O(1) per call, plus the size of the body.' },
{ id: 'validate-job', day: 4, title: 'Validate a request body', level: 'Medium', mins: 20, tags: ['validation', 'errors'],
  ask: 'Do by hand what Pydantic does for you. Return a list of `{"field", "code"}` errors, or `[]`. Report **every** problem, in this order:\n\n- `document_id`: required string, 1 to 64 characters\n- `kind`: required, `"extract"` or `"compare"`\n- `priority`: optional whole number 1 to 5 (`True` is not a number here)\n- any other field: code `unknown`, in alphabetical order\n\nCodes: `missing`, `type`, `length`, `choice`, `range`, `unknown`.',
  ex: 'validate({"kind": "banana"})\n  ->  [{"field": "document_id", "code": "missing"},\n       {"field": "kind", "code": "choice"}]',
  start: `def validate(body):
    errors = []
    return errors
`,
  cases: [['validate({"document_id": "d1", "kind": "extract"})', '[]'], ['validate({"document_id": "d1", "kind": "compare", "priority": 5})', '[]'], ['validate({"kind": "banana"})', '[{"field": "document_id", "code": "missing"}, {"field": "kind", "code": "choice"}]'], ['validate({"document_id": 7, "kind": "extract"})', '[{"field": "document_id", "code": "type"}]'], ['validate({"document_id": "", "kind": "extract"})', '[{"field": "document_id", "code": "length"}]'], ['validate({"document_id": "x" * 65, "kind": "extract"})', '[{"field": "document_id", "code": "length"}]'], ['validate({"document_id": "d", "kind": "extract", "priority": 6})', '[{"field": "priority", "code": "range"}]'], ['validate({"document_id": "d", "kind": "extract", "priority": True})', '[{"field": "priority", "code": "type"}]'], ['validate({"document_id": "d", "kind": "extract", "tenant_id": "x", "admin": 1})', '[{"field": "admin", "code": "unknown"}, {"field": "tenant_id", "code": "unknown"}]'], ['validate({"document_id": "d", "kind": ["extract"]})', '[{"field": "kind", "code": "choice"}]']],
  checks: [], hints: ['`isinstance(True, int)` is True in Python. Check for bool first.', 'Use `"kind" not in body` for missing, not `not body.get("kind")`.', 'For `kind`, compare against a tuple. A list can’t be looked up in a set.'],
  sol: `def validate(body):
    errors = []
    def bad(field, code):
        errors.append({"field": field, "code": code})

    if "document_id" not in body:
        bad("document_id", "missing")
    elif not isinstance(body["document_id"], str):
        bad("document_id", "type")
    elif not 1 <= len(body["document_id"]) <= 64:
        bad("document_id", "length")

    if "kind" not in body:
        bad("kind", "missing")
    elif body["kind"] not in ("extract", "compare"):
        bad("kind", "choice")

    if "priority" in body:
        p = body["priority"]
        if isinstance(p, bool) or not isinstance(p, int):
            bad("priority", "type")
        elif not 1 <= p <= 5:
            bad("priority", "range")

    for field in sorted(body.keys() - {"document_id", "kind", "priority"}):
        bad(field, "unknown")
    return errors
`, why: 'Returning every error at once saves the client several round trips. Refusing unknown fields catches typos, and attempts to send `tenant_id`.', big: 'O(number of fields), plus sorting the unknown ones.' },

{ id: 'lru-cache', day: 5, title: 'LRU cache', level: 'Medium', mins: 30, tags: ['design', 'linked list'],
  ask: 'Build `LRUCache(capacity)` with O(1) average `get` and `put`. `get` returns -1 when the key is absent. Reading or updating a key makes it the most recent. When full, `put` evicts the least recently used key. Don’t use `OrderedDict` or `functools.lru_cache`.',
  ex: 'c = LRUCache(2); put 1, put 2, get 1, put 3  ->  key 2 is evicted',
  start: `class LRUCache:
    def __init__(self, capacity):
        pass

    def get(self, key):
        pass

    def put(self, key, value):
        pass
`,
  cases: [], checks: [['Evicts the least recently used', `c = LRUCache(2)
c.put(1, "a"); c.put(2, "b")
assert c.get(1) == "a"
c.put(3, "c")
assert c.get(2) == -1, "2 was used least recently and should be gone"
assert c.get(1) == "a" and c.get(3) == "c"`], ['Missing key gives -1', `assert LRUCache(1).get("x") == -1`], ['Updating refreshes and replaces', `c = LRUCache(2)
c.put(1, 1); c.put(2, 2); c.put(1, 10); c.put(3, 3)
assert c.get(1) == 10, "updating a key should make it the most recent"
assert c.get(2) == -1`], ['Capacity 1', `c = LRUCache(1)
c.put(1, 1); c.put(2, 2)
assert c.get(1) == -1 and c.get(2) == 2`], ['Falsy keys and values work', `c = LRUCache(2)
c.put(0, 0); c.put("", None)
assert c.get(0) == 0 and c.get("") is None`], ['Matches a simple model over 3,000 random steps', `import random
rnd = random.Random(4); c = LRUCache(5); m = []
for _ in range(3000):
    k = rnd.randrange(9)
    if rnd.random() < .5:
        want = next((v for q, v in m if q == k), -1)
        if want != -1: m = [p for p in m if p[0] != k] + [(k, want)]
        assert c.get(k) == want
    else:
        v = rnd.randrange(100); m = [p for p in m if p[0] != k] + [(k, v)]; m = m[-5:]; c.put(k, v)`], ['Fast enough: 60,000 operations on 20,000 keys', `import time
c = LRUCache(20000)
for i in range(20000): c.put(i, i)
t = time.perf_counter()
for i in range(20000): c.get(i); c.put(i, i); c.put(-i - 1, 0)
took = time.perf_counter() - t
assert took < 3, f"took {took:.1f}s; are you scanning a list?"`]],
  hints: ['A dict finds a node in O(1). Which structure moves a node in O(1)?', 'Doubly linked list with two sentinels, so there are no empty-list cases.', 'Write `_remove(node)` and `_add_front(node)` first. The node must store its key, so you can delete it from the dict on eviction.'],
  sol: `class _Node:
    __slots__ = ("key", "value", "prev", "next")
    def __init__(self, key=None, value=None):
        self.key, self.value = key, value

class LRUCache:
    def __init__(self, capacity):
        self.capacity, self.nodes = capacity, {}
        self.head, self.tail = _Node(), _Node()    # sentinels
        self.head.next, self.tail.prev = self.tail, self.head

    def _remove(self, n):
        n.prev.next, n.next.prev = n.next, n.prev

    def _add_front(self, n):
        n.prev, n.next = self.head, self.head.next
        self.head.next.prev = n
        self.head.next = n

    def get(self, key):
        n = self.nodes.get(key)
        if n is None:
            return -1
        self._remove(n)
        self._add_front(n)
        return n.value

    def put(self, key, value):
        n = self.nodes.get(key)
        if n:
            n.value = value
            self._remove(n)
        else:
            if len(self.nodes) == self.capacity:
                old = self.tail.prev               # least recent
                self._remove(old)
                del self.nodes[old.key]
            n = self.nodes[key] = _Node(key, value)
        self._add_front(n)
`, why: 'Invariants: the dict and the list hold the same nodes, and the list runs from most to least recent. Sentinels remove every special case.', big: 'O(1) average for both, O(capacity) space.' },
{ id: 'top-k', day: 5, title: 'Top K frequent', level: 'Medium', mins: 15, tags: ['heap', 'bucket sort'], bonus: true,
  ask: 'Return the `k` most frequent values, most frequent first. If two are equally frequent, the smaller value goes first.',
  ex: 'top_k([1, 1, 1, 2, 2, 3], 2)  ->  [1, 2]',
  start: `def top_k(nums, k):
    pass
`,
  cases: [['top_k([1, 1, 1, 2, 2, 3], 2)', '[1, 2]'], ['top_k([5], 1)', '[5]'], ['top_k([4, 4, 9, 9, 1], 2)', '[4, 9]'], ['top_k([-1, -1, 2, 2, 2], 1)', '[2]'], ['top_k([3, 2, 1], 3)', '[1, 2, 3]']],
  checks: [], hints: ['Count first.', 'Sort by `(-count, value)`, or use `heapq.nsmallest` with that key.'],
  sol: `import heapq
from collections import Counter

def top_k(nums, k):
    counts = Counter(nums)
    return heapq.nsmallest(k, counts, key=lambda x: (-counts[x], x))
`, why: 'The heap keeps only k candidates, which beats sorting everything when k is small.', big: 'O(n + m log k) time for m distinct values, O(m) space.' },

{ id: 'valid-parens', day: 6, title: 'Valid parentheses', level: 'Easy', mins: 10, tags: ['stack'],
  ask: 'Return `True` if every bracket `()[]{}` is closed by the right type in the right order.',
  ex: 'valid("{[]}")  ->  True',
  start: `def valid(s):
    pass
`,
  cases: [['valid("()[]{}")', 'True'], ['valid("{[]}")', 'True'], ['valid("(]")', 'False'], ['valid("([)]")', 'False'], ['valid("(")', 'False'], ['valid(")")', 'False'], ['valid("")', 'True']],
  checks: [], hints: ['The most recent open bracket must close first.', 'Check for an empty stack before popping, and for leftovers at the end.'],
  sol: `def valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack
`, why: 'The stack holds brackets still waiting to be closed, newest on top.', big: 'O(n) time, O(n) space.' },
{ id: 'daily-temps', day: 6, title: 'Daily temperatures', level: 'Medium', mins: 20, tags: ['monotonic stack'],
  ask: 'For each day, return how many days until a **warmer** one, or 0 if there isn’t one.',
  ex: 'wait_days([73, 74, 75, 71, 69, 72, 76, 73])\n  ->  [1, 1, 4, 2, 1, 1, 0, 0]',
  start: `def wait_days(temps):
    pass
`,
  cases: [['wait_days([73, 74, 75, 71, 69, 72, 76, 73])', '[1, 1, 4, 2, 1, 1, 0, 0]'], ['wait_days([30, 30, 31])', '[2, 1, 0]'], ['wait_days([50, 40, 30])', '[0, 0, 0]'], ['wait_days([])', '[]']],
  checks: [['Fast enough on 200,000 falling days', `n = 200000
r = wait_days(list(range(n, 0, -1)) + [n + 1])
assert r[0] == n and r[-2] == 1`]],
  hints: ['Which earlier days are still waiting for a warmer one?', 'Keep their indices on a stack. Their temperatures never increase.'],
  sol: `def wait_days(temps):
    out = [0] * len(temps)
    waiting = []                       # indices, temperatures not increasing
    for i, t in enumerate(temps):
        while waiting and temps[waiting[-1]] < t:
            j = waiting.pop()
            out[j] = i - j
        waiting.append(i)
    return out
`, why: 'Each index is pushed once and popped at most once, so the inner loop is linear in total.', big: 'O(n) time, O(n) space.' },
{ id: 'rate-limiter', day: 6, title: 'Sliding-window rate limiter', level: 'Medium', mins: 25, tags: ['design', 'security'],
  ask: 'Build `RateLimiter(limit, window, clock)`. `allow(user)` returns `True` if the user has had fewer than `limit` allowed calls in the last `window` seconds, counting back from now. A call exactly `window` seconds old no longer counts. Refused calls don’t count. Use `clock()` for the time so it can be tested.',
  ex: 'limit 2 per 10 s: calls at 0, 1, 2, 10  ->  True, True, False, True',
  start: `class RateLimiter:
    def __init__(self, limit, window, clock):
        pass

    def allow(self, user):
        pass
`, prep: `
class _Clock:
    t = 0
    def __call__(self): return self.t
def _run(limit, window, times, user="a"):
    c = _Clock(); r = RateLimiter(limit, window, c); out = []
    for t in times: c.t = t; out.append(r.allow(user))
    return out
`,
  cases: [['_run(2, 10, [0, 1, 2, 10])', '[True, True, False, True]'], ['_run(1, 5, [0, 4.9, 5])', '[True, False, True]'], ['_run(3, 60, [59, 59, 59, 61])', '[True, True, True, False]']],
  checks: [['Users are separate', `r = RateLimiter(1, 10, _Clock())
assert r.allow("a") and r.allow("b")
assert not r.allow("a")`], ['Refused calls do not extend the block', `assert _run(1, 10, [0, 5, 9, 10]) == [True, False, False, True]`]],
  hints: ['Keep a deque of times for each user.', 'Drop times that are `window` seconds old or more, then compare the length.', 'The third example shows why a fixed window is weaker: it would allow the call at 61.'],
  sol: `from collections import defaultdict, deque

class RateLimiter:
    def __init__(self, limit, window, clock):
        self.limit, self.window, self.clock = limit, window, clock
        self.calls = defaultdict(deque)

    def allow(self, user):
        now, calls = self.clock(), self.calls[user]
        while calls and now - calls[0] >= self.window:
            calls.popleft()
        if len(calls) >= self.limit:
            return False
        calls.append(now)
        return True
`, why: 'Exact, but stores up to `limit` times per user. A fixed window stores one counter and allows double the limit around the boundary. With several servers, keep the state in Redis and update it atomically.', big: 'O(1) amortised per call, O(limit) memory per user.' },
{ id: 'verify-token', day: 6, title: 'Verify a signed token', level: 'Hard', mins: 30, tags: ['security', 'HMAC'],
  ask: 'A token is `payload.signature`. The payload is base64url JSON. The signature is the hex HMAC-SHA256 of the payload **text** with `SECRET`.\n\nWrite `verify(token, now)`. Return the claims, or raise `AuthError` with one of these messages, checked in this order:\n\n- `malformed`: not two parts\n- `bad signature`\n- `expired`: `now >= exp`\n- `wrong audience`: `aud` is not `"jobs-api"`',
  ex: 'verify(token, now=1000)  ->  {"sub": "u1", "aud": "jobs-api", "exp": 2000}',
  start: `import base64, hashlib, hmac, json

SECRET = b"practice-only"

class AuthError(Exception):
    pass

def decode(part):
    return json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))

def verify(token, now):
    pass
`, prep: `
import base64 as _b, hashlib as _h, hmac as _m, json as _j
def _tok(secret=b"practice-only", **c):
    c = {"sub": "u1", "aud": "jobs-api", "exp": 2000, **c}
    p = _b.urlsafe_b64encode(_j.dumps(c).encode()).decode().rstrip("=")
    return p + "." + _m.new(secret, p.encode(), _h.sha256).hexdigest()
def _err(token, now=1000):
    try: verify(token, now)
    except AuthError as e: return str(e)
    return "accepted"
`,
  cases: [['verify(_tok(), 1000)', '{"sub": "u1", "aud": "jobs-api", "exp": 2000}'], ['_err(_tok(secret=b"other"))', '"bad signature"'], ['_err("abc")', '"malformed"'], ['_err("a.b.c")', '"malformed"'], ['_err(_tok(), 2000)', '"expired"'], ['_err(_tok(), 1999)', '"accepted"'], ['_err(_tok(aud="billing"))', '"wrong audience"'], ['_err("not-json!." + "0" * 64)', '"bad signature"']],
  checks: [['A changed payload is refused', `good = _tok(role="viewer"); evil = _tok(role="admin", secret=b"x")
assert _err(evil.split(".")[0] + "." + good.split(".")[1]) == "bad signature"`], ['Uses a constant-time comparison', `import hmac
seen = []; real = hmac.compare_digest
hmac.compare_digest = lambda a, b: (seen.append(1), real(a, b))[1]
try: verify(_tok(), 1000)
finally: hmac.compare_digest = real
assert seen, "compare signatures with hmac.compare_digest, called as hmac.compare_digest(...)"`]],
  hints: ['Check the signature **before** you decode the payload. Unverified data shouldn’t reach your parser.', '`hmac.new(SECRET, payload.encode(), hashlib.sha256).hexdigest()`', '`hmac.compare_digest` takes the same time wherever the difference is, so an attacker can’t guess byte by byte.'],
  sol: `import base64, hashlib, hmac, json

SECRET = b"practice-only"

class AuthError(Exception):
    pass

def decode(part):
    return json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))

def verify(token, now):
    parts = token.split(".")
    if len(parts) != 2:
        raise AuthError("malformed")
    payload, signature = parts
    expected = hmac.new(SECRET, payload.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected.encode(), signature.encode()):
        raise AuthError("bad signature")
    claims = decode(payload)
    if now >= claims["exp"]:
        raise AuthError("expired")
    if claims.get("aud") != "jobs-api":
        raise AuthError("wrong audience")
    return claims
`, why: 'This shows what a JWT library does for you. In production use a maintained library, fix the allowed algorithm, and keep the key in a secret manager.', big: 'O(length of the token).' },
{ id: 'authorize', day: 6, title: 'The access matrix', level: 'Medium', mins: 15, tags: ['RBAC', 'tenants'], extra: true,
  ask: 'Return the status code for a request. `user` is `None` or `{"tenant", "role", "expired"}`. `doc` is `None` or `{"tenant"}`. Roles: viewer can read; editor can read and write; admin can also delete.\n\nOrder: not signed in or expired → 401; role can’t do the action → 403; no document or another tenant’s → 404; otherwise 200.',
  ex: 'authorize({"tenant": "acme", "role": "viewer", "expired": False}, "write", {"tenant": "acme"})  ->  403',
  start: `def authorize(user, action, doc):
    pass
`, prep: `
def _u(role, tenant="acme", expired=False): return {"tenant": tenant, "role": role, "expired": expired}
_D = {"tenant": "acme"}
`,
  cases: [['authorize(None, "read", _D)', '401'], ['authorize(_u("admin", expired=True), "read", _D)', '401'], ['authorize(_u("viewer"), "read", _D)', '200'], ['authorize(_u("viewer"), "write", _D)', '403'], ['authorize(_u("editor"), "write", _D)', '200'], ['authorize(_u("editor"), "delete", _D)', '403'], ['authorize(_u("admin"), "delete", _D)', '200'], ['authorize(_u("admin", "globex"), "delete", _D)', '404'], ['authorize(_u("viewer"), "read", None)', '404'], ['authorize(_u("intern"), "read", _D)', '403']],
  checks: [], hints: ['A dict from role to a set of allowed actions keeps the rules in one place.', 'An unknown role gets an empty set: deny by default.'],
  sol: `ALLOWED = {
    "viewer": {"read"},
    "editor": {"read", "write"},
    "admin": {"read", "write", "delete"},
}

def authorize(user, action, doc):
    if user is None or user["expired"]:
        return 401
    if action not in ALLOWED.get(user["role"], set()):
        return 403
    if doc is None or doc["tenant"] != user["tenant"]:
        return 404                     # don't reveal that it exists
    return 200
`, why: 'An admin of one tenant is a stranger to every other tenant. Unknown roles are refused by default.', big: 'O(1).' },

{ id: 'backoff', day: 7, title: 'Retry delays with backoff', level: 'Easy', mins: 12, tags: ['reliability'], extra: true, bonus: true,
  ask: 'Return the list of waits before each retry. The upper limit doubles each time: `base`, `2·base`, `4·base` …, but never above `cap`. With `rand` (a function returning 0 to 1) apply full jitter: multiply each limit by `rand()`.',
  ex: 'delays(5, base=1, cap=10)  ->  [1, 2, 4, 8, 10]',
  start: `def delays(retries, base, cap, rand=None):
    pass
`,
  cases: [['delays(5, base=1, cap=10)', '[1, 2, 4, 8, 10]'], ['delays(0, base=1, cap=10)', '[]'], ['delays(3, base=2, cap=100, rand=lambda: 0.5)', '[1.0, 2.0, 4.0]']],
  checks: [['Jitter is drawn again for each retry', `it = iter([0, 1, 0.5])
assert delays(3, base=4, cap=100, rand=lambda: next(it)) == [0, 8, 8.0]`]],
  hints: ['`min(cap, base * 2 ** attempt)`'],
  sol: `def delays(retries, base, cap, rand=None):
    out = []
    for attempt in range(retries):
        limit = min(cap, base * 2 ** attempt)
        out.append(limit * rand() if rand else limit)
    return out
`, why: 'Backoff gives the service time to recover. Jitter spreads clients out so they don’t return together.', big: 'O(retries).' },
{ id: 'parse-llm', day: 7, title: 'Trust nothing from the model', level: 'Medium', mins: 25, tags: ['LLM', 'validation'], extra: true, bonus: true,
  ask: 'A model should return JSON like `{"vendor": "Acme", "items": [{"amount": 10.5}], "total": 10.5}`, sometimes with text or a Markdown code fence around it.\n\nReturn `(data, None)` or `(None, reason)` where reason is:\n\n- `no_json`: no JSON object could be read\n- `bad_schema`: vendor isn’t a non-empty string, or items or total are missing or the wrong type\n- `total_mismatch`: item amounts don’t add up to total (allow 0.01)',
  ex: 'parse(\'Sure! {"vendor": "A", "items": [], "total": 0}\')\n  ->  ({"vendor": "A", "items": [], "total": 0}, None)',
  start: `import json

def parse(text):
    pass
`,
  cases: [['parse(\'{"vendor": "A", "items": [{"amount": 2}, {"amount": 3}], "total": 5}\')[1]', 'None'], ['parse(\'Sure!\\n```json\\n{"vendor": "A", "items": [], "total": 0}\\n```\')[0]', '{"vendor": "A", "items": [], "total": 0}'], ['parse("I could not read it")', '(None, "no_json")'], ['parse("{oops}")', '(None, "no_json")'], ['parse(\'{"vendor": "", "items": [], "total": 0}\')', '(None, "bad_schema")'], ['parse(\'{"vendor": "A", "total": 0}\')', '(None, "bad_schema")'], ['parse(\'{"vendor": "A", "items": [{"amount": "10"}], "total": 10}\')', '(None, "bad_schema")'], ['parse(\'{"vendor": "A", "items": [{"amount": 9}], "total": 10}\')', '(None, "total_mismatch")'], ['parse(\'{"vendor": "A", "items": [{"amount": 0.1}, {"amount": 0.2}], "total": 0.3}\')[1]', 'None']],
  checks: [], hints: ['Take the text from the first `{` to the last `}`.', 'Check types strictly. `"10"` is not a number, and neither is `True`.', 'Never compare money floats with `==`.'],
  sol: `import json

def _num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)

def parse(text):
    a, b = text.find("{"), text.rfind("}")
    if a < 0 or b < a:
        return None, "no_json"
    try:
        data = json.loads(text[a:b + 1])
    except ValueError:
        return None, "no_json"
    vendor, items, total = data.get("vendor"), data.get("items"), data.get("total")
    if not (isinstance(vendor, str) and vendor.strip()
            and isinstance(items, list) and _num(total)
            and all(isinstance(i, dict) and _num(i.get("amount")) for i in items)):
        return None, "bad_schema"
    if abs(sum(i["amount"] for i in items) - total) > 0.01:
        return None, "total_mismatch"
    return data, None
`, why: 'Schema first, then a check the model can’t talk its way past. Each reason is a metric: a rise in `total_mismatch` after a prompt change tells you to roll back.', big: 'O(length of the text).' }
];
