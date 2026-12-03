"""Shared helpers for writing the core question set.

Write a question with Q(topic, covers, question, options, explanation, chk=...):
  - options[0] is the correct answer (unless ans= is given); the build shuffles options
    deterministically unless keep=True (for fixed-order option lists like syllogisms).
  - chk is an independent check of the correct answer:
      * a number/Fraction: the correct option's leading value must equal it, and no other option may;
      * a string: the correct option must equal it exactly;
      * None: checked by hand (wording-based questions) - counted separately in the report.
"""
import math
import re
from fractions import Fraction as F

QS = []


def Q(t, cov, q, opts, exp, chk=None, ans=0, keep=False, passage=None, chart=None):
    QS.append(dict(t=t, cov=cov, q=q.strip(), opts=[str(o) for o in opts], ans=ans, keep=keep,
                   exp=exp.strip(), chk=chk, passage=passage, chart=chart))


def only(xs, pred):
    """Exactly one of xs satisfies pred; return it."""
    r = [x for x in xs if pred(x)]
    assert len(r) == 1, (xs, r)
    return r[0]


def val(s):
    """Leading numeric value of an option: 12, 2.5, 3/8, 5 2/3, 25√3, √3/2, 10⁶."""
    s = str(s).replace(',', '').replace('₹', '').replace('−', '-').strip()
    m = re.match(r'^(-?\d+)\s+(\d+)/(\d+)', s)
    if m:
        return F(int(m[1])) + F(int(m[2]), int(m[3]))
    m = re.match(r'^(-?\d+(?:\.\d+)?)?(√(\d+))?(?:\s*/\s*(\d+))?', s)
    if not m or (m[1] is None and m[2] is None):
        return None
    v = F(m[1]) if m[1] else F(1)
    if m[3]:
        v = float(v) * math.sqrt(int(m[3]))
    if m[4]:
        v = v / int(m[4])
    return v


def close(a, b):
    return a is not None and b is not None and abs(float(a) - float(b)) < 1e-6


def fmt(x):
    """Format a number the way options are written: no trailing .0, up to 2 decimals."""
    x = float(x)
    if abs(x - round(x)) < 1e-9:
        return f"{int(round(x)):,}"
    return f"{x:,.2f}".rstrip('0').rstrip('.')
