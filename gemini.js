'use strict';
/* Google Gemini (free tier) client used to write and check new questions.
   - Finds a usable "Flash" model automatically (Google renames models often).
   - Waits between calls to stay under the free tier's per-minute limit.
   - Falls back to another model if one hits its daily limit, and retries without Google Search
     grounding if search isn't available on the key. */
const KEY = process.env.GEMINI_API_KEY || '';
const BASE = (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com') + '/v1beta';
const FORCED = process.env.GEMINI_MODEL || '';
const GAP_MS = Number(process.env.GEMINI_GAP_MS || 13000);   // ~4–5 calls per minute
const USE_SEARCH = process.env.USE_WEB_SEARCH !== 'false';

let models = null, modelsAt = 0;
const exhausted = new Map();      // model -> time its daily quota ran out
let searchOk = true;
let lastModel = '';

async function listModels() {
  if (models && Date.now() - modelsAt < 6 * 3600 * 1000) return models;
  if (FORCED) { models = [FORCED]; modelsAt = Date.now(); return models; }
  const r = await fetch(`${BASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': KEY } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Gemini: ' + ((j.error && j.error.message) || r.status));
  const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
  const ok = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /^gemini-[\d.]+-flash(-lite)?$/.test(n));            // stable Flash models only
  const full = ok.filter(n => !n.endsWith('-lite')).sort((a, b) => ver(b) - ver(a));
  const lite = ok.filter(n => n.endsWith('-lite')).sort((a, b) => ver(b) - ver(a));
  models = full.concat(lite);
  if (!models.length) throw new Error('Gemini: no Flash model is available for this API key.');
  modelsAt = Date.now();
  return models;
}

// One call at a time, with a gap between calls.
let chain = Promise.resolve(), last = 0;
function queued(fn) {
  const run = chain.then(async () => {
    const wait = last + GAP_MS - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    try { return await fn(); } finally { last = Date.now(); }
  });
  chain = run.catch(() => {});
  return run;
}

async function call(model, prompt, { search, json, temperature }) {
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature, maxOutputTokens: 16384, ...(json ? { responseMimeType: 'application/json' } : {}) },
    ...(search ? { tools: [{ google_search: {} }] } : {})
  };
  const r = await fetch(`${BASE}/models/${model}:generateContent`, {
    method: 'POST', headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  const c = (j.candidates || [])[0];
  if (!c) throw new Error('Gemini returned no answer' + (j.promptFeedback && j.promptFeedback.blockReason ? ' (' + j.promptFeedback.blockReason + ')' : '.'));
  return ((c.content && c.content.parts) || []).filter(p => !p.thought && p.text).map(p => p.text).join('\n');
}

const isDaily = e => e.status === 429 && /per.?day|daily|PerDay/i.test(e.message);
const isSearchProblem = e => (e.status === 400 || e.status === 403 || e.status === 429) && /search|grounding|tool/i.test(e.message);

async function ask(prompt, opts) {
  opts = Object.assign({ search: false, json: false, temperature: 0.7 }, opts);
  const list = (await listModels()).filter(m => !(exhausted.has(m) && Date.now() - exhausted.get(m) < 12 * 3600 * 1000));
  if (!list.length) throw new Error("Gemini's free daily limit is used up. New questions will be fetched again tomorrow.");
  let lastErr;
  for (const model of list) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const out = await queued(() => call(model, prompt, { ...opts, search: opts.search && USE_SEARCH && searchOk }));
        lastModel = model;
        return out;
      } catch (e) {
        lastErr = e;
        if (e.status === 404) break;                                       // model name not available: try next
        if (isDaily(e)) { exhausted.set(model, Date.now()); break; }       // daily quota: try next model
        if (opts.search && searchOk && isSearchProblem(e)) { searchOk = false; continue; } // retry without search
        if (e.status === 429 || e.status === 503 || e.status === 500) {   // per-minute limit or busy: wait, retry
          await new Promise(r => setTimeout(r, 30000 * (attempt + 1)));
          continue;
        }
        throw new Error('Gemini: ' + e.message);
      }
    }
  }
  if (lastErr && isDaily(lastErr)) throw new Error("Gemini's free daily limit is used up. New questions will be fetched again tomorrow.");
  throw new Error('Gemini: ' + (lastErr ? lastErr.message : 'no model worked'));
}

module.exports = { enabled: !!KEY, ask, describe: () => lastModel || FORCED || 'gemini-flash' };
