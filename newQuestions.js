'use strict';
/* New questions: a shared pool per topic (new_questions) plus which questions each user has received
   (user_new_questions). When a user has seen everything, a background job asks Claude to research the
   exam online and write new, original questions, double-checks every answer, and rejects duplicates. */
const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const TOPICS = require('./shared/topics.json');
const TOPIC = new Map(TOPICS.map(t => [t.id, t]));

const MAX_PER_TOPIC = 80;   // hard limit of new questions per topic
const BATCH = 10;           // questions handed to a user at a time

const env = process.env;
const API_KEY = env.ANTHROPIC_API_KEY || '';
const MODEL = env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
const API_URL = (env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages';
const USE_WEB_SEARCH = env.USE_WEB_SEARCH !== 'false';
const gemini = require('./gemini.js');
// Gemini (free tier) is used when GEMINI_API_KEY is set; otherwise Claude if ANTHROPIC_API_KEY is set.
const PROVIDER = gemini.enabled ? 'gemini' : (API_KEY ? 'claude' : '');

/* Documents are stored in a human-readable shape so they can be checked and edited in Atlas:
   new_questions:       question, options {A,B,C,D}, correctOption "A"-"D", explanation, topicName, section,
                        status "active" | "hidden" (hidden questions are never handed out)
   user_new_questions:  username, topicName, questionPreview, correctOption, yourAnswer, result */
const L4 = ['A', 'B', 'C', 'D'];
const CORE_SOURCE = 'core-set';
const RULES_VERSION = 'lineclear-rules-v2';
const SCHEMAS = {
  new_questions: {
    bsonType: 'object', description: RULES_VERSION,
    required: ['appId', 'topicId', 'question', 'options', 'correctOption', 'hash', 'createdAt'],
    properties: {
      appId: { bsonType: 'string' }, section: { bsonType: 'string' },
      topicId: { bsonType: 'string' }, topicName: { bsonType: 'string' },
      question: { bsonType: 'string', minLength: 5 },
      options: { bsonType: 'object', required: L4, properties: { A: { bsonType: 'string' }, B: { bsonType: 'string' }, C: { bsonType: 'string' }, D: { bsonType: 'string' } } },
      correctOption: { enum: L4 }, explanation: { bsonType: 'string' },
      covers: { bsonType: 'string' }, passage: { bsonType: 'string' }, chart: { bsonType: ['object', 'array'] },
      status: { enum: ['active', 'hidden'] },
      hash: { bsonType: 'string' }, source: { bsonType: 'string' }, createdAt: { bsonType: 'date' }
    }
  },
  user_new_questions: {
    bsonType: 'object', description: RULES_VERSION,
    required: ['userId', 'appId', 'topicId', 'questionId', 'assignedAt'],
    properties: {
      username: { bsonType: 'string' }, userId: { bsonType: 'objectId' }, appId: { bsonType: 'string' },
      section: { bsonType: 'string' }, topicId: { bsonType: 'string' }, topicName: { bsonType: 'string' },
      questionId: { bsonType: 'objectId' }, questionPreview: { bsonType: 'string' }, correctOption: { enum: L4.concat([null]) },
      assignedAt: { bsonType: 'date' },
      yourAnswer: { enum: L4.concat([null]) }, result: { enum: ['not answered yet', 'right', 'wrong'] }, answeredAt: { bsonType: 'date' }
    }
  }
};

/* Internal question shape is {q, o:[4], a:0-3, e}. These convert to and from the stored shape,
   tolerating hand edits (lower-case letters, spaces) and documents still in the old shape. */
function toDoc(appId, topic, q, hash, source) {
  const t = TOPIC.get(topic) || { name: topic, section: '' };
  return {
    topicName: t.name, section: t.section,
    question: q.q, options: { A: q.o[0], B: q.o[1], C: q.o[2], D: q.o[3] }, correctOption: L4[q.a],
    explanation: q.e || '', status: 'active',
    appId, topicId: topic, source, createdAt: new Date(), hash
  };
}
function fromDoc(d) {
  if (d.q !== undefined && d.question === undefined) return { q: String(d.q), o: (d.o || []).map(String), a: Number(d.a), e: String(d.e || '') };
  const opts = d.options || {};
  return {
    q: String(d.question || '').trim(),
    o: L4.map(k => String(opts[k] !== undefined ? opts[k] : '').trim()),
    a: L4.indexOf(String(d.correctOption || '').trim().toUpperCase()),
    e: String(d.explanation || '').trim(),
    covers: d.covers ? String(d.covers) : '',
    passage: d.passage ? String(d.passage) : '',
    chart: d.chart && typeof d.chart === 'object' ? d.chart : null,
    core: d.source === CORE_SOURCE
  };
}
const usable = x => x.q.length >= 5 && x.o.length === 4 && x.o.every(Boolean) && x.a >= 0 && x.a <= 3;

const notAllowed = e => /not allowed|not authorized|unauthorized/i.test(String(e && e.message));

/* Convert one stored document to the current readable shape (documents already in that shape pass through). */
function readableQuestion(d) {
  if (d.question !== undefined && d.topicId !== undefined) return d;
  const topic = d.topicId || d.topic, t = TOPIC.get(topic) || { name: String(topic), section: '' };
  const o = (d.o || []).map(String), a = Number(d.a);
  const ok = a >= 0 && a <= 3 && o.length === 4;
  return {
    _id: d._id, topicName: t.name, section: t.section,
    question: String(d.q || ''), options: { A: o[0] || '', B: o[1] || '', C: o[2] || '', D: o[3] || '' },
    correctOption: L4[ok ? a : 0], explanation: String(d.e || ''), status: ok ? 'active' : 'hidden',
    appId: d.appId, topicId: topic, source: d.source || '', createdAt: d.createdAt || new Date(), hash: d.hash || crypto.randomBytes(16).toString('hex')
  };
}
function readableAssignment(d, users, qs) {
  if (d.topicId !== undefined && d.username !== undefined && d.topic === undefined) return d;
  const topic = d.topicId || d.topic, t = TOPIC.get(topic) || { name: String(topic), section: '' };
  const q = qs.get(String(d.questionId)), fq = q ? fromDoc(q) : null;
  const answered = !!d.answeredAt;
  return {
    _id: d._id, username: users.get(String(d.userId)) || '(deleted user)', topicName: t.name, section: t.section,
    questionPreview: fq ? fq.q.replace(/\s+/g, ' ').slice(0, 150) : '', correctOption: fq && fq.a >= 0 ? L4[fq.a] : null,
    yourAnswer: d.yourAnswer !== undefined ? d.yourAnswer : (answered && L4[Number(d.chosen)]) || null,
    result: d.result || (answered ? (d.correct ? 'right' : 'wrong') : 'not answered yet'),
    assignedAt: d.assignedAt || new Date(), ...(answered ? { answeredAt: d.answeredAt } : {}),
    ...(d.fromCoreSet ? { fromCoreSet: true } : {}),
    appId: d.appId, topicId: topic, userId: d.userId, questionId: d.questionId
  };
}

/* Changing a collection's rules in place needs admin rights (collMod), which a read/write database user
   doesn't have. Instead: copy the collection into a new one that has the new rules (converting each
   document), then swap the names. Only read/write rights are used. */
async function rebuild(db, name, validator, convert, log) {
  const tmp = name + '_rebuild', bak = name + '_backup';
  await db.collection(tmp).drop().catch(() => {});
  await db.createCollection(tmp, { validator, validationLevel: 'moderate' });
  const docs = await db.collection(name).find({}).toArray();
  let copied = 0;
  const failed = [];
  for (const d of docs) {
    try { await db.collection(tmp).insertOne(convert(d)); copied++; }
    catch (e) { failed.push(`${d._id}: ${e.message}`); }
  }
  await db.collection(bak).drop().catch(() => {});
  await db.collection(name).rename(bak);
  await db.collection(tmp).rename(name);
  if (!failed.length) await db.collection(bak).drop().catch(() => {});
  log(`Rebuilt ${name} with the new rules: ${copied} of ${docs.length} documents copied` +
    (failed.length ? `; ${failed.length} could not be converted and were kept in ${bak} (first: ${failed[0].slice(0, 200)})` : ''), !!failed.length);
}

async function setupNewQuestionCollections(db, logger) {
  const log = (msg, isErr) => logger && logger[isErr ? 'error' : 'info'] ? logger[isErr ? 'error' : 'info']('db.rules', { message: msg }) : console.log(`[info] db.rules ${msg}`);
  let infos = new Map((await db.listCollections({}).toArray()).map(c => [c.name, c]));
  // Finish a rebuild that a restart interrupted.
  for (const name of Object.keys(SCHEMAS)) {
    for (const leftover of [name + '_rebuild', name + '_backup']) {
      if (!infos.has(name) && infos.has(leftover)) { await db.collection(leftover).rename(name); log(`Recovered ${name} from ${leftover}`); infos = new Map((await db.listCollections({}).toArray()).map(c => [c.name, c])); }
    }
  }
  const users = new Map((await db.collection('users').find({}, { projection: { username: 1 } }).toArray()).map(u => [String(u._id), u.username]));
  for (const [name, schema] of Object.entries(SCHEMAS)) {
    const validator = { $jsonSchema: schema };
    const info = infos.get(name);
    if (!info) { await db.createCollection(name, { validator, validationLevel: 'moderate' }); log(`Created collection ${name}`); continue; }
    const current = info.options && info.options.validator && info.options.validator.$jsonSchema;
    if (current && current.description === RULES_VERSION) continue;                 // already up to date
    try { await db.command({ collMod: name, validator, validationLevel: 'moderate' }); log(`Updated the rules of ${name}`); continue; }
    catch (e) { if (!notAllowed(e)) throw e; }
    if (name === 'new_questions') await rebuild(db, name, validator, readableQuestion, log);
    else {
      const qs = new Map((await db.collection('new_questions').find({}).toArray()).map(q => [String(q._id), q]));
      await rebuild(db, name, validator, d => readableAssignment(d, users, qs), log);
    }
  }
  // Indexes on the old field name "topic" are replaced by ones on "topicId".
  for (const name of Object.keys(SCHEMAS)) {
    const idx = await db.collection(name).indexes().catch(() => []);
    for (const i of idx) if (i.key && i.key.topic !== undefined) await db.collection(name).dropIndex(i.name).catch(() => {});
  }
  await migrateReadable(db, users, log);
  await db.collection('new_questions').createIndex({ appId: 1, topicId: 1, hash: 1 }, { unique: true });
  await db.collection('new_questions').createIndex({ appId: 1, topicId: 1, createdAt: 1 });
  await db.collection('user_new_questions').createIndex({ userId: 1, questionId: 1 }, { unique: true });
  await db.collection('user_new_questions').createIndex({ userId: 1, appId: 1, topicId: 1 });
  await db.collection('user_new_questions').createIndex({ username: 1, topicId: 1 });
}

/* Documents still in the old short format (only possible when the rules were updated in place). */
async function migrateReadable(db, users, log) {
  const NQ = db.collection('new_questions'), UNQ = db.collection('user_new_questions');
  let nq = 0, unq = 0;
  for (const d of await NQ.find({ q: { $exists: true } }).toArray()) { await NQ.replaceOne({ _id: d._id }, readableQuestion(d)); nq++; }
  const toFix = await UNQ.find({ $or: [{ topic: { $exists: true } }, { username: { $exists: false } }] }).toArray();
  if (toFix.length) {
    const qs = new Map((await NQ.find({ _id: { $in: toFix.map(x => x.questionId) } }).toArray()).map(q => [String(q._id), q]));
    for (const d of toFix) { await UNQ.replaceOne({ _id: d._id }, readableAssignment(d, users, qs)); unq++; }
  }
  if (nq || unq) log(`Converted to readable format: ${nq} new_questions, ${unq} user_new_questions`);
}

/* ---------- duplicate detection ---------- */
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const hashOf = (appId, topic, q) => crypto.createHash('sha256').update(appId + '|' + topic + '|' + norm(q)).digest('hex');
const words = q => new Set(norm(q.q + ' ' + q.o.join(' ')).split(' ').filter(Boolean));
function similar(a, b) {               // Jaccard similarity of the words in question + options
  let inter = 0; for (const w of a) if (b.has(w)) inter++;
  return inter / (a.size + b.size - inter || 1);
}

/* ---------- Claude API ---------- */
async function callClaude(messages, tools) {
  const r = await fetch(API_URL, {
    method: 'POST',
    headers: { 'x-api-key': API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 12000, messages, ...(tools ? { tools } : {}) })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Claude API: ' + ((j.error && j.error.message) || r.status));
  return j;
}
async function askClaude(prompt, search) {
  const tools = search && USE_WEB_SEARCH ? [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }] : null;
  let messages = [{ role: 'user', content: prompt }];
  for (let i = 0; i < 4; i++) {
    const j = await callClaude(messages, tools);
    if (j.stop_reason === 'pause_turn') { messages = messages.concat([{ role: 'assistant', content: j.content }]); continue; }
    return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  }
  throw new Error('Claude did not finish');
}
async function ask(prompt, search, ctx) {
  if (PROVIDER === 'gemini') return gemini.ask(prompt, { search, json: !search, temperature: search ? 0.7 : 0 }, ctx);
  return askClaude(prompt, search);
}
/* Read the AI's JSON list tolerantly: AI models sometimes put real line breaks or tabs inside text,
   leave trailing commas, or break one item. Repair what can be repaired, and if one item is still
   broken keep the others. */
function repairJson(t) {
  let out = '', inStr = false, esc = false;
  for (const ch of t) {
    if (inStr) {
      if (esc) { out += ch; esc = false; continue; }
      if (ch === '\\') { out += ch; esc = true; continue; }
      if (ch === '"') { inStr = false; out += ch; continue; }
      const c = ch.charCodeAt(0);
      if (c < 0x20) { out += ch === '\n' ? '\\n' : ch === '\r' ? '' : ch === '\t' ? '\\t' : ' '; continue; }
      out += ch;
    } else {
      if (ch === '"') inStr = true;
      if (ch === ']' || ch === '}') out = out.replace(/,\s*$/, '');      // trailing comma
      out += ch;
    }
  }
  return out;
}
function splitTopLevel(t) {                       // the {...} items inside the outer [...]
  const items = []; let depth = 0, inStr = false, esc = false, start = -1;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '{') { if (depth === 1) start = i; depth++; }
    else if (ch === '}') { depth--; if (depth === 1 && start >= 0) { items.push(t.slice(start, i + 1)); start = -1; } }
    else if (ch === '[') depth++;
    else if (ch === ']') depth--;
  }
  return items;
}
function parseArray(text, onNote) {
  text = String(text).replace(/```(?:json)?/g, '');
  const s = text.indexOf('['), e = text.lastIndexOf(']');
  if (s < 0 || e < s) throw new Error('The AI reply had no question list in it (reply started: "' + text.slice(0, 120).replace(/\s+/g, ' ') + '")');
  const raw = text.slice(s, e + 1);
  try { return JSON.parse(raw); } catch (e1) { /* try repairing */ }
  const fixed = repairJson(raw);
  try { const r = JSON.parse(fixed); if (onNote) onNote('Reply needed repair (line breaks or trailing commas inside the JSON); repaired'); return r; } catch (e2) { /* salvage items */ }
  if (/^\[\s*[-\d n]/.test(fixed)) throw new Error('The AI reply could not be read as a list.');
  const parts = splitTopLevel(fixed), good = [];
  for (const p of parts) { try { good.push(JSON.parse(p)); } catch (e3) { /* skip broken item */ } }
  if (!good.length) throw new Error('The AI reply could not be read as a question list, even after repair.');
  if (onNote) onNote(`Reply was partly broken; kept ${good.length} of ${parts.length} items`);
  return good;
}
function clean(x) {
  if (!x || typeof x.q !== 'string' || !Array.isArray(x.o) || x.o.length !== 4) return null;
  const o = x.o.map(v => String(v).trim());
  if (o.some(v => !v) || new Set(o.map(norm)).size !== 4) return null;
  const a = Number(x.a);
  if (!Number.isInteger(a) || a < 0 || a > 3 || x.q.trim().length < 10) return null;
  return { q: x.q.trim(), o, a, e: typeof x.e === 'string' ? x.e.trim() : '' };
}

async function generate(topic, count, existing, ctx) {
  const t = TOPIC.get(topic);
  const seen = existing.slice(-80).map((q, i) => `${i + 1}. ${q.q.replace(/\s+/g, ' ').slice(0, 140)}`).join('\n') || '(none yet)';
  const prompt = `You write practice questions for the Indian Railways RRB Station Master Computer Based Test (CEN 08/2026): 100 questions, 120 minutes, 1/3 mark deducted per wrong answer.
Section: ${t.section}
Topic: ${t.name}
Syllabus notes: ${t.notes}

${USE_WEB_SEARCH ? 'First, search the web (at most 3 searches) for the current RRB Station Master syllabus and the style and difficulty of recent RRB questions on this topic. Use what you find only to match style and difficulty. ' : ''}Then write ${count} NEW, ORIGINAL multiple-choice questions on this topic. Do not copy questions or passages from any website or book; write them yourself.
Rules:
- Exam level: mostly moderate, some hard. Each question has exactly 4 options and exactly one correct answer.
- Solve every question yourself before writing it. Make sure the marked answer is correct and no other option is also correct.
- Every question must be clearly different from the others and from the existing questions listed below (different numbers alone are not enough for the same wording).
- No images. If data is needed, put a small table in the question text using plain-text lines.
- For reading comprehension, include an original passage of 90–130 words in the question text, then the question.
- Plain text only, no markdown.

Existing questions to avoid repeating:
${seen}

Reply with only a JSON array of ${count} objects: {"q": question text, "o": [4 option strings], "a": index 0-3 of the correct option, "e": a short worked solution}.`;
  const out = parseArray(await ask(prompt, true, Object.assign({}, ctx, { purpose: 'writing questions' })), ctx.log);
  const good = out.map(clean).filter(Boolean);
  ctx.log(`Draft parsed: ${out.length} items, ${good.length} well-formed (4 distinct options, valid answer)`);
  return good;
}

async function verify(qs, ctx) {
  if (!qs.length) return [];
  const list = qs.map((q, i) => `Q${i + 1}. ${q.q}\n${q.o.map((o, j) => 'ABCD'[j] + ') ' + o).join('\n')}`).join('\n\n');
  const prompt = `VERIFY. Solve each multiple-choice question independently and carefully. If a question is flawed (no correct option, more than one correct option, or ambiguous), answer null for it.
Reply with only a JSON array with one entry per question, in order: the index 0-3 of the correct option, or null.

${list}`;
  const ans = parseArray(await ask(prompt, false, Object.assign({}, ctx, { purpose: 'checking answers' })), ctx.log);
  const kept = qs.filter((q, i) => ans[i] === q.a);
  ctx.log(`Answer check: ${kept.length} of ${qs.length} agreed with the second solve; ${qs.length - kept.length} dropped`);
  return kept;
}

/* The hand-written, verified core set (shared/core_questions.json, built by tools/core/build.py):
   at least 10 questions per topic covering every sub-topic. Loaded into new_questions on startup.
   Existing questions (matched by hash) are left alone, so edits or "hidden" made in Atlas are kept. */
async function seedCore(db, logger) {
  const path = require('path'), fs = require('fs');
  const file = path.join(__dirname, 'shared', 'core_questions.json');
  if (!fs.existsSync(file)) return;
  const { appId, questions } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const NQ = db.collection('new_questions');
  let added = 0, present = 0, rejected = 0;
  const base = Date.UTC(2026, 0, 1);                      // earlier than any fetched question, so the core set is handed out first
  for (let i = 0; i < questions.length; i++) {
    const c = questions[i], t = TOPIC.get(c.topicId);
    const x = fromDoc(c);
    if (!t || !usable(x)) { rejected++; logger.warn('db.seed_bad', { appId, message: `core question ${i + 1} (${c.topicId}) is incomplete; skipped` }); continue; }
    const hash = hashOf(appId, c.topicId, (c.passage || '') + '\n' + c.question);
    if (await NQ.findOne({ appId, topicId: c.topicId, hash }, { projection: { _id: 1 } })) { present++; continue; }
    const doc = {
      topicName: t.name, section: t.section, covers: c.covers,
      ...(c.passage ? { passage: c.passage } : {}),
      question: c.question, options: c.options, correctOption: c.correctOption, explanation: c.explanation,
      ...(c.chart ? { chart: c.chart } : {}),
      status: 'active', appId, topicId: c.topicId, source: CORE_SOURCE, createdAt: new Date(base + i * 1000), hash
    };
    try { await NQ.insertOne(doc); added++; } catch (e) { if (e.code === 11000) present++; else { rejected++; logger.error('db.seed_failed', { appId, message: `core question ${i + 1}: ${e.message}` }); } }
  }
  const counts = new Map((await NQ.aggregate([{ $match: { appId, source: CORE_SOURCE, status: { $ne: 'hidden' } } }, { $group: { _id: '$topicId', n: { $sum: 1 } } }]).toArray()).map(r => [r._id, r.n]));
  const short = TOPICS.filter(t => (counts.get(t.id) || 0) < 10).map(t => `${t.name} (${counts.get(t.id) || 0})`);
  logger.info('db.seed', {
    appId, message: `Core set: ${added} added, ${present} already in the database, ${rejected} rejected. ` +
      (short.length ? `Topics with fewer than 10 active core questions: ${short.join(', ')}` : `All ${TOPICS.length} topics have at least 10 active core questions.`),
    details: { added, present, rejected, perTopic: Object.fromEntries(counts) }
  });
}

function newQuestionRoutes({ app, db, requireUser, appExists, logger }) {
  seedCore(db, logger).catch(e => logger.error('db.seed_failed', { message: e.message }));
  const NQ = db.collection('new_questions'), UNQ = db.collection('user_new_questions');
  const running = new Set();
  const jobs = new Map();   // last fetch result per app|topic, shown on the topic card

  const JOB_LIMIT_MS = Number(process.env.NEWQ_JOB_LIMIT_MS || 10 * 60000);
  const pending = new Map();   // app|topic -> questions written but not yet answer-checked
  gemini.setLogger(logger);
  gemini.setStepHandler((ctx, step) => { if (ctx && ctx.setStep) ctx.setStep(step); });

  async function fill(appId, topic, username) {
    const key = appId + '|' + topic;
    if (!PROVIDER) { jobs.set(key, { state: 'failed', at: Date.now(), message: 'Fetching is not set up yet: GEMINI_API_KEY is missing in Render → Environment.' }); logger.warn('newq.no_api_key', { message: 'New questions requested but GEMINI_API_KEY is not set in Render.', details: { topic } }); return; }
    const cur = jobs.get(key);
    if (running.has(key)) {
      if (cur && Date.now() - cur.started > JOB_LIMIT_MS + 60000) {       // stuck: allow a fresh start
        logger.warn('newq.job_stale', { appId, message: `${topic}: previous fetch stuck at "${cur.step}" for ${Math.round((Date.now() - cur.started) / 1000)}s; starting again` });
        running.delete(key);
      } else { logger.debug('newq.job_busy', { appId, message: `${topic}: fetch already running (${cur && cur.step})` }); return; }
    }
    running.add(key);
    const started = Date.now();
    const job = { state: 'running', at: started, started, step: 'Starting', by: username };
    jobs.set(key, job);
    const ctx = {
      topic, deadline: started + JOB_LIMIT_MS,
      setStep: step => { job.step = step; job.at = Date.now(); },
      log: msg => logger.info('newq.step', { appId, username, message: `${topic}: ${msg}`, details: { topic, ms: Date.now() - started } })
    };
    ctx.log(`Fetch started (provider ${PROVIDER}, time limit ${Math.round(JOB_LIMIT_MS / 60000)} min)`);
    let timer;
    try {
      const work = (async () => {
        ctx.setStep('Reading existing questions');
        const existing = (await NQ.find({ appId, topicId: topic }, { projection: { question: 1, options: 1, correctOption: 1, hash: 1 } }).toArray()).map(d => Object.assign(fromDoc(d), { hash: d.hash }));
        const room = MAX_PER_TOPIC - existing.length;
        ctx.log(`Pool has ${existing.length}/${MAX_PER_TOPIC} questions`);
        if (room <= 0) return { limit: true, existing };
        const want = Math.min(BATCH, room);
        const hashes = new Set(existing.map(q => q.hash));
        const sets = existing.map(words);
        const isDup = q => hashes.has(hashOf(appId, topic, q.q)) || sets.some(x => similar(x, words(q)) >= 0.85);

        // Questions written earlier whose answers weren't checked yet are reused, not rewritten.
        let drafts = (pending.get(key) || { list: [] }).list.filter(q => !isDup(q));
        let drafted = 0;
        if (drafts.length) ctx.log(`Reusing ${drafts.length} questions written earlier that still need their answers checked`);
        if (drafts.length < want) {
          ctx.setStep('Asking Gemini to write questions');
          const fresh = await generate(topic, Math.min(want + 3, room + 3) - drafts.length, existing.concat(drafts), ctx);
          drafted = fresh.length;
          const seenNow = drafts.map(words);
          for (const q of fresh) { const w = words(q); if (!isDup(q) && !seenNow.some(x => similar(x, w) >= 0.85)) { drafts.push(q); seenNow.push(w); } }
        }
        pending.set(key, { list: drafts.slice(), at: Date.now() });

        // Check answers in small batches and save each passing question right away,
        // so a slow or busy Gemini never throws away work already done.
        let added = 0, passed = 0, dropped = 0, checkErr = null;
        const CHUNK = 4;
        while (drafts.length && added < want) {
          if (Date.now() > ctx.deadline - Math.min(20000, JOB_LIMIT_MS * 0.1)) { checkErr = new Error('time limit reached'); break; }
          const chunk = drafts.slice(0, CHUNK);
          ctx.setStep(`Checking answers: ${added} saved so far, ${drafts.length} left to check`);
          let ok;
          try { ok = await verify(chunk, ctx); }
          catch (e) { checkErr = e; break; }
          drafts = drafts.slice(chunk.length);
          passed += ok.length; dropped += chunk.length - ok.length;
          for (const q of ok) {
            if (added >= want) break;
            if (isDup(q)) continue;
            const h = hashOf(appId, topic, q.q);
            try {
              await NQ.insertOne(toDoc(appId, topic, q, h, PROVIDER === 'gemini' ? 'gemini:' + gemini.describe() : 'claude:' + MODEL));
              hashes.add(h); sets.push(words(q)); added++;
            } catch (e) { if (e.code !== 11000) throw e; }
          }
          pending.set(key, { list: drafts.slice(), at: Date.now() });
          ctx.log(`Answer check batch: ${ok.length} of ${chunk.length} passed; ${added} saved so far`);
        }
        if (!drafts.length || added >= want) pending.delete(key);
        else ctx.log(`${drafts.length} written questions kept for the next try (answers not checked yet)`);
        return { existing, drafted, passed, dropped, added, left: drafts.length, checkErr };
      })();
      const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`Took longer than ${Math.round(JOB_LIMIT_MS / 60000)} minutes (stuck at: ${job.step}). Questions already written are kept; tap Get new questions to continue.`)), JOB_LIMIT_MS + 90000); });
      const r = await Promise.race([work, timeout]);
      if (r.limit) { jobs.delete(key); ctx.log('Pool already full; nothing to fetch'); return; }
      const { existing, drafted, passed, dropped, added, left, checkErr } = r;
      const why = checkErr ? checkErr.message : '';
      let message = '';
      if (!added) message = left
        ? `Questions were written, but the answer check didn't finish (${why}). They're kept: tap Get new questions again to continue checking them.`
        : 'No new questions passed the answer check this time. Tap Get new questions to try again.';
      jobs.set(key, { state: added ? 'done' : 'failed', at: Date.now(), added, message });
      logger.info('newq.job', { appId, username, message: `${topic}: ${drafted} newly written, ${passed} passed / ${dropped} failed the answer check, ${added} saved, ${left} waiting for a check (pool ${existing.length + added}/${MAX_PER_TOPIC}) in ${Math.round((Date.now() - started) / 1000)}s${why ? '; stopped early: ' + why : ''}`, details: { topic, drafted, passed, dropped, added, left, pool: existing.length + added, ms: Date.now() - started } });
    } catch (e) {
      jobs.set(key, { state: 'failed', at: Date.now(), message: e.message });
      logger.error('newq.job_failed', { appId, username, message: `${topic}: ${e.message} (after ${Math.round((Date.now() - started) / 1000)}s, step: ${job.step})`, details: { topic, step: job.step, ms: Date.now() - started } });
    } finally {
      clearTimeout(timer);
      running.delete(key);
    }
  }

  async function checkParams(req, res) {
    const { appId, topic } = req.params;
    if (!(await appExists(appId))) { res.status(404).json({ error: 'Unknown app.' }); return false; }
    if (topic && !TOPIC.has(topic)) { res.status(404).json({ error: 'Unknown topic.' }); return false; }
    return true;
  }

  // Live Gemini check (Review → Server logs → Test Gemini).
  app.post('/api/new-questions/test-provider', requireUser, async (req, res) => {
    if (PROVIDER !== 'gemini') return res.json({ provider: PROVIDER || 'none', key: false });
    logger.info('gemini.probe_start', { username: req.user.username, message: 'Gemini test requested' });
    res.json({ provider: 'gemini', ...(await gemini.probe()) });
  });

  // How many new questions exist per topic, and how many this user has already received.
  app.get('/api/new-questions/:appId/summary', requireUser, async (req, res) => {
    if (!(await checkParams(req, res))) return;
    const appId = req.params.appId;
    const all = await NQ.aggregate([{ $match: { appId, status: { $ne: 'hidden' } } }, { $group: { _id: '$topicId', n: { $sum: 1 } } }]).toArray();
    const mine = await UNQ.aggregate([{ $match: { userId: req.user.id, appId } }, { $group: { _id: '$topicId', n: { $sum: 1 } } }]).toArray();
    const core = await NQ.aggregate([{ $match: { appId, source: CORE_SOURCE, status: { $ne: 'hidden' } } }, { $group: { _id: '$topicId', n: { $sum: 1 } } }]).toArray();
    const coreMine = await UNQ.aggregate([{ $match: { userId: req.user.id, appId, fromCoreSet: true, answeredAt: { $exists: true } } }, { $group: { _id: '$topicId', n: { $sum: 1 } } }]).toArray();
    const solvedIds = await UNQ.find({ userId: req.user.id, appId, answeredAt: { $exists: true } }, { projection: { questionId: 1 } }).toArray();
    const topics = {};
    const T0 = id => (topics[id] = topics[id] || { total: 0, mine: 0, solved: 0, core: 0, coreMine: 0 });
    for (const r of all) T0(r._id).total = r.n;
    for (const r of mine) T0(r._id).mine = r.n;
    for (const r of core) T0(r._id).core = r.n;
    for (const r of coreMine) T0(r._id).coreMine = r.n;
    // solved = questions in the pool (not hidden) this user has answered
    if (solvedIds.length) {
      const live = await NQ.aggregate([{ $match: { _id: { $in: solvedIds.map(x => x.questionId) }, status: { $ne: 'hidden' } } }, { $group: { _id: '$topicId', n: { $sum: 1 } } }]).toArray();
      for (const r of live) T0(r._id).solved = r.n;
    }
    const status = {};
    for (const [k, v] of jobs) if (k.startsWith(appId + '|') && Date.now() - v.at < 6 * 3600 * 1000) status[k.split('|')[1]] = v;
    res.json({ limit: MAX_PER_TOPIC, batch: BATCH, topics, jobs: status, generating: [...running].filter(k => k.startsWith(appId + '|')).map(k => k.split('|')[1]) });
  });

  // Give this user questions from the pool they haven't answered yet (oldest first, so the checked core set
  // comes first). n = how many (default 10, up to 30; daily sets ask for 6 or 9). Questions handed out
  // before but never answered (a set left half way) are handed out again. Nothing is written by Gemini
  // here: new questions are only written when the user asks (POST …/fetch).
  async function handOut(user, appId, topic, want, why) {
    const userId = user.id;
    const answered = (await UNQ.find({ userId, appId, topicId: topic, answeredAt: { $exists: true } }, { projection: { questionId: 1 } }).toArray()).map(x => x.questionId);
    const total = await NQ.countDocuments({ appId, topicId: topic, status: { $ne: 'hidden' } });
    const candidates = await NQ.find({ appId, topicId: topic, status: { $ne: 'hidden' }, _id: { $nin: answered } }).sort({ createdAt: 1 }).limit(want * 2 + 5).toArray();
    const fresh = [];
    for (const d of candidates) {                     // skip hand-edited questions that are now incomplete
      const x = fromDoc(d);
      if (usable(x)) { if (fresh.length < want) fresh.push(Object.assign(x, { _id: d._id })); }
      else logger.warn('newq.bad_question', { appId, message: `${topic}: question ${d._id} skipped: needs a question, 4 options (A–D) and correctOption A–D`, details: { topic, id: String(d._id) } });
    }
    if (fresh.length) {
      // Record which questions this user received (user_new_questions). "Already assigned" is fine;
      // any other failure is logged and reported instead of being ignored.
      let saved = fresh.length;
      try {
        const t = TOPIC.get(topic);
        const r = await UNQ.insertMany(fresh.map(q => ({
          username: user.username, topicName: t.name, section: t.section,
          questionPreview: q.q.replace(/\s+/g, ' ').slice(0, 150), correctOption: L4[q.a],
          yourAnswer: null, result: 'not answered yet', assignedAt: new Date(), ...(q.core ? { fromCoreSet: true } : {}),
          appId, topicId: topic, userId, questionId: q._id
        })), { ordered: false });
        saved = r && typeof r.insertedCount === 'number' ? r.insertedCount : saved;
      } catch (e) {
        const list = e.writeErrors ? [].concat(e.writeErrors) : [e];
        const codeOf = w => (w.code !== undefined ? w.code : w.err && w.err.code);
        const bad = list.filter(w => codeOf(w) !== 11000);
        saved = (e.result && typeof e.result.insertedCount === 'number') ? e.result.insertedCount : fresh.length - list.length;
        if (bad.length) {
          const first = bad[0], msg = (first.errmsg || first.message || (first.err && first.err.errmsg) || String(first)).slice(0, 300);
          logger.error('newq.assign_failed', { username: user.username, appId, message: `${topic}: could not record ${bad.length} of ${fresh.length} assigned questions in user_new_questions: code ${codeOf(first)} ${msg}`, details: { topic, code: codeOf(first), errInfo: first.errInfo || (first.err && first.err.errInfo) || null } });
          return { status: 'error', error: "Couldn't record your new questions. The reason is in Review → Server logs." };
        }
      }
      const left = Math.max(0, candidates.length - fresh.length);
      logger.info('newq.request', { username: user.username, appId, message: `${topic}: gave ${fresh.length} unsolved (${why}); ${saved} newly recorded in user_new_questions`, details: { topic, status: 'ok', given: fresh.length, for: why } });
      return { status: 'ok', total, remaining: Math.max(0, left), questions: fresh.map(q => ({ id: String(q._id), q: q.q, o: q.o, a: q.a, e: q.e || '', covers: q.covers || '', passage: q.passage || '', chart: q.chart || null, core: !!q.core })) };
    }
    logger.info('newq.request', { username: user.username, appId, message: `${topic}: all ${total} solved (${why})`, details: { topic, status: 'empty', for: why } });
    return { status: 'empty', total, canFetch: total < MAX_PER_TOPIC,
      message: total >= MAX_PER_TOPIC ? `You've solved all ${MAX_PER_TOPIC} questions for this topic. That's the limit for each topic.` : `You've solved all ${total} questions for this topic. Tap Get new questions for more.` };
  }

  app.post('/api/new-questions/:appId/:topic/next', requireUser, async (req, res) => {
    if (!(await checkParams(req, res))) return;
    const { appId, topic } = req.params;
    const want = Math.max(1, Math.min(30, Number(req.query.n || (req.body && req.body.n)) || BATCH));
    const why = String(req.query.for || (req.body && req.body.for) || 'practice').slice(0, 20);
    const r = await handOut(req.user, appId, topic, want, why);
    if (r.status === 'error') return res.status(500).json({ error: r.error });
    res.json(r);
  });

  // Several topics at once (mocks and the final exam): body { want: { topicId: count, … }, for }.
  // Up to 120 questions in total; each topic as in /next (unsolved only, oldest first).
  app.post('/api/new-questions/:appId/batch', requireUser, async (req, res) => {
    if (!(await checkParams(req, res))) return;
    const appId = req.params.appId, want = (req.body && req.body.want) || {};
    const why = String((req.body && req.body.for) || 'test').slice(0, 20);
    const list = Object.entries(want).filter(([t, n]) => TOPIC.has(t) && Number(n) > 0).map(([t, n]) => [t, Math.min(30, Math.floor(Number(n)))]);
    if (!list.length || list.reduce((a, [, n]) => a + n, 0) > 120) return res.status(400).json({ error: 'Ask for 1 to 120 questions.' });
    const out = {};
    for (const [t, n] of list) {
      const r = await handOut(req.user, appId, t, n, why);
      out[t] = r.status === 'ok' ? r.questions : [];
    }
    res.json({ topics: out });
  });


  // A past day's wrong and left bank questions, rebuilt from user_new_questions for days cleared before
  // the app saved them with the day: answered wrong on that date (India time), or handed out that date and
  // never answered, limited to the day's topics.
  app.get('/api/new-questions/:appId/day-missed', requireUser, async (req, res) => {
    if (!(await checkParams(req, res))) return;
    const date = String(req.query.date || ''), topics = String(req.query.topics || '').split(',').filter(t => TOPIC.has(t)).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !topics.length) return res.status(400).json({ error: 'Need a date and topics.' });
    const from = new Date(date + 'T00:00:00+05:30'), to = new Date(from.getTime() + 864e5), base = { userId: req.user.id, appId: req.params.appId, topicId: { $in: topics } };
    const wrong = await UNQ.find({ ...base, result: 'wrong', answeredAt: { $gte: from, $lt: to } }).sort({ answeredAt: 1 }).limit(60).toArray();
    const right = req.query.right ? await UNQ.find({ ...base, result: 'right', answeredAt: { $gte: from, $lt: to } }).sort({ answeredAt: 1 }).limit(100).toArray() : [];
    const left = await UNQ.find({ ...base, answeredAt: { $exists: false }, assignedAt: { $gte: from, $lt: to } }).sort({ assignedAt: 1 }).limit(60).toArray();
    const rows = wrong.map(r => [r, L4.indexOf(r.yourAnswer), 'wrong']).concat(right.map(r => [r, L4.indexOf(r.yourAnswer), 'right']), left.map(r => [r, null, 'left']));
    const docs = new Map((await NQ.find({ _id: { $in: rows.map(([r]) => r.questionId) } }).toArray()).map(d => [String(d._id), d]));
    const out = [];
    for (const [r, ans, res2] of rows) {
      const d = docs.get(String(r.questionId)); if (!d) continue; const q = fromDoc(d);
      out.push({ id: String(d._id), t: d.topicId, q: q.q, o: q.o, a: q.a, e: q.e || '', covers: q.covers || '', passage: q.passage || '', chart: q.chart || null, core: !!q.core, ans: ans >= 0 ? ans : null, res: res2 });
    }
    res.json({ questions: out });
  });

  // Look questions up by id (reviewing a past day's wrong and left questions). Up to 100 at a time.
  app.post('/api/new-questions/:appId/byids', requireUser, async (req, res) => {
    if (!(await checkParams(req, res))) return;
    const ids = ((req.body && req.body.ids) || []).map(String).filter(x => ObjectId.isValid(x)).slice(0, 100);
    const docs = ids.length ? await NQ.find({ _id: { $in: ids.map(x => new ObjectId(x)) }, appId: req.params.appId }).toArray() : [];
    res.json({ questions: docs.map(d => { const q = fromDoc(d); return { id: String(d._id), t: d.topicId, q: q.q, o: q.o, a: q.a, e: q.e || '', covers: q.covers || '', passage: q.passage || '', chart: q.chart || null, core: !!q.core, hidden: d.status === 'hidden' }; }) });
  });

  // Revision: questions this user answered since `since` (the start of their last 7 study days),
  // wrong answers first, then right ones, newest first. Doesn't change what counts as solved.
  app.get('/api/new-questions/:appId/revision', requireUser, async (req, res) => {
    if (!(await checkParams(req, res))) return;
    const appId = req.params.appId, userId = req.user.id;
    const n = Math.max(1, Math.min(20, Number(req.query.n) || 20));
    let since = new Date(String(req.query.since || ''));
    if (isNaN(since)) since = new Date(Date.now() - 7 * 864e5);
    const rows = await UNQ.find({ userId, appId, answeredAt: { $gte: since } }, { projection: { questionId: 1, result: 1, answeredAt: 1, yourAnswer: 1 } }).toArray();
    rows.sort((x, y) => (x.result === 'wrong' ? 0 : 1) - (y.result === 'wrong' ? 0 : 1) || y.answeredAt - x.answeredAt);
    const pick = rows.slice(0, n * 2);
    const docs = new Map((await NQ.find({ _id: { $in: pick.map(r => r.questionId) }, status: { $ne: 'hidden' } }).toArray()).map(d => [String(d._id), d]));
    const out = [];
    for (const r of pick) {
      const d = docs.get(String(r.questionId)); if (!d || out.length >= n) continue;
      const q = fromDoc(d); if (!usable(q)) continue;
      out.push({ id: String(d._id), t: d.topicId, q: q.q, o: q.o, a: q.a, e: q.e || '', covers: q.covers || '', passage: q.passage || '', chart: q.chart || null, core: !!q.core, wasWrong: r.result === 'wrong' });
    }
    logger.info('newq.revision', { username: req.user.username, appId, message: `revision: ${out.length} questions answered since ${since.toISOString().slice(0, 10)} (${out.filter(x => x.wasWrong).length} were wrong)` });
    res.json({ questions: out, answeredInWindow: rows.length });
  });

  // Ask Gemini for brand-new questions. Only allowed once this user has solved every question in the pool
  // for the topic, or when an upcoming day set needs more unsolved questions than are left (body.need). New questions are checked against the whole pool so none repeats.
  app.post('/api/new-questions/:appId/:topic/fetch', requireUser, async (req, res) => {
    if (!(await checkParams(req, res))) return;
    const { appId, topic } = req.params, userId = req.user.id;
    const answered = (await UNQ.find({ userId, appId, topicId: topic, answeredAt: { $exists: true } }, { projection: { questionId: 1 } }).toArray()).map(x => x.questionId);
    const total = await NQ.countDocuments({ appId, topicId: topic, status: { $ne: 'hidden' } });
    const open = await NQ.countDocuments({ appId, topicId: topic, status: { $ne: 'hidden' }, _id: { $nin: answered } });
    // need: how many unsolved questions an upcoming day set wants for this topic (default 1 = only when all solved)
    const need = Math.max(1, Math.min(30, Number(req.body && req.body.need) || 1));
    if (open >= need) return res.json({ status: 'unsolved', left: open, message: `You still have ${open} unsolved question${open === 1 ? '' : 's'} here. Solve them first; then you can get new ones.` });
    if (total >= MAX_PER_TOPIC) return res.json({ status: 'limit', message: `You've solved all ${MAX_PER_TOPIC} questions for this topic. That's the limit for each topic.` });
    fill(appId, topic, req.user.username);
    logger.info('newq.request', { username: req.user.username, appId, message: `${topic}: all ${total} solved; writing new questions`, details: { topic, status: 'pending' } });
    res.json({ status: 'pending', message: 'Writing new questions. This takes a few minutes.' });
  });

  // Record this user's first answer to a new question.
  app.post('/api/new-questions/:appId/answer', requireUser, async (req, res) => {
    const id = String((req.body && req.body.id) || '');
    if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Bad question id.' });
    const r = await UNQ.updateOne({ userId: req.user.id, questionId: new ObjectId(id), answeredAt: { $exists: false } },
      { $set: { yourAnswer: L4[Number(req.body.chosen)] || null, result: req.body.correct ? 'right' : 'wrong', answeredAt: new Date() } });
    const matched = r && typeof r.matchedCount === 'number' ? r.matchedCount : 1;
    if (matched) logger.debug('newq.answer', { username: req.user.username, message: `answer recorded for ${id}: ${req.body.correct ? 'right' : 'wrong'}` });
    else logger.warn('newq.answer_unmatched', { username: req.user.username, message: `answer for ${id} not recorded: no assignment found (or already answered)` });
    res.json({ ok: true });
  });
}

module.exports = { setupNewQuestionCollections, newQuestionRoutes, MAX_PER_TOPIC };
