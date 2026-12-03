'use strict';
/* Application logs.
   - Everything (every API request, every step, warnings, errors) is printed to Render → Logs.
   - Only ERRORS are stored in MongoDB → app_logs, up to LOG_CAP (1,000) entries. When that many are
     stored, storage is "full": new errors are still printed to Render but not saved until the admin
     deletes some (Review → Server errors in the app). Entries are never deleted automatically.
   Passwords, sign-in tokens and progress contents are never logged. */
const { ObjectId } = require('mongodb');
const LOG_CAP = Number(process.env.LOG_CAP || 1000);

function createLogger(db) {
  const L = db.collection('app_logs');
  let count = 0;            // errors stored right now (kept in step with the collection)
  let full = false;

  async function setup() {
    const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name);
    if (!names.includes('app_logs')) { await db.createCollection('app_logs'); console.log('Created collection app_logs'); }
    // Older versions stored every level and auto-deleted after 30 days; now only errors are kept, until deleted.
    for (const i of await L.indexes().catch(() => [])) if (i.expireAfterSeconds !== undefined) await L.dropIndex(i.name).catch(() => {});
    const removed = await L.deleteMany({ level: { $ne: 'error' } }).catch(() => ({ deletedCount: 0 }));
    if (removed && removed.deletedCount) console.log(`[info] logs.cleanup Removed ${removed.deletedCount} non-error entries from app_logs (only errors are stored now)`);
    await L.createIndex({ at: -1 });
    await L.createIndex({ username: 1, at: -1 });
    await recount();
    console.log(`[info] logs.status ${count} of ${LOG_CAP} error entries stored${full ? ' (storage full)' : ''}`);
  }

  async function recount() {
    count = await L.countDocuments({});
    full = count >= LOG_CAP;
  }

  function log(level, event, data) {
    data = data || {};
    const doc = { level, event, at: new Date() };
    for (const k of ['username', 'userId', 'appId', 'platform', 'version', 'message', 'details', 'ip']) {
      if (data[k] !== undefined && data[k] !== null && data[k] !== '') doc[k] = data[k];
    }
    if (doc.userId) doc.userId = String(doc.userId);
    console.log(`[${level}] ${event}` + (doc.username ? ` user=${doc.username}` : '') + (doc.message ? ` ${String(doc.message).slice(0, 500)}` : ''));
    if (level !== 'error') return;                                   // only errors go to MongoDB
    if (count >= LOG_CAP) {
      full = true;
      console.log(`[warn] logs.full Error log storage is full (${LOG_CAP} entries); this error was not stored. Delete old entries in the app.`);
      return;
    }
    count++;
    if (count >= LOG_CAP) full = true;
    L.insertOne(doc).catch(e => { count--; console.error('Could not save log:', e.message); });
  }

  // One line per API request, printed to Render → Logs only (failed requests are stored as errors).
  function requestLogger(req, res, next) {
    if (req.path === '/api/health' || req.originalUrl.startsWith('/api/logs')) return next();
    const t = Date.now();
    res.on('finish', () => {
      const who = req.user ? req.user.username : undefined;
      const path = req.originalUrl.split('?')[0];
      log(res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'debug', 'api', {
        username: who, message: `${req.method} ${path} → ${res.statusCode} in ${Date.now() - t}ms`,
        details: { method: req.method, path, status: res.statusCode, ms: Date.now() - t }, ip: req.ip
      });
    });
    next();
  }

  // Stored errors for the in-app viewer, newest first. q filters by text.
  async function recent({ q, limit }) {
    const f = {};
    if (q) f.message = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80), $options: 'i' };
    const rows = await L.find(f, { projection: { ip: 0 } }).sort({ at: -1 }).limit(Math.min(Number(limit) || 200, 1000)).toArray();
    return rows.map(r => Object.assign(r, { id: String(r._id), _id: undefined }));
  }

  async function status(since) {
    const s = since instanceof Date && !isNaN(since) ? since : new Date(0);
    const unseen = await L.countDocuments({ at: { $gt: s } });
    const latest = await L.find({}, { projection: { at: 1 } }).sort({ at: -1 }).limit(1).toArray();
    return { count, cap: LOG_CAP, full: count >= LOG_CAP, unseen, latestAt: latest[0] ? latest[0].at : null };
  }

  async function remove(ids) {                    // ids: array of id strings, or 'all'
    let r;
    if (ids === 'all') r = await L.deleteMany({});
    else r = await L.deleteMany({ _id: { $in: ids.filter(x => ObjectId.isValid(x)).map(x => new ObjectId(x)) } });
    await recount();
    return r ? r.deletedCount : 0;
  }

  return {
    setup, requestLogger, recent, status, remove, cap: LOG_CAP,
    debug: (e, d) => log('debug', e, d),
    info: (e, d) => log('info', e, d),
    warn: (e, d) => log('warn', e, d),
    error: (e, d) => log('error', e, d)
  };
}

module.exports = { createLogger };
