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
  const ok = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /^gemini-[\d.]+-flash(-lite)?$/.test(n));            // stable Flash models only
  const full = ok.filter(n => !n.endsWith('-lite')).sort((a, b) => ver(b) - ver(a));
  const lite = ok.filter(n => n.endsWith('-lite')).sort((a, b) => ver(b) - ver(a));
  models = full.concat(lite);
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

/* ctx: { purpose, topic, deadline } */
async function ask(prompt, opts, ctx) {
  opts = Object.assign({ search: false, json: false, temperature: 0.7 }, opts);
  ctx = Object.assign({ purpose: 'request', topic: '', deadline: Date.now() + 8 * 60000 }, ctx);
  const all = await listModels();
  const list = all.filter(m => !(skipped.has(m) && Date.now() < skipped.get(m).until));
  if (!list.length) {
    const why = [...skipped.entries()].map(([m, s]) => `${m}: ${s.why}`).join('; ');
    throw new Error("Gemini's free limit is used up for now (" + why + '). New questions will be fetched again later.');
  }
  let lastErr;
  for (const model of list) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      if (Date.now() > ctx.deadline) throw new Error('Took too long. Last problem: ' + (lastErr ? lastErr.message : 'none'));
      try {
        const out = await queued(() => call(model, prompt, { ...opts, search: opts.search && USE_SEARCH && searchOk }, ctx));
        lastModel = model;
        return out;
      } catch (e) {
        lastErr = e;
        if (e.status === 404) { skipped.set(model, { until: Date.now() + 6 * 3600e3, why: 'model not found' }); log.warn('gemini.skip_model', { message: `${model}: not available, trying next model` }); break; }
        if (e.status === 401 || e.status === 403 || (e.status === 400 && /api key/i.test(e.message))) {
          throw new Error('Google rejected the API key: ' + e.message);
        }
        if (opts.search && searchOk && USE_SEARCH && (e.searchQuota || (e.status === 400 && /search|grounding|tool/i.test(e.message)))) {
          searchOk = false;
          log.warn('gemini.search_off', { message: 'Google Search is not available on this key; continuing without it.' });
          continue;
        }
        if (e.zero) { skipped.set(model, { until: Date.now() + 24 * 3600e3, why: 'free limit is 0' }); log.warn('gemini.skip_model', { message: `${model}: free-tier limit is 0, trying next model` }); break; }
        if (e.daily) { skipped.set(model, { until: Date.now() + 12 * 3600e3, why: 'daily limit used up' }); log.warn('gemini.skip_model', { message: `${model}: daily limit used up, trying next model` }); break; }
        if ([429, 500, 502, 503, 504].includes(e.status) && attempt < 3) {
          const wait = Math.min(e.retryMs || 20000 * attempt, 70000);
          if (Date.now() + wait > ctx.deadline) break;
          onStep(ctx, `Gemini is busy (${e.status}); retrying ${model} in ${Math.round(wait / 1000)} s (try ${attempt + 1} of 3)`);
          log.info('gemini.retry', { message: `${model}: HTTP ${e.status}, waiting ${Math.round(wait / 1000)}s before try ${attempt + 1}` });
          await sleep(wait);
          continue;
        }
        if ([429, 500, 502, 503, 504].includes(e.status)) break;   // give up on this model, try the next one
        throw new Error('Gemini: ' + e.message);
      }
    }
  }
  throw new Error('Gemini: ' + (lastErr ? lastErr.message : 'no model worked'));
}

module.exports = {
  enabled: !!KEY, ask, setLogger,
  setStepHandler: fn => { onStep = fn; },
  describe: () => lastModel || FORCED || 'gemini-flash'
};
