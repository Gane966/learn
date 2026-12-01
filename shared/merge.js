/* Combines two copies of a user's progress (e.g. phone and laptop) without losing anything.
   Used by both the server and the app, so they always agree. */
(function (root) {
  function mergeState(a, b) {
    if (!a || typeof a !== 'object') return b || null;
    if (!b || typeof b !== 'object') return a;
    const ua = a.updatedAt || 0, ub = b.updatedAt || 0;
    const newer = ua >= ub ? a : b;
    const out = { v: 1, updatedAt: Math.max(ua, ub) };
    // Days cleared: keep every day from both; if both cleared the same day, keep the earlier record.
    out.days = Object.assign({}, b.days || {}, a.days || {});
    for (const d in a.days || {}) {
      const x = a.days[d], y = (b.days || {})[d];
      if (y && y.date && x && x.date && y.date < x.date) out.days[d] = y;
    }
    // Study dates drive the streak: union of both.
    out.dates = Array.from(new Set([].concat(a.dates || [], b.dates || []))).sort();
    // Topic accuracy: keep the copy with more attempts.
    out.topic = {};
    const keys = new Set([].concat(Object.keys(a.topic || {}), Object.keys(b.topic || {})));
    keys.forEach(function (t) {
      const x = (a.topic || {})[t], y = (b.topic || {})[t];
      out.topic[t] = !x ? y : !y ? x : (x[0] >= y[0] ? x : y);
    });
    // Mistake book: the most recently updated copy wins.
    out.mistakes = (newer.mistakes || []).slice(-150);
    // Test history: union, de-duplicated, oldest first.
    const seen = new Set();
    out.mocks = [].concat(a.mocks || [], b.mocks || []).filter(function (m) {
      const k = [m.ts || '', m.date, m.title, m.c, m.w].join('|');
      if (seen.has(k)) return false; seen.add(k); return true;
    }).sort(function (x, y) {
      const kx = (x.date || '') + String(x.ts || 0).padStart(15, '0'), ky = (y.date || '') + String(y.ts || 0).padStart(15, '0');
      return kx < ky ? -1 : kx > ky ? 1 : 0;
    }).slice(-60);
    out.best = Math.max(a.best || 0, b.best || 0);
    return out;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { mergeState: mergeState };
  else root.mergeState = mergeState;
})(this);
