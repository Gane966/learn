'use strict';
/* Daily motivation for each app: a line to read, and one concrete focus tip for the session.
   Original lines written for these apps (no famous-person attributions, which are so often wrong).
   The day's quote is chosen by date (India time) and stored in MongoDB -> daily_quotes, one document per app
   per day. A midnight job creates it; if the server was asleep at midnight, the first visit of the day does. */
const POOLS = {
  'rrb-station-master': [
    ['Ninety-eight marks are made of small days like today. Clear this one.', 'Put your phone in another room for the next 45 minutes.'],
    ['A train doesn\'t reach the terminus by speed alone. It gets there by never skipping a station.', 'Start with the topic you like least, while your mind is fresh.'],
    ['You don\'t need to feel ready. You need to sit down and begin the first question.', 'Set a timer for 25 minutes, work without stopping, then take 5 minutes off.'],
    ['Every wrong answer you understand today is one the exam can\'t take from you.', 'Write down why you got each mistake wrong, in one line.'],
    ['Accuracy first, speed second. Speed comes from questions you have already understood.', 'Read every question to the end before you look at the options.'],
    ['The signal is green. The only thing left is to move.', 'Keep a glass of water and a pen on the desk before you start.'],
    ['Thirty focused minutes beat three distracted hours.', 'Close every tab and app except this one.'],
    ['Someone with your exact syllabus is studying right now. Make your hour count more.', 'Tell the people at home you need the next hour without interruptions.'],
    ['Confidence in the exam hall is built at this desk, one practice set at a time.', 'Sit at the same place, at the same time, as often as you can.'],
    ['Don\'t count the days left. Make the day you have count.', 'Decide before you start: which set, how many questions, how long.'],
    ['Hard questions are not a sign you are behind. They are where the marks are hiding.', 'Give a stuck question two minutes, mark it, and move on.'],
    ['Revision is not repetition. It is the moment memory turns into marks.', 'Say the key formula out loud before you use it.'],
    ['The negative mark is a teacher: guess only when you can rule out two options.', 'Practise skipping. Leave at least one question today on purpose.'],
    ['Discipline is choosing what you want most over what you want now.', 'Silence notifications until your set is done.'],
    ['Steady is fast. Rushed is slow.', 'Breathe in for four, out for six, three times, before you begin.'],
    ['Your streak is a promise to yourself. Keep it today.', 'Even on a hard day, do one short set. Never break the chain twice.'],
    ['Results are quiet for weeks, then appear all at once. Keep going.', 'Look at your Route: notice how far you have already come.'],
    ['Data questions reward patience: read the units, the axis, the total.', 'Underline what the question actually asks before you calculate.'],
    ['The mind wanders. Bring it back gently, as many times as it takes.', 'When you catch yourself drifting, write the thought down and return.'],
    ['A small, finished set is worth more than a big, abandoned plan.', 'Finish what you start today, even if it takes longer.'],
    ['You are not competing with toppers today. You are competing with yesterday\'s you.', 'Beat one number from yesterday: accuracy, time, or questions solved.'],
    ['Mistakes in practice are cheap. Mistakes in the exam are expensive. Make them here.', 'Redo two questions from your mistake book before new ones.'],
    ['Time management in the exam starts with time management today.', 'Practise with the clock showing: 72 seconds a question.'],
    ['Strong basics make tough questions ordinary.', 'Spend ten minutes on the formulas of today\'s topic before the set.'],
    ['The platform is the same for everyone. What you do before the train arrives is yours.', 'Plan tomorrow\'s session in one line before you stop today.'],
    ['Tired is not the same as done. Rest, then return.', 'Take a short walk between sets, not a scroll.'],
    ['Each concept you master is one less thing to fear.', 'Explain one idea from today to someone, or to an empty chair.'],
    ['You have already done harder things than this. This is just next.', 'Start with an easy warm-up question to get moving.'],
    ['Patience with yourself is part of preparation.', 'If a session goes badly, write one thing that went well.'],
    ['Consistency turns ordinary effort into extraordinary results.', 'Keep your study time at the same hour each day.'],
    ['Read slowly, solve quickly. Most errors happen in the reading.', 'Re-read the question once before you tick your answer.'],
    ['Every station you clear brings the destination closer.', 'Look only at today\'s day on the Route, not the whole line.'],
    ['Focus is a muscle. Today you train it.', 'Try one 40-minute block with no breaks and no phone.'],
    ['Do the work that the exam will ask for, not the work that feels comfortable.', 'Pick your weakest section for the first half hour.'],
    ['A calm mind finds answers a panicked one misses.', 'If you feel anxious, slow down for one question, then continue.'],
    ['You are closer than you were yesterday. That is the only progress that matters.', 'Tick off today on the Route before you close the app.'],
    ['Practise as if it\'s the exam, so the exam feels like practice.', 'Do today\'s set in one sitting, the way the real paper works.'],
    ['Little by little, the syllabus becomes yours.', 'Revisit one old topic for ten minutes after today\'s set.'],
    ['Small gains each day become big marks on result day.', 'Note today\'s accuracy and try to raise it by one question tomorrow.'],
    ['Finish strong. The last stretch decides the journey.', 'Sleep well tonight: memory is made while you sleep.'],
    ['The hardest part was starting. You already did that.', 'Keep the plan simple: today\'s set, then the mistakes from it.'],
    ['Discipline outlasts motivation. Show up anyway.', 'Lay out tomorrow\'s study place tonight.'],
    ['Every question answered carefully is a vote for the result you want.', 'Mark the questions you guessed, and review them after.'],
    ['You were built for this kind of steady work.', 'Drink water, sit upright, and start the timer.'],
    ['One more day on the line. One more day closer.', 'End the session by writing tomorrow\'s first task.']
  ],
  'backend-ai-interview': [
    ['Interviews reward clear thinking you can say out loud. Practise saying it today.', 'Explain one solution aloud, as if to an interviewer, before you code it.'],
    ['You don\'t need to know everything. You need to reason well about what you don\'t know.', 'When stuck, write down what you do know first.'],
    ['Every bug you find today is a story you can tell in the interview.', 'Note the trickiest bug you fixed, and how you found it.'],
    ['Simple first, then better. Interviewers want to see the path, not just the answer.', 'Start each problem with the brute force and its Big-O.'],
    ['Senior means trade-offs. Practise naming two options and choosing one.', 'For every design choice today, say one thing it costs.'],
    ['Deep work is rare and valuable. One hour of it today is enough.', 'Turn off notifications and close chat apps for one session.'],
    ['Consistency beats cramming. Show up for today\'s block.', 'Do the next block on Today before anything else.'],
    ['Code that is easy to read is code that is easy to trust.', 'Name variables so the code explains itself.'],
    ['Tests are how you prove you understood the problem.', 'Write the edge case test before the code today.'],
    ['Confidence comes from reps, not from reading.', 'Solve one problem without looking at hints first.'],
    ['When you can explain it simply, you understand it.', 'Teach one concept from today in three sentences.'],
    ['Interviews are conversations. Ask the question behind the question.', 'Before solving, list two clarifying questions.'],
    ['Systems fail. Great engineers plan for it.', 'For one design today, ask: what happens at 10× traffic?'],
    ['Progress is quiet. Trust the work.', 'Look at your merge graph: count what you have already finished.'],
    ['The best way to remember is to retrieve. Test yourself before you reread.', 'Do the recall questions without notes first.'],
    ['A calm voice and a clear structure carry a lot of weight in an interview.', 'Record yourself answering one question and listen back.'],
    ['Practise under the clock so the clock doesn\'t surprise you.', 'Start the timer on Today for your coding block.'],
    ['Know your projects as well as you know your code.', 'Write the one-line story of your best project: problem, action, result.'],
    ['Small steps every day compound into readiness.', 'Pick one thing from Must know and make it yours today.'],
    ['Mistakes in practice are free lessons.', 'Revisit one item in your mistakes list before new work.'],
    ['Depth over breadth: know a few things very well.', 'Go one level deeper on today\'s hardest lesson.'],
    ['You have shipped real things. Interviews just ask you to talk about them.', 'Prepare one failure story and what you learned from it.'],
    ['Focus on the next problem, not the whole list.', 'Hide everything except the current problem and the editor.'],
    ['Energy is part of preparation. Rest like it matters.', 'Take a five-minute break away from screens between blocks.'],
    ['Good engineers say "I\'m not sure, here is how I would find out."', 'Practise saying your assumptions out loud.'],
    ['Write it, run it, read the result. Repeat.', 'Use Step through on one solution to see exactly what it does.'],
    ['Clarity is a skill. Practise it like one.', 'Summarise your answer in one sentence before giving details.'],
    ['The interview is the last step. The work is what you do now.', 'Finish one full block on Today without switching tasks.'],
    ['You are closer to ready than you think.', 'List three things you can now explain that you couldn\'t a week ago.'],
    ['Finish the week strong. The exam is a chance to show what you know.', 'Sleep well before the final exam. Memory needs it.']
  ]
};
const IST = 5.5 * 3600e3;
const istDate = (t = Date.now()) => new Date(t + IST).toISOString().slice(0, 10);
const dayNo = date => Math.floor(Date.parse(date + 'T00:00:00Z') / 864e5);
function quoteFor(appId, date) {
  const pool = POOLS[appId]; if (!pool) return null;
  const i = ((dayNo(date) % pool.length) + pool.length) % pool.length;   // walks the list in order: no repeat until it has all been used
  return { number: i + 1, of: pool.length, text: pool[i][0], tip: pool[i][1] };
}
/* Makes sure the day's quote is stored. Safe to call many times: only the first call of the day inserts. */
async function ensureQuote(db, appId, appName, by, date) {
  date = date || istDate();
  const Q = db.collection('daily_quotes'), id = `${appId}:${date}`;
  const have = await Q.findOne({ _id: id }); if (have) return { doc: have, created: false };
  const q = quoteFor(appId, date); if (!q) return { doc: null, created: false };
  const doc = { _id: id, appId, appName, date, text: q.text, focusTip: q.tip, number: q.number, of: q.of, createdBy: by, createdAt: new Date() };
  try { await Q.insertOne(doc); return { doc, created: true }; }
  catch (e) { if (e.code === 11000) return { doc: await Q.findOne({ _id: id }), created: false }; throw e; }
}
/* Runs at 12:00 AM India time every day while the server is awake (and right away at start-up). */
function scheduleMidnight(run, log) {
  const next = () => { const now = Date.now(), ist = now + IST, midnight = (Math.floor(ist / 864e5) + 1) * 864e5 - IST; return midnight - now + 3000; };
  const tick = async () => { try { await run('midnight job'); } catch (e) { log(e); } setTimeout(tick, next()); };
  setTimeout(tick, next());
  return next();
}
module.exports = { POOLS, istDate, quoteFor, ensureQuote, scheduleMidnight };
