'use strict';
/* Everything the Merge Ready app shows, sent as one file to approved users (GET /api/content/backend-ai-interview). */
const sql = require('./sql.js');
const EX = require('./examples.js'), EXOUT = require('./examples.json');   // worked examples; outputs come from tools/interview/build_examples.js
module.exports = {
  days: require('./days.js'), quiz: require('./quiz.js'),
  problems: [...require('./problems.js').map(p => ({ ...p, lang: 'py', exs: (EX[p.id] || []).map((e, i) => ({ ...e, out: ((EXOUT[p.id] || [])[i] || {}).out || '' })) })), ...sql.problems],
  visuals: require('./visuals.js'), mustKnow: require('./mustknow.js'),
  dbSeeds: sql.seeds, exam: require('./exam.js'), incidents: require('./incidents.js'),
  blocks: [['code', 'Coding', 45], ['learn', 'Lessons and quiz', 45], ['speak', 'Interview answers', 45], ['project', 'Project deep dive', 30], ['recall', 'Closed-book recall', 15]],
  baseline: ['I can explain time and space complexity without guessing.', 'I can describe how async I/O differs from CPU parallelism.', 'I can design a secure, tested FastAPI endpoint.', 'I can explain SQL indexes, transactions and connection pools.', 'I can discuss one real project’s architecture, failure and trade-off.']
};
