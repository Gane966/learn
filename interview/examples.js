'use strict';
/* Worked examples for each Python problem: three per problem, shown on the problem screen and playable in
   the step-through player. run: the call (or a few lines) to run after the solution; show: how the input is
   written for people (optional, defaults to run); why: one line on what the example teaches.
   The expected output is not typed here: tools/interview/build_examples.js runs each example against the model
   solution and writes the result into interview/examples.json, so it can't drift from the solution. */
module.exports = {
  'two-sum': [
    { run: 'two_sum([2, 7, 11, 15], 9)', why: 'At 7 we need 2, and 2 is already in the map at index 0, so the answer is found in one pass.' },
    { run: 'two_sum([3, 2, 4], 6)', why: 'The first 3 needs another 3, which never comes. Check the map before adding the current number, or 3 would pair with itself.' },
    { run: 'two_sum([3, 3], 6)', why: 'Duplicates are fine: the first 3 is stored, the second finds it. Storing first and checking after would return [1, 1].' }
  ],
  anagram: [
    { run: 'is_anagram("listen", "silent")', why: 'Same letters, same counts: every count ends at zero.' },
    { run: 'is_anagram("aab", "abb")', why: 'Same set of letters but different counts. Comparing sets would wrongly say True.' },
    { run: 'is_anagram("a", "aa")', why: 'Different lengths can never be anagrams, so checking the length first is a free early exit.' }
  ],
  'fix-default': [
    { run: 'first = add_item("pen")\nsecond = add_item("ink")\nprint(first, second)', why: 'Two calls without a cart must not share one list. A `cart=[]` default would print [\'pen\', \'ink\'] twice.' },
    { run: 'mine = ["book"]\nnew = add_item("pen", mine)\nprint(mine, new)', why: 'The caller\'s list stays as it was; the function works on a copy.' },
    { run: 'empty = []\nprint(add_item("pen", empty), empty)', why: 'An empty list is falsy, so `cart or []` would quietly throw it away. Test `is None` instead.' }
  ],
  'merge-config': [
    { run: 'merge({"db": {"host": "a", "port": 1}}, {"db": {"port": 2}})', why: 'Nested dicts merge key by key, so `host` survives and only `port` changes.' },
    { run: 'merge({"a": {"b": 1}}, {"a": 5})', why: 'When the override is not a dict, it replaces the whole value.' },
    { run: 'base = {"tags": [1]}\nout = merge(base, {"x": 1})\nout["tags"].append(2)\nprint(base)', why: 'Editing the result must not reach the input: values are copied, not shared.' }
  ],
  'remove-dupes': [
    { run: 'nums = [1, 1, 2]\nk = dedupe(nums)\nprint(k, nums[:k])', why: 'The write pointer only moves when a new value appears; the tail after k doesn\'t matter.' },
    { run: 'nums = [0, 0, 1, 1, 1, 2, 2, 3]\nk = dedupe(nums)\nprint(k, nums[:k])', why: 'Long runs of repeats are skipped by the read pointer in one pass: O(n) time, O(1) space.' },
    { run: 'nums = []\nprint(dedupe(nums))', why: 'An empty list has 0 unique values; guard it before reading nums[0].' }
  ],
  'reverse-list': [
    { run: '_P(reverse(_L(1, 2, 3)))', show: 'reverse(1 → 2 → 3)', why: 'Three pointers: keep `next` before turning the arrow back, or the rest of the list is lost.' },
    { run: '_P(reverse(_L(9)))', show: 'reverse(9)', why: 'A single node is already reversed; the loop runs once and returns it.' },
    { run: 'reverse(None)', show: 'reverse(empty list)', why: 'An empty list returns None without entering the loop.' }
  ],
  'merge-lists': [
    { run: '_P(merge_lists(_L(1, 3), _L(2, 4)))', show: 'merge_lists(1 → 3, 2 → 4)', why: 'A dummy head means no special case for the first node; always take the smaller head.' },
    { run: '_P(merge_lists(_L(7), _L(1, 2, 3)))', show: 'merge_lists(7, 1 → 2 → 3)', why: 'When one list runs out, attach the rest of the other in one step.' },
    { run: '_P(merge_lists(None, _L(5, 6)))', show: 'merge_lists(empty, 5 → 6)', why: 'An empty input simply returns the other list.' }
  ],
  retry: [
    { run: 'calls = []\n@retry(times=3, on=TimeoutError)\ndef flaky():\n    calls.append(1)\n    if len(calls) < 3:\n        raise TimeoutError("slow")\n    return "ok"\nprint(flaky(), len(calls))', why: 'Two timeouts are retried and the third attempt succeeds.' },
    { run: '@retry(times=2, on=TimeoutError)\ndef broken():\n    raise ValueError("bad input")\ntry:\n    broken()\nexcept ValueError as e:\n    print("raised at once:", e)', why: 'Only the named exception is retried; a bug is raised straight away.' },
    { run: '@retry(times=2, on=TimeoutError)\ndef call_model():\n    "Calls the model."\nprint(call_model.__name__, call_model.__doc__)', why: '`functools.wraps` keeps the name and docstring, which logs and tracing rely on.' }
  ],
  batched: [
    { run: 'list(batched(range(5), 2))', why: 'Yield each full batch, then the shorter leftover at the end.' },
    { run: 'list(batched("abcd", 2))', why: 'Any iterable works, strings included, because the generator only iterates.' },
    { run: 'import itertools\nlist(itertools.islice(batched(itertools.count(), 3), 2))', why: 'It is lazy: on an endless stream it only produces what is asked for.' }
  ],
  'list-cycle': [
    { run: 'head = _L(1, 2, 3, 4)\nhas_cycle(head)', show: 'has_cycle(1 → 2 → 3 → 4)', why: 'The fast pointer reaches the end, so there is no loop.' },
    { run: 'head = _L(1, 2, 3)\nhead.next.next.next = head.next\nhas_cycle(head)', show: 'has_cycle(1 → 2 → 3 → back to 2)', why: 'Inside a loop the fast pointer gains one step per move, so it must land on the slow one.' },
    { run: 'head = _L(1)\nhead.next = head\nhas_cycle(head)', show: 'has_cycle(1 → back to 1)', why: 'A node pointing at itself is the smallest loop.' }
  ],
  'longest-substring': [
    { run: 'longest("abcabcbb")', why: 'The window grows to "abc"; each repeat moves the left edge just past the earlier copy.' },
    { run: 'longest("abba")', why: 'The left edge must never move backwards: use max(left, last[c] + 1).' },
    { run: 'longest("pwwkew")', why: 'The answer is a substring ("wke"), not a subsequence ("pwke").' }
  ],
  'binary-search': [
    { run: 'search([1, 3, 5, 7, 9, 11], 9)', why: 'Each step halves the range: 6 items take at most 3 comparisons.' },
    { run: 'search([1, 3, 5, 7], 4)', why: 'The loop ends when lo passes hi; nothing was found, so return -1.' },
    { run: 'search([2], 2)', why: 'One item: lo == hi, so the condition must be `lo <= hi`, not `<`.' }
  ],
  'fan-out': [
    { run: 'import asyncio\nasync def fast(): return 1\nasync def slow():\n    await asyncio.sleep(1)\n    return 2\nawait fan_out([fast, slow], limit=2, timeout=0.2)', why: 'The slow call times out on its own; the fast result is still returned.' },
    { run: 'import asyncio\nasync def boom(): raise ValueError("bad")\nasync def ok(): return "fine"\nawait fan_out([boom, ok], limit=1, timeout=1)', why: 'A failure becomes ("error", "ValueError") instead of cancelling the others.' },
    { run: 'import asyncio\nasync def first():\n    await asyncio.sleep(0.1)\n    return "first"\nasync def second():\n    return "second"\nawait fan_out([first, second], limit=2, timeout=1)', why: 'Calls finish out of order, but results come back in the order they were given.' }
  ],
  'drop-oldest': [
    { run: 'q = FrameQueue(2)\nfor f in (1, 2, 3):\n    q.put(f)\nprint(q.get(), q.dropped)', why: 'Frame 1 is dropped to make room, so the oldest remaining frame is 2.' },
    { run: 'q = FrameQueue(3)\nprint(q.get())', why: 'An empty queue returns None instead of blocking.' },
    { run: 'q = FrameQueue(2)\nfor f in range(6):\n    q.put(f)\nprint(q.get(), q.get(), q.get(), q.dropped)', why: 'Only the newest frames are kept, and the count of dropped frames shows the backlog.' }
  ],
  'group-anagrams': [
    { run: 'group(["eat", "tea", "tan", "ate", "nat", "bat"])', why: 'Words with the same sorted letters share a key, so they land in the same group.' },
    { run: 'group(["ab", "ba", "ab"])', why: 'Repeated words stay; each one is added to its group.' },
    { run: 'group([""])', why: 'The empty string is a valid key and forms its own group.' }
  ],
  'job-service': [
    { run: 'svc = JobService()\nprint(svc.create("acme", "k1", {"document_id": "d1"}))\nprint(svc.create("acme", "k1", {"document_id": "d1"}))', why: 'A retry with the same key and body returns the same job instead of creating a second one.' },
    { run: 'svc = JobService()\nsvc.create("acme", "k1", {"document_id": "d1"})\nprint(svc.create("acme", "k1", {"document_id": "d2"}))', why: 'Same key with a different body is a client bug: 409 Conflict.' },
    { run: 'svc = JobService()\nsvc.create("acme", "k1", {"document_id": "d1"})\nprint(svc.create("globex", "k1", {"document_id": "d1"}))', why: 'Keys belong to a tenant, so another tenant\'s "k1" is a new job.' }
  ],
  'validate-job': [
    { run: 'validate({"document_id": "d1", "kind": "extract"})', why: 'Everything required is present and valid: no errors.' },
    { run: 'validate({"kind": "banana"})', why: 'Report every problem in one response, in field order, so the client can fix them all at once.' },
    { run: 'validate({"document_id": True, "kind": "extract", "priority": 7})', why: 'True is not a string, and priority must be between 1 and 5: two errors.' }
  ],
  'lru-cache': [
    { run: 'c = LRUCache(2)\nc.put(1, "a")\nc.put(2, "b")\nc.get(1)\nc.put(3, "c")\nprint(c.get(2), c.get(1))', why: 'Reading key 1 made it recent, so key 2 is the least recently used and is evicted.' },
    { run: 'c = LRUCache(2)\nc.put(1, "a")\nc.put(1, "z")\nprint(c.get(1))', why: 'Putting an existing key replaces the value and refreshes it; it is not a second entry.' },
    { run: 'c = LRUCache(1)\nc.put(1, "a")\nc.put(2, "b")\nprint(c.get(1), c.get(2))', why: 'With capacity 1 every new key evicts the previous one.' }
  ],
  'top-k': [
    { run: 'top_k([1, 1, 1, 2, 2, 3], 2)', why: 'Count, then take the k largest counts: 1 appears 3 times, 2 appears twice.' },
    { run: 'top_k([4, 4, 9, 9, 1], 2)', why: 'Tie on count: the smaller value goes first, so sort by (-count, value).' },
    { run: 'top_k([3, 2, 1], 3)', why: 'All counts equal: the order falls back to the values.' }
  ],
  'valid-parens': [
    { run: 'valid("{[]}")', why: 'Each closer matches the most recent opener on the stack.' },
    { run: 'valid("([)]")', why: 'The right counts are not enough: ")" arrives while "[" is on top.' },
    { run: 'valid("(")', why: 'Something left on the stack at the end means an opener was never closed.' }
  ],
  'daily-temps': [
    { run: 'wait_days([73, 74, 75, 71, 69, 72, 76, 73])', why: 'A stack keeps the days still waiting; a warmer day answers several of them at once.' },
    { run: 'wait_days([30, 30, 31])', why: 'Equal is not warmer, so both 30s wait for the 31.' },
    { run: 'wait_days([50, 40, 30])', why: 'Falling temperatures never get an answer: every day stays 0.' }
  ],
  'rate-limiter': [
    { run: '_run(2, 10, [0, 1, 2, 10])', show: 'limit 2 per 10 s, calls at 0, 1, 2, 10', why: 'The third call is refused; at 10 s the call from 0 s has left the window.' },
    { run: '_run(1, 5, [0, 4.9, 5])', show: 'limit 1 per 5 s, calls at 0, 4.9, 5', why: 'A call exactly window seconds old no longer counts.' },
    { run: '_run(3, 60, [59, 59, 59, 61])', show: 'limit 3 per 60 s, calls at 59, 59, 59, 61', why: 'A sliding window has no reset at a minute boundary, unlike a fixed window.' }
  ],
  'verify-token': [
    { run: 'verify(_tok(), 1000)', show: 'verify(valid token, now=1000)', why: 'Signature first, then expiry and audience: claims are only trusted after the signature checks out.' },
    { run: '_err(_tok(secret=b"other"))', show: 'verify(token signed with another secret)', why: 'A different secret gives a different HMAC, so the token is rejected.' },
    { run: '_err(_tok(), 2000)', show: 'verify(token, now=2000) with exp=2000', why: 'At exactly the expiry time the token is no longer valid.' }
  ],
  authorize: [
    { run: 'authorize(None, "read", _D)', show: 'authorize(not signed in, "read", doc)', why: 'No user is 401: we don\'t know who you are.' },
    { run: 'authorize(_u("viewer"), "write", _D)', show: 'authorize(viewer, "write", doc)', why: 'Known user, but the role can\'t do this: 403.' },
    { run: 'authorize(_u("admin"), "read", {"tenant": "globex"})', show: 'authorize(Acme admin, "read", Globex doc)', why: 'Another tenant\'s document is 404, so you don\'t reveal that it exists.' }
  ],
  backoff: [
    { run: 'delays(5, base=1, cap=10)', why: 'Each limit doubles until the cap stops it at 10.' },
    { run: 'delays(3, base=2, cap=100, rand=lambda: 0.5)', why: 'Full jitter multiplies each limit by a random 0–1, so clients don\'t retry in step.' },
    { run: 'delays(0, base=1, cap=10)', why: 'No retries means no waits.' }
  ],
  'parse-llm': [
    { run: 'parse(\'Sure!\\n```json\\n{"vendor": "A", "items": [], "total": 0}\\n```\')', why: 'Strip the chatty text and code fence, then parse the JSON object inside.' },
    { run: 'parse(\'{"vendor": "A", "items": [{"amount": 2}], "total": 5}\')', why: 'Valid JSON is not enough: the items add up to 2, not 5.' },
    { run: 'parse("I could not read it")', why: 'No JSON object at all: report no_json so the caller can retry or fall back.' }
  ]
};
