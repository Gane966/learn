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
    // Screen time: { device: { date: [focusedSec, partialSec, focusedVisits, partialVisits] } }.
    // Each device only ever adds to its own counters, so the larger number is always the newer one.
    // Kept for 62 days.
    out.st = {};
    const cutoff = new Date(Date.now() - 62 * 864e5).toISOString().slice(0, 10);
    [a.st, b.st].forEach(function (src) {
      if (!src || typeof src !== 'object') return;
      Object.keys(src).slice(0, 40).forEach(function (dev) {
        const days = src[dev];
        if (!days || typeof days !== 'object') return;
        Object.keys(days).forEach(function (d) {
          const x = days[d];
          if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < cutoff || !Array.isArray(x)) return;
          const o = out.st[dev] || (out.st[dev] = {}), y = o[d] || [0, 0, 0, 0];
          o[d] = [0, 1, 2, 3].map(function (i) { return Math.max(y[i] || 0, Math.min(Math.round(Number(x[i]) || 0), i < 2 ? 86400 : 5000)); });
        });
      });
    });
    return out;
  }
  // Adds up all devices: { date: [focusedSec, partialSec, focusedVisits, partialVisits] }.
  function sumScreenTime(st) {
    const out = {};
    for (const dev in st || {}) for (const d in st[dev] || {}) {
      const x = st[dev][d], r = out[d] || (out[d] = [0, 0, 0, 0]);
      for (let i = 0; i < 4; i++) r[i] += Number(x[i]) || 0;
    }
    return out;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { mergeState: mergeState, sumScreenTime: sumScreenTime };
  else { root.mergeState = mergeState; root.sumScreenTime = sumScreenTime; }
})(this);
