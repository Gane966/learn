'use strict';
/* Application logs. Everything is printed to Render → Logs AND stored in MongoDB → app_logs
   (kept 30 days, then deleted automatically):
   - every API request (level "debug", event "api"): method, path, status, time, user
   - every step of the server's functions: sign-up/in, progress sync, new-question fetch steps,
     each call to Gemini (model, time, result), retries, server errors and errors from the apps.
   Passwords, sign-in tokens and progress contents are never logged. */
const KEEP_DAYS = 30;

function createLogger(db) {
  const L = db.collection('app_logs');

  async function setup() {
    const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name);
    if (!names.includes('app_logs')) { await db.createCollection('app_logs'); console.log('Created collection app_logs'); }
    await L.createIndex({ at: 1 }, { expireAfterSeconds: KEEP_DAYS * 24 * 3600 });   // auto-delete after 30 days
    await L.createIndex({ level: 1, at: -1 });
    await L.createIndex({ event: 1, at: -1 });
    await L.createIndex({ username: 1, at: -1 });
  }

  function log(level, event, data) {
    data = data || {};
    const doc = { level, event, at: new Date() };
    for (const k of ['username', 'userId', 'appId', 'platform', 'version', 'message', 'details', 'ip']) {
      if (data[k] !== undefined && data[k] !== null && data[k] !== '') doc[k] = data[k];
    }
    if (doc.userId) doc.userId = String(doc.userId);
    console.log(`[${level}] ${event}` + (doc.username ? ` user=${doc.username}` : '') + (doc.message ? ` ${String(doc.message).slice(0, 500)}` : ''));
    L.insertOne(doc).catch(e => console.error('Could not save log:', e.message));
  }

  // One line per API request in Render → Logs (no passwords, tokens or progress data).
  function requestLogger(req, res, next) {
    if (req.path === '/api/health' || req.originalUrl.startsWith('/api/logs?') || req.originalUrl === '/api/logs') return next();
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

  // Latest logs for the in-app viewer. filter: level ("error", "warn", "info", "debug"), event, username, q (text)
  async function recent({ level, event, username, q, limit }) {
    const f = {};
    const order = ['debug', 'info', 'warn', 'error'];
    if (level && order.includes(level)) f.level = { $in: order.slice(order.indexOf(level)) };
    if (event) f.event = { $regex: '^' + String(event).replace(/[^\w.]/g, '') };
    if (username) f.username = String(username).toLowerCase();
    if (q) f.message = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80), $options: 'i' };
    return L.find(f, { projection: { _id: 0, ip: 0 } }).sort({ at: -1 }).limit(Math.min(Number(limit) || 200, 500)).toArray();
  }

  return {
    setup, requestLogger, recent,
    debug: (e, d) => log('debug', e, d),
    info: (e, d) => log('info', e, d),
    warn: (e, d) => log('warn', e, d),
    error: (e, d) => log('error', e, d)
  };
}

module.exports = { createLogger };
