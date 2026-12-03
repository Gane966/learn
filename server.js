'use strict';
const path = require('path');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { MongoClient, ObjectId } = require('mongodb');
const { mergeState } = require('./shared/merge.js');
const { setupNewQuestionCollections, newQuestionRoutes } = require('./newQuestions.js');
const TOPICS = require('./shared/topics.json');
const { createLogger } = require('./logger.js');
const { buildSummary } = require('./summary.js');
const GITHUB_REPO = process.env.GITHUB_REPO || 'Gane966/learn';

// ===== Your settings: paste your MongoDB connection string between the quotes =====
// (Settings on Render, if you add them, take priority over these.)
const LOCAL_MONGODB_URI = 'PASTE-YOUR-MONGODB-CONNECTION-STRING-HERE';
const LOCAL_JWT_SECRET = ''; // Render creates this for you; only fill in if you run the server elsewhere
// ================================================================================

const env = process.env;
const MONGODB_URI = env.MONGODB_URI || (LOCAL_MONGODB_URI.startsWith('mongodb') ? LOCAL_MONGODB_URI : '');
const JWT_SECRET = env.JWT_SECRET || LOCAL_JWT_SECRET;
const DB_NAME = env.DB_NAME || 'lineclear';
const PORT = env.PORT || 3000;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Missing settings: add MONGODB_URI (your MongoDB connection string) and JWT_SECRET in Render → Environment.');
  process.exit(1);
}

/* ---------- database layout ----------
   apps      one document per job profile (RRB Station Master today, more later)
   users     one document per person (username + hashed password)
   progress  one document per user per app (streak, days, scores, mistake book)        */
const SCHEMAS = {
  apps: {
    bsonType: 'object',
    required: ['_id', 'name', 'active'],
    properties: {
      _id: { bsonType: 'string', description: 'app id, e.g. rrb-station-master' },
      name: { bsonType: 'string' },
      exam: { bsonType: 'string' },
      category: { bsonType: 'string' },
      planDays: { bsonType: 'number' },
      durationMinutes: { bsonType: 'number' },
      totalMarks: { bsonType: 'number' },
      negativeMarking: { bsonType: 'string' },
      sections: { bsonType: 'array' },
      topics: { bsonType: 'array' },
      active: { bsonType: 'bool' },
      version: { bsonType: 'number' }
    }
  },
  users: {
    bsonType: 'object',
    required: ['username', 'passwordHash', 'createdAt'],
    properties: {
      username: { bsonType: 'string', minLength: 3, maxLength: 30 },
      name: { bsonType: 'string', maxLength: 60 },
      passwordHash: { bsonType: 'string' },
      createdAt: { bsonType: 'date' },
      lastLoginAt: { bsonType: 'date' },
      logsSeenAt: { bsonType: 'date' }
    }
  },
  progress: {
    bsonType: 'object',
    required: ['userId', 'appId', 'state', 'updatedAt'],
    properties: {
      userId: { bsonType: 'objectId' },
      username: { bsonType: 'string' },
      appId: { bsonType: 'string' },
      state: { bsonType: 'object' },
      summary: { bsonType: 'object' },
      updatedAt: { bsonType: 'date' },
      createdAt: { bsonType: 'date' }
    }
  }
};

const SEED_APPS = [{
  _id: 'rrb-station-master',
  name: 'RRB Station Master',
  exam: 'RRB Station Master CBT (CEN 08/2026)',
  category: 'Railways',
  planDays: 41,
  durationMinutes: 120,
  totalMarks: 100,
  negativeMarking: '1/3 mark per wrong answer',
  sections: [
    { key: 'A', name: 'Basic Science & Mathematics', marks: 30 },
    { key: 'B', name: 'Data Analysis & Interpretation', marks: 30 },
    { key: 'C', name: 'Logical Capability & English Reading Comprehension', marks: 20 },
    { key: 'D', name: 'Mental Reasoning', marks: 20 }
  ],
  active: true,
  version: 1
}];

async function setupDatabase(db) {
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name));
  for (const [name, schema] of Object.entries(SCHEMAS)) {
    const validator = { $jsonSchema: schema };
    if (!existing.has(name)) {
      await db.createCollection(name, { validator, validationLevel: 'moderate' });
      console.log('Created collection', name);
    } else {
      // Changing rules needs admin rights; the existing rules of these collections still accept current documents.
      await db.command({ collMod: name, validator, validationLevel: 'moderate' })
        .catch(e => console.log(`[info] db.rules Kept the existing rules of ${name} (${/not allowed|not authorized/i.test(e.message) ? 'changing them needs admin rights; not required' : e.message})`));
    }
  }
  await db.collection('users').createIndex({ username: 1 }, { unique: true });
  await db.collection('progress').createIndex({ userId: 1, appId: 1 }, { unique: true });
  for (const app of SEED_APPS) {
    const { _id, ...fields } = app;
    await db.collection('apps').updateOne({ _id }, { $setOnInsert: { ...fields, createdAt: new Date() } }, { upsert: true });
  }
  // Keep the topic list of the RRB Station Master app up to date.
  await db.collection('apps').updateOne({ _id: 'rrb-station-master' }, { $set: { topics: TOPICS.map(t => ({ id: t.id, name: t.name, section: t.sec })) } });
  await setupNewQuestionCollections(db, { info: (e, d) => console.log(`[info] ${e} ${d.message}`), error: (e, d) => console.log(`[error] ${e} ${d.message}`) });
  // Give every progress document a readable username and summary (rebuilt on each sync).
  const names = new Map((await db.collection('users').find({}, { projection: { username: 1 } }).toArray()).map(u => [String(u._id), u.username]));
  let n = 0;
  for (const p of await db.collection('progress').find({}).toArray()) {
    const username = names.get(String(p.userId)) || '(deleted user)';
    await db.collection('progress').updateOne({ _id: p._id }, { $set: { username, summary: buildSummary(p.state, username) } });
    n++;
  }
  if (n) console.log(`Readable summaries refreshed for ${n} progress documents`);
}

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(DB_NAME);
  await setupDatabase(db);
  const logger = createLogger(db);
  await logger.setup();
  const Apps = db.collection('apps'), Users = db.collection('users'), Progress = db.collection('progress');

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use('/api', cors());
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', logger.requestLogger);

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many attempts. Wait 15 minutes and try again.' } });

  const token = u => jwt.sign({ sub: String(u._id), u: u.username }, JWT_SECRET, { expiresIn: '180d' });
  const publicUser = u => ({ username: u.username, name: u.name || '' });
  function requireUser(req, res, next) {
    const m = (req.get('authorization') || '').match(/^Bearer (.+)$/);
    if (!m) return res.status(401).json({ error: 'Sign in required.' });
    try {
      const p = jwt.verify(m[1], JWT_SECRET);
      req.user = { id: new ObjectId(p.sub), username: p.u };
      next();
    } catch (e) {
      res.status(401).json({ error: 'Your session has expired. Sign in again.' });
    }
  }
  const appCache = new Map();
  async function appExists(id) {
    if (appCache.has(id)) return appCache.get(id);
    const ok = !!(await Apps.findOne({ _id: id, active: true }, { projection: { _id: 1 } }));
    appCache.set(id, ok); setTimeout(() => appCache.delete(id), 5 * 60 * 1000);
    return ok;
  }

  app.get('/api/health', (req, res) => res.json({ ok: true, version: (process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7) }));

  app.get('/api/apps', async (req, res) => {
    res.json({ apps: await Apps.find({ active: true }).sort({ name: 1 }).toArray() });
  });

  app.post('/api/auth/register', authLimiter, async (req, res) => {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const name = String(req.body.name || '').trim().slice(0, 60);
    if (!/^[a-z0-9_.]{3,30}$/.test(username)) return res.status(400).json({ error: 'Username must be 3–30 letters, numbers, dots or underscores.' });
    if (password.length < 6 || password.length > 100) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    const doc = { username, name, passwordHash: await bcrypt.hash(password, 10), createdAt: new Date(), lastLoginAt: new Date() };
    try {
      const r = await Users.insertOne(doc);
      doc._id = r.insertedId;
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ error: 'That username is taken. Try another, or sign in.' });
      throw e;
    }
    logger.info('auth.register', { username, userId: doc._id, ip: req.ip });
    res.status(201).json({ token: token(doc), user: publicUser(doc) });
  });

  app.post('/api/auth/login', authLimiter, async (req, res) => {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const u = await Users.findOne({ username });
    if (!u || !(await bcrypt.compare(password, u.passwordHash))) {
      logger.warn('auth.login_failed', { username, ip: req.ip });
      return res.status(401).json({ error: 'Wrong username or password.' });
    }
    logger.info('auth.login', { username, userId: u._id, ip: req.ip });
    await Users.updateOne({ _id: u._id }, { $set: { lastLoginAt: new Date() } });
    res.json({ token: token(u), user: publicUser(u) });
  });

  app.get('/api/me', requireUser, async (req, res) => {
    const u = await Users.findOne({ _id: req.user.id });
    if (!u) return res.status(401).json({ error: 'Account not found. Sign in again.' });
    res.json({ user: publicUser(u) });
  });

  app.get('/api/progress/:appId', requireUser, async (req, res) => {
    if (!(await appExists(req.params.appId))) return res.status(404).json({ error: 'Unknown app.' });
    const doc = await Progress.findOne({ userId: req.user.id, appId: req.params.appId });
    logger.debug('progress.load', { username: req.user.username, appId: req.params.appId, message: doc ? 'progress found' : 'no saved progress yet' });
    res.json({ state: doc ? doc.state : null });
  });

  // Send this device's copy; the server merges it with the saved copy and returns the result.
  app.put('/api/progress/:appId', requireUser, async (req, res) => {
    const appId = req.params.appId;
    if (!(await appExists(appId))) return res.status(404).json({ error: 'Unknown app.' });
    const incoming = req.body && req.body.state;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return res.status(400).json({ error: 'Missing progress data.' });
    if (JSON.stringify(incoming).length > 400000) return res.status(413).json({ error: 'Progress data is too large.' });
    delete incoming.owner;
    const doc = await Progress.findOne({ userId: req.user.id, appId });
    const merged = mergeState(doc ? doc.state : null, incoming);
    await Progress.updateOne(
      { userId: req.user.id, appId },
      { $set: { username: req.user.username, state: merged, summary: buildSummary(merged, req.user.username), updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    const days = Object.keys(merged.days || {}).length;
    logger.debug('progress.sync', { username: req.user.username, appId, message: `synced: ${days} days cleared, ${(merged.dates || []).length} study dates, ${(merged.mistakes || []).length} mistakes, ${(merged.mocks || []).length} tests`, details: { days, incomingUpdatedAt: incoming.updatedAt || 0, savedBefore: !!doc } });
    res.json({ state: merged });
  });

  newQuestionRoutes({ app, db, requireUser, appExists, logger });

  // Server errors (Review → Server errors). Only admins can see, be notified about and delete them.
  // ADMIN_USERS (comma-separated usernames) overrides the default admin.
  const ADMINS = String(process.env.ADMIN_USERS || 'gabbar').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const isAdmin = u => ADMINS.includes(String(u || '').toLowerCase());
  const adminOnly = (req, res, next) => isAdmin(req.user.username) ? next() : res.status(403).json({ error: 'Only the admin can see server errors.' });

  // Notification data for the app: how many stored errors, whether storage is full, how many are new.
  app.get('/api/logs/status', requireUser, async (req, res) => {
    if (!isAdmin(req.user.username)) return res.json({ admin: false });
    const u = await Users.findOne({ _id: req.user.id }, { projection: { logsSeenAt: 1 } });
    res.json({ admin: true, ...(await logger.status(u && u.logsSeenAt)) });
  });
  app.get('/api/logs', requireUser, adminOnly, async (req, res) => {
    res.json({ logs: await logger.recent(req.query), ...(await logger.status(new Date())) });
  });
  app.post('/api/logs/seen', requireUser, adminOnly, async (req, res) => {
    await Users.updateOne({ _id: req.user.id }, { $set: { logsSeenAt: new Date() } });
    res.json({ ok: true });
  });
  app.delete('/api/logs', requireUser, adminOnly, async (req, res) => {
    const ids = req.body && req.body.all === true ? 'all' : (Array.isArray(req.body && req.body.ids) ? req.body.ids.map(String).slice(0, 1000) : []);
    if (ids !== 'all' && !ids.length) return res.status(400).json({ error: 'Nothing selected to delete.' });
    const deleted = await logger.remove(ids);
    console.log(`[info] logs.delete user=${req.user.username} deleted ${deleted} error entr${deleted === 1 ? 'y' : 'ies'}`);
    res.json({ deleted, ...(await logger.status(new Date())) });
  });

  // Errors from the phone or laptop app are sent here so they appear in the logs.
  const clientLogLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many reports.' } });
  app.post('/api/logs/client', clientLogLimiter, (req, res) => {
    const b = req.body || {};
    let username;
    const m = (req.get('authorization') || '').match(/^Bearer (.+)$/);
    if (m) { try { username = jwt.verify(m[1], JWT_SECRET).u; } catch (e) { /* not signed in */ } }
    logger.error('client.error', {
      username, platform: String(b.platform || '').slice(0, 20), version: String(b.version || '').slice(0, 20),
      message: String(b.message || '').slice(0, 500), details: { stack: String(b.stack || '').slice(0, 2000), view: String(b.view || '').slice(0, 50) }, ip: req.ip
    });
    res.json({ ok: true });
  });

  // Latest Android version, for the in-app "update available" message (cached for 10 minutes).
  let versionCache = { at: 0, data: null };
  app.get('/api/app-version', async (req, res) => {
    if (Date.now() - versionCache.at < 10 * 60 * 1000 && versionCache.data) return res.json(versionCache.data);
    try {
      const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers: { 'User-Agent': 'lineclear-server', Accept: 'application/vnd.github+json' } });
      const j = await r.json();
      const mm = String(j.name || '').match(/build (\d+)/);
      versionCache = { at: Date.now(), data: { versionCode: mm ? Number(mm[1]) : null, url: `https://github.com/${GITHUB_REPO}/releases/latest/download/LineClear.apk`, publishedAt: j.published_at || null } };
      res.json(versionCache.data);
    } catch (e) {
      res.json({ versionCode: null });
    }
  });

  // The web app (laptop browser) is served from the same address.
  app.get('/config.js', (req, res) => res.type('application/javascript').set('Cache-Control', 'no-store').send("window.LC_CONFIG={api:''};"));
  app.use(express.static(path.join(__dirname, 'web'), { index: 'index.html', maxAge: '10m' }));

  app.use((err, req, res, next) => {
    logger.error('server.error', { username: req.user && req.user.username, message: err.message, details: { path: req.originalUrl, stack: String(err.stack || '').slice(0, 2000) } });
    res.status(500).json({ error: 'Something went wrong on the server. Try again.' });
  });

  app.listen(PORT, () => logger.info('server.start', { message: `Line Clear server ${(process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7)} running on port ${PORT}; new questions via ${process.env.GEMINI_API_KEY ? 'Gemini' : process.env.ANTHROPIC_API_KEY ? 'Claude' : 'NOT SET UP (no GEMINI_API_KEY)'}` }));
}

main().catch(err => {
  console.error('Could not start:', err.message);
  process.exit(1);
});
