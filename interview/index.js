'use strict';
/* Everything the Merge Ready app shows, sent as one file to approved users (GET /api/content/backend-ai-interview). */
const sql = require('./sql.js');
module.exports = {
  days: require('./days.js'), quiz: require('./quiz.js'),
  problems: [...require('./problems.js').map(p => ({ ...p, lang: 'py' })), ...sql.problems],
  dbSeeds: sql.seeds, exam: require('./exam.js'), incidents: require('./incidents.js'),
  blocks: [['code', 'Coding', 45], ['learn', 'Lessons and quiz', 45], ['speak', 'Interview answers', 45], ['project', 'Project deep dive', 30], ['recall', 'Closed-book recall', 15]],
  baseline: ['I can explain time and space complexity without guessing.', 'I can describe how async I/O differs from CPU parallelism.', 'I can design a secure, tested FastAPI endpoint.', 'I can explain SQL indexes, transactions and connection pools.', 'I can discuss one real project’s architecture, failure and trade-off.']
};
