'use strict';
/* Application logs: every API request is printed to Render's Logs, and important events
   (sign-ups, sign-ins, failed sign-ins, new-question requests and jobs, server errors and
   errors reported by the phone/laptop app) are also stored in MongoDB → app_logs for 30 days. */
const KEEP_DAYS = 30;

function createLogger(db) {
  const L = db.collection('app_logs');

  async function setup() {
    const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name);
    if (!names.includes('app_logs')) { await db.createCollection('app_logs'); console.log('Created collection app_logs'); }
    await L.createIndex({ at: 1 }, { expireAfterSeconds: KEEP_DAYS * 24 * 3600 });   // auto-delete after 30 days
    await L.createIndex({ level: 1, at: -1 });
    await L.createIndex({ event: 1, at: -1 });
  }

  function log(level, event, data) {
    data = data || {};
    const doc = { level, event, at: new Date() };
    for (const k of ['username', 'userId', 'appId', 'platform', 'version', 'message', 'details', 'ip']) {
      if (data[k] !== undefined && data[k] !== null && data[k] !== '') doc[k] = data[k];
    }
    console.log(`[${level}] ${event}` + (doc.username ? ` user=${doc.username}` : '') + (doc.message ? ` ${String(doc.message).slice(0, 300)}` : ''));
    L.insertOne(doc).catch(e => console.error('Could not save log:', e.message));
  }

  // One line per API request in Render → Logs (no passwords, tokens or progress data).
  function requestLogger(req, res, next) {
    if (req.path === '/api/health') return next();
    const t = Date.now();
    res.on('finish', () => {
      const who = req.user ? req.user.username : '-';
      console.log(`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Date.now() - t}ms user=${who}`);
    });
    next();
  }

  return {
    setup, requestLogger,
    info: (e, d) => log('info', e, d),
    warn: (e, d) => log('warn', e, d),
    error: (e, d) => log('error', e, d)
  };
}

module.exports = { createLogger };
