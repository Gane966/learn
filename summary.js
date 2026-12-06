'use strict';
/* A human-readable picture of a user's progress, stored next to the app's own compact "state"
   in the progress collection as "summary". It is rebuilt on every sync. It is for reading/checking:
   the app itself reads "state", so editing "summary" does not change anything in the app. */
const TOPICS = require('./shared/topics.json');
const { sumScreenTime } = require('./shared/merge.js');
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
    unanswered: Math.max(0, (r.n || 0) - (r.c || 0) - (r.w || 0)), marks: r2(r.m || 0), outOf: r.n || 0,
    ...(r.s ? { timeMinutes: r2(r.s / 60), secondsPerAnswer: (r.c || 0) + (r.w || 0) ? Math.round(r.s / ((r.c || 0) + (r.w || 0))) : null } : {}),
    ...(r.tp ? { byTopic: Object.entries(r.tp).map(([id, v]) => ({ topic: (TOPIC.get(id) || {}).name || id, right: v[0] || 0, wrong: v[1] || 0, left: v[2] || 0, timeMinutes: r2((v[3] || 0) / 60) })) } : {})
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
  // Screen time (all devices added up), in minutes.
  const st = sumScreenTime(state.st || {}), mins = x => Math.round((x || 0) / 60);
  const span = n => { let f = 0, p = 0; for (let i = 0; i < n; i++) { const r = st[addDays(todayIST(), -i)]; if (r) { f += r[0]; p += r[1]; } }
    const first = Object.keys(st).sort()[0]; let days = 0; for (let i = 0; i < n; i++) if (first && addDays(todayIST(), -i) >= first) days++;
    days = Math.max(1, days); return { focusedMinutes: mins(f), partialMinutes: mins(p), totalMinutes: mins(f + p), averageMinutesPerDay: mins((f + p) / days), daysCounted: days }; };
  const screenTime = {
    note: 'Focused = visits of 1+ minute with questions answered or a test taken; partial = only opened and looked around. Idle time is not counted.',
    today: span(1), last7Days: span(7), last30Days: span(30),
    byDay: Object.keys(st).sort().reverse().slice(0, 14).map(d => ({ date: d, focusedMinutes: mins(st[d][0]), partialMinutes: mins(st[d][1]), focusedVisits: st[d][2], partialVisits: st[d][3] }))
  };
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
    tests,
    screenTime,
    readLater: Object.values(state.later || {}).filter(x => x && x.it).sort((x, y) => y.at - x.at).slice(0, 100).map(x => ({
      topic: (TOPIC.get(x.it.ai ? x.it.ai.t : x.it.t) || {}).name || '', savedOn: x.d || new Date(x.at).toISOString().slice(0, 10),
      question: x.it.ai ? String(x.it.ai.q).slice(0, 200) : `(built-in question ${x.it.t}:${x.it.seed})`
    }))
  };
}

module.exports = { buildSummary };
