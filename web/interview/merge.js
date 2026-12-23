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
    // Read later: { key: { at, it } }; it = null means removed. The newer change to each key wins, so a
    // question removed on one device stays removed. Removals are forgotten after 60 days; at most 300 saved.
    out.later = {};
    const lcut = Date.now() - 60 * 864e5;
    [a.later, b.later].forEach(function (src) {
      if (!src || typeof src !== 'object') return;
      Object.keys(src).forEach(function (k) {
        const x = src[k];
        if (!x || typeof x.at !== 'number' || (!x.it && x.at < lcut)) return;
        if (!out.later[k] || out.later[k].at < x.at) out.later[k] = x;
      });
    });
    const live = Object.keys(out.later).filter(function (k) { return out.later[k].it; }).sort(function (x, y) { return out.later[y].at - out.later[x].at; });
    live.slice(300).forEach(function (k) { delete out.later[k]; });
    // Screen time: { device: { date: [focusedSec, partialSec, focusedVisits, partialVisits] } }.
    // Each device only ever adds to its own counters, so the larger number is always the newer one.
    // Kept for 62 days.
    out.st = mergeScreenTime(a.st, b.st);
    return out;
  }
  function mergeScreenTime(sa, sb) {
    const out = { st: {} };
    const cutoff = new Date(Date.now() - 62 * 864e5).toISOString().slice(0, 10);
    [sa, sb].forEach(function (src) {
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
    return out.st;
  }
  // Merge Ready (interview app). Everything is a small record under a key: { key: { at, ... } }, for example a
  // solved problem, a quiz answer, a note or an exam result. For each key the newer record wins.
  function mergeItems(a, b) {
    if (!a || typeof a !== 'object') a = {};
    if (!b || typeof b !== 'object') b = {};
    const out = { v: 1, updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0), items: {} };
    [a.items, b.items].forEach(function (src) {
      if (!src || typeof src !== 'object') return;
      Object.keys(src).slice(0, 3000).forEach(function (k) {
        const x = src[k];
        if (!/^[a-z]{1,4}:[\w.:-]{1,60}$/.test(k) || !x || typeof x !== 'object' || typeof x.at !== 'number') return;
        const y = Object.prototype.hasOwnProperty.call(out.items, k) ? out.items[k] : null;
        if (!y || x.at > y.at) out.items[k] = x;
      });
    });
    out.dates = Array.from(new Set([].concat(a.dates || [], b.dates || []))).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
    out.best = Math.max(a.best || 0, b.best || 0);
    out.st = mergeScreenTime(a.st, b.st);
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
  if (typeof module !== 'undefined' && module.exports) module.exports = { mergeState: mergeState, mergeItems: mergeItems, sumScreenTime: sumScreenTime };
  else { root.mergeState = mergeState; root.mergeItems = mergeItems; root.sumScreenTime = sumScreenTime; }
})(this);
