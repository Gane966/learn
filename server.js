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
      lastLoginAt: { bsonType: 'date' }
    }
  },
  progress: {
    bsonType: 'object',
    required: ['userId', 'appId', 'state', 'updatedAt'],
    properties: {
      userId: { bsonType: 'objectId' },
      appId: { bsonType: 'string' },
      state: { bsonType: 'object' },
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
      await db.command({ collMod: name, validator, validationLevel: 'moderate' }).catch(e => console.warn('Could not update rules for', name, e.message));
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
  await setupNewQuestionCollections(db);
}

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(DB_NAME);
  await setupDatabase(db);
  const Apps = db.collection('apps'), Users = db.collection('users'), Progress = db.collection('progress');

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use('/api', cors());
  app.use(express.json({ limit: '1mb' }));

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

  app.get('/api/health', (req, res) => res.json({ ok: true }));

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
    res.status(201).json({ token: token(doc), user: publicUser(doc) });
  });

  app.post('/api/auth/login', authLimiter, async (req, res) => {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const u = await Users.findOne({ username });
    if (!u || !(await bcrypt.compare(password, u.passwordHash))) return res.status(401).json({ error: 'Wrong username or password.' });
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
      { $set: { state: merged, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    res.json({ state: merged });
  });

  newQuestionRoutes({ app, db, requireUser, appExists });

  // The web app (laptop browser) is served from the same address.
  app.get('/config.js', (req, res) => res.type('application/javascript').set('Cache-Control', 'no-store').send("window.LC_CONFIG={api:''};"));
  app.use(express.static(path.join(__dirname, 'web'), { index: 'index.html', maxAge: '10m' }));

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server. Try again.' });
  });

  app.listen(PORT, () => console.log('Line Clear server running on port', PORT));
}

main().catch(err => {
  console.error('Could not start:', err.message);
  process.exit(1);
});
