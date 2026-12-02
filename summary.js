'use strict';
/* A human-readable picture of a user's progress, stored next to the app's own compact "state"
   in the progress collection as "summary". It is rebuilt on every sync. It is for reading/checking:
   the app itself reads "state", so editing "summary" does not change anything in the app. */
const TOPICS = require('./shared/topics.json');
const TOPIC = new Map(TOPICS.map(t => [t.id, t]));
const PLAN_DAYS = 41;

const r2 = n => Math.round(n * 100) / 100;
const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function currentStreak(dates) {
  const set = new Set(dates || []);
  let d = todayIST();
  if (!set.has(d)) d = addDays(d, -1);
  let n = 0;
  while (set.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

function buildSummary(state, username) {
  state = state || {};
  const days = Object.entries(state.days || {}).map(([day, r]) => ({
    day: Number(day), date: r.date || '', right: r.c || 0, wrong: r.w || 0,
    unanswered: Math.max(0, (r.n || 0) - (r.c || 0) - (r.w || 0)), marks: r2(r.m || 0), outOf: r.n || 0
  })).sort((a, b) => a.day - b.day);
  let nextDay = 1; while (nextDay <= PLAN_DAYS && (state.days || {})[nextDay]) nextDay++;
  const topics = Object.entries(state.topic || {}).filter(([, v]) => Array.isArray(v) && v[0] > 0).map(([id, v]) => {
    const t = TOPIC.get(id) || { name: id, section: '' };
    return { section: t.section, topic: t.name, answered: v[0], right: v[1], accuracy: Math.round(v[1] / v[0] * 100) + '%' };
  }).sort((a, b) => a.section.localeCompare(b.section) || a.topic.localeCompare(b.topic));
  const byTopic = {};
  for (const m of state.mistakes || []) {
    const id = m.t || (m.ai && m.ai.t) || '?';
    const name = (TOPIC.get(id) || { name: id }).name;
    byTopic[name] = (byTopic[name] || 0) + 1;
  }
  const tests = (state.mocks || []).map(m => ({ date: m.date || '', test: m.title || m.kind || '', right: m.c || 0, wrong: m.w || 0, marks: r2(m.m || 0), outOf: m.n || 0 }));
  const dates = (state.dates || []).slice().sort();
  const answered = topics.reduce((a, t) => a + t.answered, 0), right = topics.reduce((a, t) => a + t.right, 0);
  return {
    username,
    lastUpdated: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST',
    currentStreakDays: currentStreak(dates),
    bestStreakDays: Math.max(state.best || 0, currentStreak(dates)),
    daysCleared: days.length,
    planDays: PLAN_DAYS,
    nextDay: nextDay > PLAN_DAYS ? 'plan complete' : nextDay,
    lastStudied: dates.length ? dates[dates.length - 1] : null,
    totalAnswered: answered,
    overallAccuracy: answered ? Math.round(right / answered * 100) + '%' : null,
    days, topics,
    mistakeBook: { total: (state.mistakes || []).length, byTopic },
    tests
  };
}

module.exports = { buildSummary };
