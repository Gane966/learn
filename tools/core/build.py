"""Build and verify the core question set.

    python3 tools/core/build.py

Checks every question, then writes shared/core_questions.json (the file the server loads into
MongoDB → new_questions). Fails loudly if anything is wrong.
"""
import hashlib
import json
import os
import random
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

from lib import QS, val, close  # noqa: E402
import a_math, a_sci, b_data, c_logic, d_mental  # noqa: E402,F401

L4 = ['A', 'B', 'C', 'D']
topics = {t['id']: t for t in json.load(open(os.path.join(ROOT, 'shared', 'topics.json')))}
errors, out = [], []
checked = Counter()
seen = defaultdict(set)

for i, q in enumerate(QS):
    where = f"#{i + 1} [{q['t']}] {q['q'][:60]!r}"
    if q['t'] not in topics:
        errors.append(f"{where}: unknown topic")
        continue
    o = q['opts']
    if len(o) != 4:
        errors.append(f"{where}: needs exactly 4 options")
    if len({x.strip().lower() for x in o}) != len(o) or any(not x.strip() for x in o):
        errors.append(f"{where}: options must be distinct and non-empty")
    if not q['exp'] or not q['cov']:
        errors.append(f"{where}: missing explanation or sub-topic")
    key = (q.get('passage') or '') + '\n' + q['q']
    if key in seen[q['t']]:
        errors.append(f"{where}: duplicate question in this topic")
    seen[q['t']].add(key)
    right = o[q['ans']]
    c = q['chk']
    if c is None:
        checked['by hand'] += 1
    elif isinstance(c, str):
        if right != c:
            errors.append(f"{where}: answer {right!r} but check says {c!r}")
        checked['by computer'] += 1
    else:
        if not close(val(right), c):
            errors.append(f"{where}: answer {right!r} (= {val(right)}) but check computed {float(c)}")
        others = [x for j, x in enumerate(o) if j != q['ans'] and close(val(x), c)]
        if others:
            errors.append(f"{where}: another option also equals the answer: {others}")
        checked['by computer'] += 1

    # deterministic shuffle so the correct answer isn't always in the same position
    order = list(range(4))
    if not q['keep']:
        random.Random(hashlib.sha256(key.encode()).hexdigest()).shuffle(order)
    opts = [o[j] for j in order]
    rec = {'topicId': q['t'], 'covers': q['cov'], 'question': q['q'],
           'options': dict(zip(L4, opts)), 'correctOption': L4[order.index(q['ans'])], 'explanation': q['exp']}
    if q.get('passage'):
        rec['passage'] = q['passage']
    if q.get('chart'):
        rec['chart'] = q['chart']
    out.append(rec)

per = Counter(r['topicId'] for r in out)
short = [t for t in topics if per[t] < 10]
if short:
    errors.append(f"topics with fewer than 10 questions: {short}")
pos = Counter(r['correctOption'] for r in out)

if errors:
    print('FAILED:')
    for e in errors:
        print(' ', e)
    sys.exit(1)

json.dump({'version': 1, 'appId': 'rrb-station-master', 'count': len(out), 'questions': out},
          open(os.path.join(ROOT, 'shared', 'core_questions.json'), 'w'), ensure_ascii=False, indent=1)
print(f"OK: {len(out)} questions in {len(per)} topics (every topic has at least 10; smallest {min(per.values())}, largest {max(per.values())}).")
print(f"Answers checked by computer: {checked['by computer']}; checked by hand (wording-based): {checked['by hand']}.")
print(f"Correct option spread: {dict(sorted(pos.items()))}")
