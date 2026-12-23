'use strict';
/* Which apps a user may open, and requests for access.
   - Apps with requiresApproval: true (Merge Ready, the interview app) open only after the admin approves the user.
   - Requests live in the app_access collection: one document per user per app
     { userId, username, appId, status: pending | approved | declined, note, reply, requestedAt, decidedAt, decidedBy }.
   - Admins can always open every app.
   The check is made here on the server for content and progress, not only in the app's screens. */
const { ObjectId } = require('mongodb');
const rateLimit = require('express-rate-limit');

const clip = (x, n) => String(x == null ? '' : x).trim().slice(0, n);

async function setupAccess(db) {
  const has = (await db.listCollections({ name: 'app_access' }, { nameOnly: true }).toArray()).length;
  if (!has) { await db.createCollection('app_access'); console.log('Created collection app_access'); }
  await db.collection('app_access').createIndex({ userId: 1, appId: 1 }, { unique: true });
  await db.collection('app_access').createIndex({ status: 1, requestedAt: 1 });
}

function createAccess({ db, isAdminId, registry }) {
  const Access = db.collection('app_access');
  const needsApproval = appId => !!(registry.get(appId) || {}).requiresApproval;

  // 'open' (no approval needed), 'approved', 'pending', 'declined' or 'none'
  async function statusOf(userId, appId) {
    if (!needsApproval(appId)) return 'open';
    if (await isAdminId(userId)) return 'approved';
    const d = await Access.findOne({ userId, appId }, { projection: { status: 1 } });
    return d ? d.status : 'none';
  }
  const allowed = async (userId, appId) => ['open', 'approved'].includes(await statusOf(userId, appId));

  // Route guard for /…/:appId. Sends the reason so the app can show the right screen.
  async function guard(req, res, next) {
    const s = await statusOf(req.user.id, req.params.appId);
    if (s === 'open' || s === 'approved') return next();
    res.status(403).json({ error: 'You need the admin’s approval to use this app.', access: s });
  }
  return { Access, needsApproval, statusOf, allowed, guard };
}

function accessRoutes({ app, access, registry, Apps, Users, requireUser, adminOnly, isAdminId, logger }) {
  const { Access } = access;
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many requests. Wait 15 minutes and try again.' } });

  // Every app with this user's access, for the app switcher.
  app.get('/api/my-apps', requireUser, async (req, res) => {
    const admin = await isAdminId(req.user.id);
    const active = new Set((await Apps.find({ active: true }, { projection: { _id: 1 } }).toArray()).map(a => a._id));
    const mine = new Map((await Access.find({ userId: req.user.id }).toArray()).map(d => [d.appId, d]));
    const apps = [...registry.values()].filter(a => active.has(a._id)).map(a => {
      const d = mine.get(a._id);
      const status = !a.requiresApproval ? 'open' : admin ? 'approved' : d ? d.status : 'none';
      return { id: a._id, name: a.shortName || a.name, about: a.about || a.exam || '', page: a.page, access: status,
        requestedAt: (d && d.requestedAt) || null, reply: (d && status === 'declined' && d.reply) || '' };
    });
    res.json({ admin, apps, pending: admin ? await Access.countDocuments({ status: 'pending' }) : 0 });
  });

  app.post('/api/app-access/:appId', requireUser, limiter, async (req, res) => {
    const appId = req.params.appId, a = registry.get(appId);
    if (!a) return res.status(404).json({ error: 'Unknown app.' });
    const now = await access.statusOf(req.user.id, appId);
    if (now === 'open' || now === 'approved') return res.json({ access: now });
    if (now === 'pending') return res.json({ access: 'pending' });
    const set = { username: req.user.username, status: 'pending', note: clip(req.body && req.body.note, 300), requestedAt: new Date() };
    try {
      // The status filter stops a late request from overwriting a decision the admin has just made.
      if (now === 'none') await Access.insertOne({ userId: req.user.id, appId, ...set });
      else await Access.updateOne({ userId: req.user.id, appId, status: 'declined' }, { $set: set, $unset: { reply: '', decidedAt: '', decidedBy: '' } });
    } catch (e) { if (e.code !== 11000) throw e; }   // sent twice at once: the first request stands
    logger.info('access.requested', { username: req.user.username, appId, message: `asked for access to ${a.name}` });
    res.json({ access: await access.statusOf(req.user.id, appId) });
  });

  app.get('/api/admin/app-access', requireUser, adminOnly, async (req, res) => {
    const rows = await Access.find({}).sort({ requestedAt: -1 }).limit(500).toArray();
    const people = new Map((await Users.find({ _id: { $in: rows.map(r => r.userId) } }, { projection: { name: 1, username: 1, createdAt: 1 } }).toArray()).map(u => [String(u._id), u]));
    res.json({ requests: rows.filter(r => people.has(String(r.userId))).map(r => {
      const u = people.get(String(r.userId));
      return { id: String(r._id), appId: r.appId, app: (registry.get(r.appId) || {}).shortName || r.appId, username: u.username, name: u.name || u.username,
        joined: u.createdAt || null, status: r.status, note: r.note || '', reply: r.reply || '', requestedAt: r.requestedAt, decidedAt: r.decidedAt || null, decidedBy: r.decidedBy || '' };
    }) });
  });

  app.post('/api/admin/app-access/:id', requireUser, adminOnly, async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Bad request id.' });
    const action = String((req.body && req.body.action) || '');
    const status = { approve: 'approved', decline: 'declined', remove: 'declined' }[action];
    if (!status) return res.status(400).json({ error: 'Unknown action.' });
    const _id = new ObjectId(req.params.id), r = await Access.findOne({ _id });
    if (!r) return res.status(404).json({ error: 'Request not found.' });
    await Access.updateOne({ _id }, { $set: { status, reply: clip(req.body.reply, 200), decidedAt: new Date(), decidedBy: req.user.username } });
    logger.info('access.decided', { username: req.user.username, appId: r.appId, message: `${action} ${r.username}` });
    res.json({ ok: true, status });
  });
}

module.exports = { setupAccess, createAccess, accessRoutes };
