'use strict';
const path = require('path');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { MongoClient, ObjectId } = require('mongodb');
const { mergeState, mergeItems, sumScreenTime } = require('./shared/merge.js');
const { setupNewQuestionCollections, newQuestionRoutes } = require('./newQuestions.js');
const TOPICS = require('./shared/topics.json');
const { createLogger } = require('./logger.js');
const { buildSummary, buildInterviewSummary } = require('./summary.js');
const { setupAccess, createAccess, accessRoutes } = require('./access.js');
const INTERVIEW_CONTENT = require('./interview/index.js');
const quotes = require('./quotes.js');
const RRB = 'rrb-station-master', INTERVIEW = 'backend-ai-interview';
const summaryFor = (appId, state, username) => (appId === INTERVIEW ? buildInterviewSummary : buildSummary)(state, username);
const mergeFor = appId => appId === INTERVIEW ? mergeItems : mergeState;
const GITHUB_REPO = process.env.GITHUB_REPO || 'Gane966/learn';
// Usernames that are always given the admin role (others are customers). Set ADMIN_USERS in Render to change.
const ADMINS = String(process.env.ADMIN_USERS || 'gabbar').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const roleFor = username => ADMINS.includes(String(username || '').toLowerCase()) ? 'admin' : 'customer';
const THEMES = ['system', 'light', 'dark'];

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
   progress  one document per user per app (streak, days, scores, mistake book)
   app_access  who asked to use an app that needs the admin's approval, and the decision (see access.js) */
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
      logsSeenAt: { bsonType: 'date' },
      role: { enum: ['admin', 'customer'] },
      preferences: { bsonType: 'object' }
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
  version: 1,
  shortName: 'Line Clear 40', about: 'RRB Station Master exam: 40-day plan and mock tests', page: 'index.html', requiresApproval: false
}, {
  _id: INTERVIEW,
  name: 'Merge Ready: Senior Backend + AI interview',
  exam: 'Week 1: Python, DSA, FastAPI, SQL, concurrency, security, system design',
  category: 'Software interviews',
  planDays: 7,
  durationMinutes: 180,
  totalMarks: 100,
  negativeMarking: 'none',
  sections: [
    { key: 'A', name: 'Python and concurrency', marks: 15 },
    { key: 'B', name: 'DSA coding', marks: 25 },
    { key: 'C', name: 'API, SQL, security', marks: 20 },
    { key: 'D', name: 'System design', marks: 25 },
    { key: 'E', name: 'Project defense and incident response', marks: 15 }
  ],
  active: true,
  version: 1,
  shortName: 'Merge Ready', about: 'Senior Backend + AI interview: 7-day plan, code consoles and a 3-hour exam', page: 'interview.html', requiresApproval: true
}];
const REGISTRY = new Map(SEED_APPS.map(a => [a._id, a]));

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
  await setupAccess(db);
  await setupNewQuestionCollections(db, { info: (e, d) => console.log(`[info] ${e} ${d.message}`), error: (e, d) => console.log(`[error] ${e} ${d.message}`) });
  // Give every progress document a readable username and summary (rebuilt on each sync).
  const names = new Map((await db.collection('users').find({}, { projection: { username: 1 } }).toArray()).map(u => [String(u._id), u.username]));
  let n = 0;
  for (const p of await db.collection('progress').find({}).toArray()) {
    const username = names.get(String(p.userId)) || '(deleted user)';
    await db.collection('progress').updateOne({ _id: p._id }, { $set: { username, summary: summaryFor(p.appId, p.state, username) } });
    n++;
  }
  if (n) console.log(`Readable summaries refreshed for ${n} progress documents`);
  // Every user has a role: admin for the usernames in ADMIN_USERS, customer otherwise.
  let roles = 0;
  for (const u of await db.collection('users').find({}, { projection: { username: 1, role: 1 } }).toArray()) {
    const want = roleFor(u.username) === 'admin' ? 'admin' : (u.role || 'customer');
    if (u.role !== want) { await db.collection('users').updateOne({ _id: u._id }, { $set: { role: want } }); roles++; }
  }
  if (roles) console.log(`[info] users.roles Set the role of ${roles} user(s) (admins: ${ADMINS.join(', ')})`);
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
  // Express 4 doesn't catch errors thrown in async routes: the request would hang and the error would never
  // be logged. Send every such error to the error handler at the bottom (logged in app_logs, 500 reply).
  for (const m of ['get', 'post', 'patch', 'put', 'delete']) {
    const orig = app[m].bind(app);
    app[m] = (route, ...fns) => (fns.length ? orig(route, ...fns.map(fn => typeof fn === 'function' && fn.length < 4 ? (req, res, next) => { try { const r = fn(req, res, next); if (r && typeof r.catch === 'function') r.catch(next); } catch (e) { next(e); } } : fn)) : orig(route));
  }
  process.on('unhandledRejection', e => logger.error('server.unhandled', { message: String((e && e.message) || e).slice(0, 500), details: { stack: String((e && e.stack) || '').slice(0, 2000) } }));
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use('/api', cors());
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', logger.requestLogger);

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many attempts. Wait 15 minutes and try again.' } });

  const token = u => jwt.sign({ sub: String(u._id), u: u.username }, JWT_SECRET, { expiresIn: '180d' });
  const publicUser = u => ({ username: u.username, name: u.name || '', role: u.role || roleFor(u.username), theme: (u.preferences && u.preferences.theme) || 'system' });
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
  const isAdminId = async id => { const u = await Users.findOne({ _id: id }, { projection: { role: 1, username: 1 } }); return !!u && (u.role || roleFor(u.username)) === 'admin'; };
  const adminOnly = async (req, res, next) => (await isAdminId(req.user.id)) ? next() : res.status(403).json({ error: 'Only the admin can do this.' });
  const access = createAccess({ db, isAdminId, registry: REGISTRY });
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
    const doc = { username, name, role: roleFor(username), preferences: { theme: 'system' }, passwordHash: await bcrypt.hash(password, 10), createdAt: new Date(), lastLoginAt: new Date() };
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

  // Profile page: details, role, theme, apps used and question stats.
  app.get('/api/me', requireUser, async (req, res) => {
    const u = await Users.findOne({ _id: req.user.id });
    if (!u) return res.status(401).json({ error: 'Account not found. Sign in again.' });
    const progress = await Progress.find({ userId: u._id }).toArray();
    const apps = new Map((await Apps.find({}).toArray()).map(a => [a._id, { ...(SEED_APPS.find(x => x._id === a._id) || {}), ...a }]));
    const used = progress.map(p => {
      const a = apps.get(p.appId) || { name: p.appId };
      const days = p.appId === INTERVIEW ? ((p.summary && p.summary.daysCleared) || 0) : Object.keys((p.state && p.state.days) || {}).length;
      const st = sumScreenTime((p.state && p.state.st) || {}), recent = {};
      for (const d of Object.keys(st).sort().slice(-31)) recent[d] = st[d];
      return { id: p.appId, name: a.name, exam: a.exam || '', planDays: a.planDays || null, daysCleared: days, firstUsed: p.createdAt || null, lastUsed: p.updatedAt || null, screenTime: recent };
    }).sort((x, y) => new Date(y.lastUsed || 0) - new Date(x.lastUsed || 0));
    const available = [...apps.values()].filter(a => a.active && !used.some(x => x.id === a._id)).map(a => ({ id: a._id, name: a.name, exam: a.exam || '' }));
    const UNQ = db.collection('user_new_questions');
    const newAnswered = await UNQ.countDocuments({ userId: u._id, answeredAt: { $exists: true } });
    const newRight = await UNQ.countDocuments({ userId: u._id, answeredAt: { $exists: true }, result: 'right' });
    logger.debug('profile.view', { username: u.username, message: `profile: ${used.length} app(s) used` });
    res.json({
      user: { ...publicUser(u), createdAt: u.createdAt || null, lastLoginAt: u.lastLoginAt || null },
      apps: used, availableApps: available, questions: { newAnswered, newRight }
    });
  });

  app.patch('/api/me', requireUser, async (req, res) => {
    const set = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name || '').trim().slice(0, 60);
      if (!name) return res.status(400).json({ error: 'Enter a name.' });
      set.name = name;
    }
    if (req.body.theme !== undefined) {
      if (!THEMES.includes(req.body.theme)) return res.status(400).json({ error: 'Unknown theme.' });
      set['preferences.theme'] = req.body.theme;
    }
    if (!Object.keys(set).length) return res.status(400).json({ error: 'Nothing to change.' });
    await Users.updateOne({ _id: req.user.id }, { $set: set });
    logger.info('profile.update', { username: req.user.username, message: `changed ${Object.keys(set).join(', ')}` });
    res.json({ user: publicUser(await Users.findOne({ _id: req.user.id })) });
  });

  app.post('/api/me/password', requireUser, authLimiter, async (req, res) => {
    const current = String(req.body.current || ''), next = String(req.body.next || '');
    const u = await Users.findOne({ _id: req.user.id });
    if (!u || !(await bcrypt.compare(current, u.passwordHash))) return res.status(400).json({ error: 'Your current password is not correct.' });
    if (next.length < 6 || next.length > 100) return res.status(400).json({ error: 'The new password must be at least 6 characters.' });
    await Users.updateOne({ _id: u._id }, { $set: { passwordHash: await bcrypt.hash(next, 10) } });
    logger.info('auth.password_changed', { username: u.username, message: 'password changed' });
    res.json({ ok: true });
  });

  app.get('/api/progress/:appId', requireUser, access.guard, async (req, res) => {
    if (!(await appExists(req.params.appId))) return res.status(404).json({ error: 'Unknown app.' });
    const doc = await Progress.findOne({ userId: req.user.id, appId: req.params.appId });
    logger.debug('progress.load', { username: req.user.username, appId: req.params.appId, message: doc ? 'progress found' : 'no saved progress yet' });
    res.json({ state: doc ? doc.state : null });
  });

  // Send this device's copy; the server merges it with the saved copy and returns the result.
  app.put('/api/progress/:appId', requireUser, access.guard, async (req, res) => {
    const appId = req.params.appId;
    if (!(await appExists(appId))) return res.status(404).json({ error: 'Unknown app.' });
    const incoming = req.body && req.body.state;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return res.status(400).json({ error: 'Missing progress data.' });
    if (JSON.stringify(incoming).length > 400000) return res.status(413).json({ error: 'Progress data is too large.' });
    delete incoming.owner;
    const doc = await Progress.findOne({ userId: req.user.id, appId });
    const merged = mergeFor(appId)(doc ? doc.state : null, incoming);
    await Progress.updateOne(
      { userId: req.user.id, appId },
      { $set: { username: req.user.username, state: merged, summary: summaryFor(appId, merged, req.user.username), updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    const days = appId === INTERVIEW ? Object.keys(merged.items || {}).length : Object.keys(merged.days || {}).length;
    logger.debug('progress.sync', { username: req.user.username, appId, message: `synced: ${days} ${appId === INTERVIEW ? 'records' : 'days cleared'}, ${(merged.dates || []).length} study dates, ${(merged.mistakes || []).length} mistakes, ${(merged.mocks || []).length} tests`, details: { days, incomingUpdatedAt: incoming.updatedAt || 0, savedBefore: !!doc } });
    res.json({ state: merged });
  });

  accessRoutes({ app, access, registry: REGISTRY, Apps, Users, requireUser, adminOnly, isAdminId, logger });

  // Merge Ready's lessons, questions, problems and exam. Only for users the admin has approved.
  /* Daily focus quote. One document per app per day in daily_quotes, written by the 12:00 AM IST job; if the
     server was asleep at midnight (free Render plan), the first visit of the day writes it instead. The job keeps
     writing an app's quote while at least one of its users hasn't finished the plan. */
  const APP_NAMES = { [RRB]: 'RRB Station Master', [INTERVIEW]: 'Merge Ready' };
  const planOf = p => { const sm = (p && p.summary) || {}; const planDays = sm.planDays || (p && p.appId === INTERVIEW ? 7 : 41); return { cleared: sm.daysCleared || 0, planDays, done: (sm.daysCleared || 0) >= planDays }; };
  async function quoteJob(by) {
    const made = [];
    for (const appId of [RRB, INTERVIEW]) {
      const rows = await Progress.find({ appId }, { projection: { summary: 1, appId: 1 } }).toArray();
      if (rows.length && rows.every(r => planOf(r).done)) continue;          // everyone has finished this plan
      const r = await quotes.ensureQuote(db, appId, APP_NAMES[appId], by);
      if (r.created) made.push(APP_NAMES[appId]);
    }
    if (made.length) logger.info('quotes.daily', { message: `Saved today's quote (${quotes.istDate()}) for ${made.join(' and ')} (${by})` });
  }
  quoteJob('server start').catch(e => logger.error('quotes.daily', { message: 'Could not save the daily quote: ' + e.message }));
  const wait = quotes.scheduleMidnight(quoteJob, e => logger.error('quotes.daily', { message: 'Midnight quote job failed: ' + e.message }));
  console.log(`[info] quotes.daily Next quote job at 12:00 AM IST, in ${Math.round(wait / 60000)} minutes`);

  app.get('/api/quote/:appId', requireUser, access.guard, async (req, res) => {
    const appId = req.params.appId;
    if (!APP_NAMES[appId]) return res.status(404).json({ error: 'Unknown app.' });
    const plan = planOf(await Progress.findOne({ userId: req.user.id, appId }, { projection: { summary: 1, appId: 1 } }) || { appId });
    if (plan.done) return res.json({ planDone: true, ...plan });
    const { doc } = await quotes.ensureQuote(db, appId, APP_NAMES[appId], 'first visit: ' + req.user.username);
    res.json({ planDone: false, ...plan, date: doc.date, text: doc.text, focusTip: doc.focusTip });
  });

  app.get('/api/content/:appId', requireUser, access.guard, (req, res) => {
    if (req.params.appId !== INTERVIEW) return res.status(404).json({ error: 'Unknown app.' });
    res.set('Cache-Control', 'private, no-cache').json(INTERVIEW_CONTENT);
  });

  // Merge Ready users at a glance (admin only).
  app.get('/api/admin/interview-users', requireUser, adminOnly, async (req, res) => {
    const rows = await Progress.find({ appId: INTERVIEW }, { projection: { summary: 1, userId: 1, updatedAt: 1 } }).toArray();
    const people = new Map((await Users.find({ _id: { $in: rows.map(r => r.userId) } }, { projection: { name: 1, username: 1 } }).toArray()).map(u => [String(u._id), u]));
    res.json({ users: rows.filter(r => people.has(String(r.userId))).map(r => {
      const u = people.get(String(r.userId)), s = r.summary || {}, finals = (s.exams || []).filter(e => e.test === 'Final exam');
      return { username: u.username, name: u.name || u.username, daysCleared: s.daysCleared || 0, streak: s.currentStreakDays || 0, answered: s.totalAnswered || 0, accuracy: s.overallAccuracy || null,
        solved: s.problemsSolved || 0, spoken: s.interviewAnswersPractised || 0, bestExam: finals.length ? Math.max(...finals.map(e => e.marks)) : null, exams: finals.length,
        minutes7: (s.screenTime && s.screenTime.last7Days && s.screenTime.last7Days.totalMinutes) || 0, lastActive: r.updatedAt || null };
    }).sort((a, b) => new Date(b.lastActive || 0) - new Date(a.lastActive || 0)) });
  });

  // The question bank belongs to the RRB app.
  newQuestionRoutes({ app, db, requireUser, appExists: async id => id !== INTERVIEW && appExists(id), logger });

  // Server errors (Review → Server errors). Only admins can see, be notified about and delete them.
  // ADMIN_USERS (comma-separated usernames) overrides the default admin.

  // All users at a glance (admin only): account, where each one is in the plan, streak, scores, study time.
  // Built from each progress document's readable summary (rebuilt here if it is missing).
  app.get('/api/admin/users', requireUser, adminOnly, async (req, res) => {
    const users = await Users.find({}, { projection: { passwordHash: 0 } }).toArray();
    const progress = await Progress.find({ appId: RRB }).toArray();   // this page is about the RRB plan
    const bankBy = new Map();             // question-bank answers per user
    for (const r of await db.collection('user_new_questions').find({ answeredAt: { $exists: true } }, { projection: { userId: 1, result: 1 } }).toArray()) {
      const b = bankBy.get(String(r.userId)) || { answered: 0, right: 0 };
      b.answered++; if (r.result === 'right') b.right++; bankBy.set(String(r.userId), b);
    }
    const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5);
    const pct = x => { const n = parseFloat(x); return isNaN(n) ? null : n; };
    const rows = users.map(u => {
      const mine = progress.filter(p => String(p.userId) === String(u._id)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      const apps = mine.map(p => {
        const sm = p.summary && p.summary.days ? p.summary : buildSummary(p.state || {}, u.username);
        const days = sm.days || [], last = days[days.length - 1] || null, recent = days.slice(-5);
        const full = (sm.tests || []).filter(t => t.test === 'full' || t.test === 'exam');
        const topics = (sm.topics || []).filter(t => t.answered >= 5).map(t => ({ topic: t.topic, answered: t.answered, accuracy: pct(t.accuracy) })).sort((a, b) => a.accuracy - b.accuracy);
        const st = sm.screenTime || {};
        return {
          appId: p.appId, daysCleared: sm.daysCleared || 0, planDays: sm.planDays || 41, nextDay: sm.nextDay || 1,
          streak: sm.currentStreakDays || 0, best: sm.bestStreakDays || 0, lastStudied: sm.lastStudied || null,
          answered: sm.totalAnswered || 0, accuracy: pct(sm.overallAccuracy),
          lastDay: last ? { day: last.day, date: last.date, marks: last.marks, outOf: last.outOf, timeMinutes: last.timeMinutes || null } : null,
          avgRecent: recent.length ? Math.round(recent.reduce((a, d) => a + d.marks / (d.outOf || 30) * 100, 0) / recent.length) : null,
          bestMock: full.length ? Math.max(...full.map(t => t.marks)) : null, tests: (sm.tests || []).slice(-8),
          mistakes: (sm.mistakeBook && sm.mistakeBook.total) || 0, readLater: (sm.readLater || []).length,
          screen: { todayMin: (st.today && st.today.totalMinutes) || 0, todayFocusedMin: (st.today && st.today.focusedMinutes) || 0, avg7: (st.last7Days && st.last7Days.averageMinutesPerDay) || 0 },
          days: days.slice(-10).reverse().map(d => ({ day: d.day, date: d.date, marks: d.marks, outOf: d.outOf, right: d.right, wrong: d.wrong, timeMinutes: d.timeMinutes || null })),
          weakest: topics.slice(0, 3), lastActive: p.updatedAt || null
        };
      });
      const a = apps[0] || null, gap = a && a.lastStudied ? daysBetween(a.lastStudied, todayIST) : null;
      const status = !a || !a.daysCleared ? 'not started' : gap === 0 ? 'studied today' : gap === 1 ? 'studied yesterday' : `missed ${gap - 1} day${gap - 1 === 1 ? '' : 's'}`;
      const b = bankBy.get(String(u._id));
      return { username: u.username, name: u.name || u.username, role: u.role || roleFor(u.username), joined: u.createdAt || null, lastLogin: u.lastLoginAt || null,
        theme: (u.preferences && u.preferences.theme) || 'system', status, app: a, apps: apps.length,
        bank: b ? { answered: b.answered, right: b.right } : { answered: 0, right: 0 } };
    });
    rows.sort((x, y) => new Date((y.app && y.app.lastActive) || y.lastLogin || 0) - new Date((x.app && x.app.lastActive) || x.lastLogin || 0));
    logger.info('admin.users', { username: req.user.username, message: `viewed ${rows.length} users` });
    res.json({ today: todayIST, users: rows });
  });

  // Reported questions: anyone can report a question they think is wrong; the admin hides or dismisses it.
  // Stored readable in question_reports (one document per report).
  const Reports = db.collection('question_reports');
  if (!(await db.listCollections({ name: 'question_reports' }, { nameOnly: true }).toArray()).length) { await db.createCollection('question_reports'); console.log('Created collection question_reports'); }
  await Reports.createIndex({ status: 1, reportedAt: -1 }).catch(() => {});
  const REASONS = { wrong_answer: 'The marked answer is wrong', two_answers: 'More than one option is correct', unclear: 'The question is unclear or has a typo', other: 'Something else' };
  const clip = (x, n) => String(x == null ? '' : x).slice(0, n);
  app.post('/api/question-reports', requireUser, async (req, res) => {
    const b = req.body || {};
    if (!REASONS[b.reason]) return res.status(400).json({ error: 'Pick a reason.' });
    if (!b.question || !Array.isArray(b.options) || b.options.length < 2) return res.status(400).json({ error: 'Missing the question.' });
    const today = await Reports.countDocuments({ userId: req.user.id, reportedAt: { $gte: new Date(Date.now() - 864e5) } });
    if (today >= 50) return res.status(429).json({ error: "That's 50 reports today. Try again tomorrow." });
    const L4 = ['A', 'B', 'C', 'D', 'E'], opts = {};
    b.options.slice(0, 5).forEach((o, i) => { opts[L4[i]] = clip(o, 500); });
    const doc = {
      status: 'open', reason: REASONS[b.reason], note: clip(b.note, 500), topicName: clip(b.topicName, 80), topicId: clip(b.topicId, 40),
      question: clip(b.question, 3000), options: opts, markedAnswer: L4[Number(b.answer)] || '?', yourAnswer: L4[Number(b.chosen)] || null,
      source: ObjectId.isValid(String(b.questionId || '')) ? 'question bank' : 'built-in', reportedBy: req.user.username, reportedAt: new Date(),
      appId: clip(b.appId || 'rrb-station-master', 60), userId: req.user.id,
      ...(ObjectId.isValid(String(b.questionId || '')) ? { questionId: new ObjectId(String(b.questionId)) } : { builtIn: clip(b.builtIn, 80) })
    };
    await Reports.insertOne(doc);
    logger.info('question.reported', { username: req.user.username, message: `${doc.topicName}: ${doc.reason} (${doc.source})` });
    res.json({ ok: true });
  });
  app.get('/api/question-reports', requireUser, adminOnly, async (req, res) => {
    const rows = await Reports.find({ status: 'open' }).sort({ reportedAt: -1 }).limit(100).toArray();
    res.json({ reports: rows.map(r => ({ id: String(r._id), reason: r.reason, note: r.note, topicName: r.topicName, question: r.question, options: r.options, markedAnswer: r.markedAnswer, yourAnswer: r.yourAnswer, source: r.source, reportedBy: r.reportedBy, reportedAt: r.reportedAt, canHide: !!r.questionId })) });
  });
  app.post('/api/question-reports/:id', requireUser, adminOnly, async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Bad report id.' });
    const action = String((req.body && req.body.action) || '');
    if (!['hide', 'dismiss'].includes(action)) return res.status(400).json({ error: 'Unknown action.' });
    const r = await Reports.findOne({ _id: new ObjectId(req.params.id) });
    if (!r) return res.status(404).json({ error: 'Report not found.' });
    if (action === 'hide' && r.questionId) {
      await db.collection('new_questions').updateOne({ _id: r.questionId }, { $set: { status: 'hidden' } });
      await Reports.updateMany({ questionId: r.questionId, status: 'open' }, { $set: { status: 'question hidden', closedAt: new Date(), closedBy: req.user.username } });
    } else await Reports.updateOne({ _id: r._id }, { $set: { status: action === 'hide' ? 'noted (built-in question)' : 'dismissed', closedAt: new Date(), closedBy: req.user.username } });
    logger.info('question.report_closed', { username: req.user.username, message: `${r.topicName}: ${action}` });
    res.json({ ok: true });
  });

  // Notification data for the app: how many stored errors, whether storage is full, how many are new.
  app.get('/api/logs/status', requireUser, async (req, res) => {
    if (!(await isAdminId(req.user.id))) return res.json({ admin: false });
    const u = await Users.findOne({ _id: req.user.id }, { projection: { logsSeenAt: 1 } });
    res.json({ admin: true, ...(await logger.status(u && u.logsSeenAt)), reports: await Reports.countDocuments({ status: 'open' }) });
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
  /* Newest APK build. Read from version.json attached to the GitHub release (a plain download, not the GitHub API,
     whose hourly limit Render's shared address often hits); the API is only a fallback. Failures are not cached. */
  app.get('/api/app-version', async (req, res) => {
    if (Date.now() - versionCache.at < 10 * 60 * 1000 && versionCache.data) return res.json(versionCache.data);
    const url = `https://github.com/${GITHUB_REPO}/releases/latest/download/LineClear.apk`;
    let code = null, publishedAt = null;
    try {
      const r = await fetch(`https://github.com/${GITHUB_REPO}/releases/latest/download/version.json`, { headers: { 'User-Agent': 'lineclear-server' } });
      if (r.ok) { const j = await r.json(); code = Number(j.versionCode) || null; publishedAt = j.builtAt || null; }
    } catch (e) { /* try the API below */ }
    if (!code) try {
      const h = { 'User-Agent': 'lineclear-server', Accept: 'application/vnd.github+json' };
      if (process.env.GITHUB_TOKEN) h.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
      const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers: h });
      const j = await r.json();
      const mm = String(j.name || '').match(/build (\d+)/);
      if (mm) { code = Number(mm[1]); publishedAt = j.published_at || null; }
      else logger.error('app.version', { message: 'GitHub did not return the latest build: ' + String(j.message || r.status).slice(0, 200) });
    } catch (e) { logger.error('app.version', { message: 'Could not check the latest build: ' + e.message }); }
    const data = { versionCode: code, url, publishedAt };
    if (code) versionCache = { at: Date.now(), data };
    res.json(data);
  });

  /* The phone app's pages update themselves: on every open the app fetches this list, downloads the files whose
     hash differs from its copy (from this same server), checks every hash, then switches to them. So a push to
     GitHub reaches phones without installing a new APK. The list is built once per server start (= per deploy). */
  const crypto = require('crypto'), fs = require('fs');
  const WEB = path.join(__dirname, 'web');
  const webManifest = (() => {
    const files = [];
    const walk = dir => { for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) walk(f);
      else { const b = fs.readFileSync(f); files.push({ p: path.relative(WEB, f).split(path.sep).join('/'), h: crypto.createHash('sha256').update(b).digest('hex'), n: b.length }); }
    } };
    walk(WEB);
    const version = crypto.createHash('sha256').update(files.map(x => x.p + ':' + x.h).join('\n')).digest('hex').slice(0, 16);
    return { version, commit: (process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7), files };
  })();
  console.log(`[info] web.manifest Phone pages version ${webManifest.version} (${webManifest.files.length} files)`);
  app.get('/api/web-manifest', (req, res) => res.set('Cache-Control', 'no-store').json(webManifest));

  // The web app (laptop browser) is served from the same address.
  app.get('/config.js', (req, res) => res.type('application/javascript').set('Cache-Control', 'no-store').send("window.LC_CONFIG={api:''};"));
  // Python for the practice console, used if the public copy (jsDelivr) can't be reached.
  app.use('/vendor/pyodide', cors(), express.static(path.dirname(require.resolve('pyodide/package.json')), { index: false, maxAge: '30d' }));
  // Pages and scripts are always checked for a newer version, so a page never runs with an old script.
  app.use(express.static(path.join(__dirname, 'web'), { index: 'index.html', maxAge: '10m', setHeaders: (res, f) => { if (/\.(html|js|css)$/.test(f)) res.set('Cache-Control', 'no-cache'); } }));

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
