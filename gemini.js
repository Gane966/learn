'use strict';
/* Google Gemini (free tier) client used to write and check new questions.
   - Finds usable "Flash" models automatically (Google renames models often).
   - Every call has a time limit, so a stuck call can never freeze fetching.
   - Reads Google's "retry in Ns" hint on rate limits instead of guessing.
   - Skips models whose free limit is 0 or used up for the day, and retries without Google Search
     if search isn't allowed on the key.
   - Every step is logged (Render → Logs, and MongoDB → app_logs). */
const KEY = process.env.GEMINI_API_KEY || '';
const BASE = (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com') + '/v1beta';
const FORCED = process.env.GEMINI_MODEL || '';
const GAP_MS = Number(process.env.GEMINI_GAP_MS || 13000);        // ~4–5 calls per minute
const CALL_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 150000);
const USE_SEARCH = process.env.USE_WEB_SEARCH !== 'false';

let log = { info() {}, warn() {}, error() {}, debug() {} };
let onStep = () => {};
function setLogger(l) { log = l; }

let models = null, modelsAt = 0;
const skipped = new Map();        // model -> { until, why }
let searchOk = true;
let lastModel = '';

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function listModels() {
  if (models && Date.now() - modelsAt < 6 * 3600 * 1000) return models;
  if (FORCED) { models = [FORCED]; modelsAt = Date.now(); return models; }
  const t = Date.now();
  let r, j;
  try {
    r = await fetch(`${BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': KEY }, signal: AbortSignal.timeout(30000) });
    j = await r.json().catch(() => ({}));
  } catch (e) {
    log.error('gemini.models_failed', { message: `Could not reach Google to list models: ${e.message}` });
    throw new Error('Could not reach Google Gemini: ' + e.message);
  }
  if (!r.ok) {
    const msg = (j.error && j.error.message) || ('HTTP ' + r.status);
    log.error('gemini.models_failed', { message: `HTTP ${r.status}: ${msg}` });
    throw new Error('Gemini: ' + msg);
  }
  const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
  const names = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''));
  const ok = names.filter(n => /^gemini-[\d.]+-flash(-lite)?$/.test(n));        // stable Flash models only
  const newest = Math.max(0, ...ok.map(ver));
  // Google keeps listing retired models that new accounts can't use, so try only the latest two
  // generations first; the "latest" aliases always point at a current model.
  const recent = ok.filter(n => ver(n) >= newest - 1), older = ok.filter(n => ver(n) < newest - 1);
  const byVer = (a, b) => ver(b) - ver(a);
  const alias = n => names.includes(n) ? [n] : [];
  models = [
    ...alias('gemini-flash-latest'), ...recent.filter(n => !n.endsWith('-lite')).sort(byVer),
    ...alias('gemini-flash-lite-latest'), ...recent.filter(n => n.endsWith('-lite')).sort(byVer),
    ...(recent.length ? [] : older.sort(byVer))     // older generations are retired for new keys
  ];
  log.info('gemini.models', { message: `${models.length} usable Flash models (${Date.now() - t}ms): ${models.join(', ') || 'none'}` });
  if (!models.length) throw new Error('Gemini: no Flash model is available for this API key.');
  modelsAt = Date.now();
  return models;
}

// One call at a time, with a gap between calls.
let chain = Promise.resolve(), last = 0;
function queued(fn) {
  const run = chain.then(async () => {
    const wait = last + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try { return await fn(); } finally { last = Date.now(); }
  });
  chain = run.catch(() => {});
  return run;
}

/* Turn Google's error into something we can act on. */
function describeError(status, j) {
  const err = (j && j.error) || {};
  const e = new Error(err.message || ('HTTP ' + status));
  e.status = status;
  const details = err.details || [];
  const quota = details.find(d => /QuotaFailure/.test(d['@type'] || ''));
  const retry = details.find(d => /RetryInfo/.test(d['@type'] || ''));
  const ids = quota ? (quota.violations || []).map(v => String(v.quotaId || '') + ' ' + String(v.quotaMetric || '')).join(' ') : '';
  const text = e.message + ' ' + ids;
  e.daily = status === 429 && /per.?day|daily|PerDay/i.test(text);
  e.zero = status === 429 && /limit:\s*0\b/.test(e.message);
  e.searchQuota = /search|grounding/i.test(text);
  const m = retry && String(retry.retryDelay || '').match(/([\d.]+)s/) || e.message.match(/retry in ([\d.]+)\s*s/i);
  e.retryMs = m ? Math.ceil(parseFloat(m[1]) * 1000) + 1000 : 0;
  return e;
}

async function call(model, prompt, { search, json, temperature }, ctx) {
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature, maxOutputTokens: 16384, ...(json ? { responseMimeType: 'application/json' } : {}) },
    ...(search ? { tools: [{ google_search: {} }] } : {})
  };
  const t = Date.now();
  const what = `${ctx.purpose} via ${model}${search ? ' + Google Search' : ''}`;
  onStep(ctx, `Waiting for Gemini: ${what}`);
  log.info('gemini.call', { message: `→ ${what} (prompt ${prompt.length} chars)`, details: { model, search, purpose: ctx.purpose, topic: ctx.topic } });
  let r, j;
  try {
    r = await fetch(`${BASE}/models/${model}:generateContent`, {
      method: 'POST', headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(CALL_TIMEOUT_MS)
    });
    j = await r.json().catch(() => ({}));
  } catch (e) {
    const timeout = e.name === 'TimeoutError' || e.name === 'AbortError';
    const err = new Error(timeout ? `Gemini did not answer within ${Math.round(CALL_TIMEOUT_MS / 1000)} s` : 'Network error reaching Gemini: ' + e.message);
    err.status = timeout ? 504 : 502;
    log.warn('gemini.call_failed', { message: `✗ ${what} after ${Date.now() - t}ms: ${err.message}`, details: { model, topic: ctx.topic } });
    throw err;
  }
  if (!r.ok) {
    const e = describeError(r.status, j);
    log.warn('gemini.call_failed', { message: `✗ ${what} HTTP ${r.status} after ${Date.now() - t}ms: ${e.message.slice(0, 400)}`, details: { model, topic: ctx.topic, status: r.status, daily: e.daily, zero: e.zero, retryMs: e.retryMs } });
    throw e;
  }
  const c = (j.candidates || [])[0];
  if (!c) {
    const why = j.promptFeedback && j.promptFeedback.blockReason ? ' (' + j.promptFeedback.blockReason + ')' : '';
    log.warn('gemini.call_failed', { message: `✗ ${what}: no answer${why}`, details: { model, topic: ctx.topic } });
    throw Object.assign(new Error('Gemini returned no answer' + why), { status: 500 });
  }
  const text = ((c.content && c.content.parts) || []).filter(p => !p.thought && p.text).map(p => p.text).join('\n');
  const u = j.usageMetadata || {};
  log.info('gemini.call_ok', { message: `✓ ${what} in ${Date.now() - t}ms, ${text.length} chars, finish=${c.finishReason || '?'}`, details: { model, topic: ctx.topic, ms: Date.now() - t, tokensIn: u.promptTokenCount, tokensOut: u.candidatesTokenCount } });
  if (!text) throw Object.assign(new Error('Gemini returned an empty answer (finish reason: ' + (c.finishReason || 'unknown') + ')'), { status: 500 });
  return text;
}

/* ctx: { purpose, topic, deadline }
   Tries every current model. Models that are busy (rate limit) get another round after waiting for
   Google's retry hint, up to 3 rounds. If nothing works, the error lists what happened to each model. */
let searchOffUntil = 0;
const cooling = new Map();     // model -> time until which it's tried last (it was just busy/slow)
const searchOn = () => USE_SEARCH && searchOk && Date.now() > searchOffUntil;
const isUnavailable = e => e.status === 404 || ([400, 403].includes(e.status) && /no longer available|not found|not supported|deprecated|not available|retired|update your code/i.test(e.message));
const isKeyProblem = e => e.status === 401 || /api key (not valid|invalid|expired)|API_KEY_INVALID|denied access|PERMISSION_DENIED.*project/i.test(e.message);
const transient = e => [429, 500, 502, 503, 504].includes(e.status);

async function ask(prompt, opts, ctx) {
  opts = Object.assign({ search: false, json: false, temperature: 0.7 }, opts);
  ctx = Object.assign({ purpose: 'request', topic: '', deadline: Date.now() + 8 * 60000 }, ctx);
  const all = await listModels();
  const outcome = new Map();                       // model -> what happened (for the final message)
  for (const [m, sk] of skipped) if (Date.now() < sk.until && all.includes(m)) outcome.set(m, sk.why);
  for (let round = 1; round <= 3; round++) {
    // Start with the model that last worked; models that just failed or were busy go to the back.
    const list = all.filter(m => !(skipped.has(m) && Date.now() < skipped.get(m).until))
      .map((m, i) => ({ m, i, rank: m === lastModel ? -1 : (cooling.get(m) || 0) > Date.now() ? 1 : 0 }))
      .sort((a, b) => a.rank - b.rank || a.i - b.i).map(x => x.m);
    if (!list.length) break;
    let busyWait = 0, anyBusy = false;
    for (const model of list) {
      if (Date.now() > ctx.deadline) break;
      for (let k = 0; k < 2; k++) {                // k=1: same model again without Google Search
        const useSearch = opts.search && searchOn();
        try {
          const out = await queued(() => call(model, prompt, { ...opts, search: useSearch, json: opts.json || !useSearch }, ctx));   // strict JSON whenever search isn't used
          lastModel = model;
          return out;
        } catch (e) {
          if (isKeyProblem(e)) throw new Error('Google rejected the API key: ' + e.message);
          if (isUnavailable(e)) {
            skipped.set(model, { until: Date.now() + 24 * 3600e3, why: 'retired / not available to this key' });
            outcome.set(model, 'retired / not available to this key');
            log.warn('gemini.skip_model', { message: `${model}: not available to this key; trying next model` });
            break;
          }
          if (useSearch && (e.searchQuota || e.status === 429 || (e.status === 400 && /search|grounding|tool/i.test(e.message)))) {
            searchOffUntil = Date.now() + 60 * 60000;   // search is optional: drop it for an hour
            log.warn('gemini.search_off', { message: `Google Search refused (HTTP ${e.status}); writing questions without it for the next hour` });
            continue;
          }
          if (e.zero) { skipped.set(model, { until: Date.now() + 24 * 3600e3, why: 'free limit is 0 for this model' }); outcome.set(model, 'free limit is 0 for this model'); log.warn('gemini.skip_model', { message: `${model}: free-tier limit is 0` }); break; }
          if (e.daily) { skipped.set(model, { until: Date.now() + 12 * 3600e3, why: 'daily free limit used up' }); outcome.set(model, 'daily free limit used up'); log.warn('gemini.skip_model', { message: `${model}: daily limit used up` }); break; }
          if (transient(e)) {
            cooling.set(model, Date.now() + Math.max(e.retryMs || 0, 3 * 60000));
            anyBusy = true;
            busyWait = Math.max(busyWait, e.retryMs || 30000);
            outcome.set(model, e.status === 429 ? 'busy: per-minute rate limit (429)' : `Google error ${e.status}${e.status === 504 ? ' (timed out)' : ''}`);
            break;
          }
          outcome.set(model, `HTTP ${e.status || '?'}: ${e.message.slice(0, 120)}`);
          log.warn('gemini.model_error', { message: `${model}: ${e.message.slice(0, 200)}; trying next model` });
          break;
        }
      }
    }
    if (!anyBusy || round === 3) break;
    const wait = Math.min(Math.max(busyWait, 15000), 65000);
    if (Date.now() + wait > ctx.deadline) break;
    onStep(ctx, `All Gemini models are busy (free-tier rate limit). Waiting ${Math.round(wait / 1000)} s, then round ${round + 1} of 3`);
    log.info('gemini.wait_round', { message: `All models busy; waiting ${Math.round(wait / 1000)}s before round ${round + 1}` });
    await sleep(wait);
  }
  const reasons = [...outcome.values()];
  const detail = [...outcome].map(([m, r]) => `${m}: ${r}`).join('; ');
  let head;
  if (!reasons.length) head = 'No Gemini model could be tried.';
  else if (reasons.every(r => /busy|limit|Google error/.test(r) || /retired/.test(r)) && reasons.some(r => /busy|limit/.test(r)))
    head = "Gemini's free tier is turning requests away right now (rate limits). Try New questions again in a few minutes.";
  else head = 'No Gemini model could answer.';
  throw new Error(`${head} Details: ${detail}`);
}

/* Live check for Review → Server logs → "Test Gemini": one tiny call per model (no search),
   then one call with Google Search on the first model that works. */
async function probe() {
  const out = { key: !!KEY, models: [], search: null, server: (process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7) };
  if (!KEY) return out;
  models = null;                                          // re-read the list
  try { await listModels(); } catch (e) { out.error = e.message; return out; }
  for (const m of models.slice(0, 8)) {
    const t = Date.now();
    try {
      const r = await fetch(`${BASE}/models/${m}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with the single word OK.' }] }], generationConfig: { maxOutputTokens: 256 } }),
        signal: AbortSignal.timeout(45000)
      });
      const j = await r.json().catch(() => ({}));
      out.models.push(r.ok ? { model: m, ok: true, ms: Date.now() - t } : { model: m, ok: false, ms: Date.now() - t, status: r.status, message: ((j.error && j.error.message) || '').slice(0, 300) });
      if (r.ok) skipped.delete(m);
    } catch (e) { out.models.push({ model: m, ok: false, ms: Date.now() - t, message: e.message }); }
    await sleep(1500);
  }
  const good = out.models.find(x => x.ok);
  if (good) {
    const t = Date.now();
    try {
      const r = await fetch(`${BASE}/models/${good.model}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Search the web: what is the official website of the Railway Recruitment Board? Reply in one line.' }] }], tools: [{ google_search: {} }] }),
        signal: AbortSignal.timeout(60000)
      });
      const j = await r.json().catch(() => ({}));
      out.search = r.ok ? { model: good.model, ok: true, ms: Date.now() - t } : { model: good.model, ok: false, status: r.status, message: ((j.error && j.error.message) || '').slice(0, 300) };
      searchOk = r.ok;
      if (r.ok) searchOffUntil = 0;
    } catch (e) { out.search = { model: good.model, ok: false, message: e.message }; }
  }
  log.info('gemini.probe', { message: `Test: ${out.models.filter(x => x.ok).length}/${out.models.length} models answered; search ${out.search ? (out.search.ok ? 'works' : 'refused') : 'not tested'}`, details: out });
  return out;
}

module.exports = {
  enabled: !!KEY, ask, setLogger, probe,
  setStepHandler: fn => { onStep = fn; },
  describe: () => lastModel || FORCED || 'gemini-flash'
};
