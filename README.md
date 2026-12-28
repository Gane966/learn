# Line Clear — exam prep with sync (laptop + Android)

One account, same progress everywhere. The laptop uses the website; the phone uses the Android app.
Both save to your MongoDB database through a small server, so the database password never sits inside the app.

```
Laptop browser ─┐
                ├──► Line Clear server (Render, free) ──► MongoDB Atlas  (database: lineclear)
Android app  ───┘
```

## Two apps, one account
| App | Page | Who can use it |
|---|---|---|
| **Line Clear 40** (RRB Station Master) | `/` (`web/index.html`) | everyone with an account |
| **Merge Ready** (Senior Backend + AI interview, 7 days) | `/interview.html` | users the admin has approved |

The **Apps** button at the top of both apps switches between them and opens the last one used next time.

**Access requests.** A user taps Apps → Ask for access. The admin sees a red number on the Apps button in either app
and taps Approve or Decline, and can remove access later (progress is kept). Requests are stored in `app_access`.
The server checks access on every request for lessons and progress, so hiding a button is not the protection.

**Merge Ready files**
- `interview/`: lessons and interview answers (`days.js`), quiz (`quiz.js`), Python problems (`problems.js`), SQL problems and
  the made-up database (`sql.js`), final exam (`exam.js`), incidents (`incidents.js`). To add a question, add it to one of these.
- `web/interview/`: the screens (`app.js`), Python and SQL runners and editor (`engine.js`), pretend API (`apisim.js`), look (`style.css`), drawings and icons (`art.js`).
- `web/apps.js`: the app switcher and access requests, used by both apps.
- `access.js`: access rules on the server. `web/interview/merge.js` must stay an exact copy of `shared/merge.js`.
- `interview/examples.js`: three worked examples per Python problem; `interview/examples.json` holds their real outputs.
- `interview/visuals.js`: an animated diagram for every lesson (boxes, arrows, captioned steps), plus "Try it" programs
  and SQL queries. `interview/mustknow.js`: the "Must know for the interview" checklist for each day.
- `web/interview/viz.js`: the step-through player (watch Python run line by line; lists, dicts, sets, linked nodes and
  objects drawn as they change). `web/interview/flow.js`: plays the lesson diagrams.
- `tools/interview/tracer.py`: the line tracer the player uses (a copy lives inside `engine.js`).
  Run `node tools/interview/build_examples.js` after changing problems, examples or visuals: it runs every example
  against the model solution, every Try it program and checks every diagram, and refuses to finish if anything fails.
- Problems and the Python and SQL consoles are full-screen workspaces: on laptops the problem sits on the left and the
  editor and results on the right (both dividers can be dragged); on phones, Problem / Code / Result tabs.
- Python runs on the user's device with Pyodide 0.27.7 (first use downloads about 13 MB from jsDelivr, or from this server if
  that is blocked). SQL uses sql.js (SQLite), shipped with the app. Learners' code never runs on the server.

## What's in this folder
| Path | What it is |
|---|---|
| `server.js` | The server: sign-in, progress sync, and it serves the website |
| `shared/merge.js` | Combines phone and laptop progress so nothing is lost |
| `web/index.html` | The app itself (all questions, 41-day plan, mocks) |
| `android/` | Android app; it shows the same app and syncs through the server |
| `render.yaml` | Hosting settings for Render |
| `.github/workflows/build-apk.yml` | Builds the APK on GitHub for free |

## Database layout (created automatically the first time the server starts)
MongoDB calls tables **collections**. Database `lineclear` gets three:

**apps**: one document per job profile. Add a new document here for each future exam.
```json
{ "_id": "rrb-station-master", "name": "RRB Station Master", "exam": "RRB Station Master CBT (CEN 08/2026)",
  "category": "Railways", "planDays": 41, "durationMinutes": 120, "totalMarks": 100,
  "negativeMarking": "1/3 mark per wrong answer",
  "sections": [{ "key": "A", "name": "Basic Science & Mathematics", "marks": 30 }, "…"],
  "active": true, "version": 1, "createdAt": "…" }
```
**users**: `username` (unique), `name`, `role` (`"admin"` or `"customer"`), `preferences` (`{ "theme": "system" | "light" | "dark" }`),
`passwordHash` (bcrypt, never the real password), `createdAt`, `lastLoginAt`. Usernames listed in `ADMIN_USERS`
(default `gabbar`) are set to `admin` every time the server starts; everyone else is `customer`.

**progress**: one document per user per app: `userId`, `appId`, `state` (days cleared, study dates,
topic accuracy, mistake book, test scores), `updatedAt`. Unique on `userId + appId`.

## Setup (about 20 minutes, all free)

### 1. MongoDB Atlas: allow the server to connect
In Atlas → **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`).
Render's free servers don't have a fixed IP, so this is needed. Your database is still protected by its password.

### 2. Put this folder on GitHub
Create a new repository (e.g. `LineClear`), click **uploading an existing file**, drag in everything in this
folder (including the hidden `.github` folder) and commit.

### 3. Start the server on Render
1. Sign up at render.com with your GitHub account.
2. **New → Blueprint**, pick your `LineClear` repository. Render reads `render.yaml`.
3. When asked for `MONGODB_URI`, paste your MongoDB connection string exactly as you have it. It stays private in Render.
   (This repository is public, so never put the connection string in any file here.) The server creates and uses a database called `lineclear`.
4. Click **Apply**. After a few minutes you get an address like `https://lineclear-xxxx.onrender.com`.
5. Open that address on your laptop. You should see the Line Clear sign-in screen. Create your account.
   In Atlas → **Browse Collections**, database `lineclear` now shows `apps`, `users` and `progress`.

The free server sleeps after 15 minutes without use; the first visit after that takes up to a minute.
The app keeps working meanwhile and syncs as soon as the server wakes.

### 4. Point the Android app at your server
In GitHub open `android/app/src/main/assets/config.js`, click the pencil icon, replace
`https://YOUR-SERVER.onrender.com` with your Render address, and commit.
This starts the APK build under **Actions**. Download **LineClear-apk**, unzip, install `app-debug.apk`
on your phone, and sign in with the same username and password.

## Daily sets and the question bank (Today and Practice)
**Daily sets.** A study day has 30 questions, all from that day's four topics, split like the exam
(9 maths/science, 9 data analysis, 6 logic/reading, 6 mental reasoning). They come first from the question
bank, picking questions you haven't solved (oldest first, so the checked core set comes before Gemini
questions). Built-in questions fill in only if a topic's bank runs short or the server can't be reached.
Weak-topic days use the bank the same way.

**Mocks, sectional tests and the final exam** keep the exam's topic mix but take unsolved bank questions
for every topic (one request); built-in questions only fill topics whose bank has run out.

**Low-question warning (Today)**: if the next day's topics have fewer unsolved questions than the set needs,
Today shows them with a **Get new questions** button, so the day doesn't fall back to repeated built-ins.

**Today** always shows the next day to do: its four topics with their key points (tap to read before
starting) and the start button. A day already cleared today shows as a small ticket under the board. The
streak is drawn as a stretch of track, one sleeper per day for the last 14 days, with the current streak,
best streak and how many more days beat the best. Clearing two days on one date counts once for the streak.
What a bank question tests is shown after answering, not before, so it doesn't give the method away.

**Moving between questions**: every set has **‹ Previous** and **Next ›** (unanswered questions can be
skipped and come back to) and a grid button in the header that shows every question as right, wrong or not
answered and jumps to any of them. Daily sets are shuffled, and their topic and source are hidden until the
question is answered; the explanation then names the topic.

**Wrong and left questions**: the results screen of every set has **Go over what you missed**: Wrong (N)
and Left (N) open the answers filtered to those questions (your answer, the correct one, the explanation), and
**Practise these again** runs them as a new set. Each cleared day keeps its wrong and left questions
(`progress.state.days[N].wl`, `[questionKey, yourAnswer]`), so on the Route you can tap a day's **right**, **wrong** or
**left** count to open those questions in a side panel (a full-screen sheet on phones) with a **Close** button
(Esc also closes): each question with your answer, the correct one and the explanation, Read later, and
practise them again. Each cleared day keeps all its questions (`progress.state.days[N].qa`:
`[questionKey, yourAnswer, 0 right | 1 wrong | 2 left]`). Bank questions are fetched by id
(`POST /api/new-questions/:appId/byids`). Days cleared before this was added are rebuilt from the answers
recorded that day for the day's topics (`GET /api/new-questions/:appId/day-missed?right=1`), capped at that
day's own counts; built-in questions from those days can't be shown.

**Practice → Wrong & saved**: a second tab listing the mistake book and Read later questions together, with
filters (All / Wrong / Saved), practice buttons, **Understood, remove** and a Read later toggle.

**Read later**: every question (sets, practice, mocks, and the answer review after a test) has a
**Read later** button. Saved questions are listed in Review with the answer, what the question tests and the
explanation; **Understood, remove** takes one off, and **Practise** runs up to 20 of them as a set. Stored in
`progress.state.later` (`{ key: { at, it } }`, removals kept as `it: null` so they sync), readable in
`progress.summary.readLater`.

**Route details**: tap a cleared day to see its marks, right/wrong/left, time taken (and seconds per
question), and a bar per topic with right, wrong and left answers and the time spent on that topic. Saved in
`progress.state.days[N]` as `s` (seconds) and `tp` (`{ topicId: [right, wrong, left, seconds] }`); readable in
`progress.summary.days[].timeMinutes` and `byTopic`. Time only counts while the app is on screen.
Days cleared before this was added show marks only.

**Where questions come from**: every set (days, revision, Practice, Weakest topics, mocks, final exam) takes
questions from the database bank first. Built-in questions are used only when a topic's bank is fully solved,
when signed out, or when the server can't be reached; the first question then says why, and every question
shows a small "Question bank" or "Built-in question" tag. The app waits up to 75 s for the free Render server
to wake ("Waking the server…") before falling back.

**Pace**: practice and daily sets show time used against exam pace (72 s per question), e.g. `12:30 / 36:00`.

**Reporting a wrong question**: after answering (and in the answer review) there's a "Report it" link. Reports
are stored readable in `question_reports` (reason, note, question, options, marked answer, who and when).
The admin sees a badge and a **Reported questions** card in Review: **Hide question** sets the bank question
to `status: "hidden"` for everyone; **Dismiss** closes the report.

**Revision (optional, on Today)**: 10, 15 or 20 questions from your last 7 study days (a rolling window:
on Day 10 it covers Days 4–10). Order of picking: bank questions you got wrong in that window, then
mistake-book questions from those days' topics, then bank questions you got right, then built-in questions
on those topics to make up the number. Shuffled; doesn't count towards the streak or change what's solved.

**Practice cards** show how many questions the topic has and how many you've solved, with one button:
- **Practise · N left**: up to 10 of your unsolved questions.
- **Get new questions**: appears only once you've solved every question in the topic. Gemini then writes
  brand-new ones, checked against the whole pool so none repeats (about a minute or two).
- At 80 questions a topic is full; after that only built-in extra practice is offered.

Questions come from a shared pool, so every question is written once and reused by all users.
- `new_questions`: the pool, one readable document per question, at most 80 per topic, no duplicates
  (same text, or 85% the same words).
- `user_new_questions`: which questions each user has received and their first answer (`yourAnswer`,
  `result`, `answeredAt`). A question counts as **solved** once answered. Questions handed out but never
  answered (a set left half way) are handed out again.

Gemini only writes questions when someone taps **Get new questions**; nothing is written in the background.
It searches the web for the current exam style, writes new original questions, a second pass re-solves
each one and drops any whose answer doesn't match.

Setup (free): get a key at **aistudio.google.com → Get API key → Create API key**, then add it as
**GEMINI_API_KEY** in Render → your service → Environment. The server picks the newest Gemini Flash model
your key can use, spaces requests to stay under the free per-minute limit, switches models if one hits its
daily limit, and uses Google Search grounding when the key allows it.
Optional: `GEMINI_MODEL` to force a model, `USE_WEB_SEARCH=false` to skip search.
(Alternative: set `ANTHROPIC_API_KEY` instead to use Claude; Gemini is used when both are set.)

## All users (admin)
Profile → **All users** (also linked in Review for the admin). Shows how many users there are, how many
studied today, were active this week or have missed days, then one card per user: status (studied today /
yesterday / missed N days / not started), day in the plan, streak and best, accuracy, last day's marks, best
full mock, study time today and the 7-day average, last active and join date. **Show details** lists recent
days (marks, right, wrong, time), weakest topics, tests and question-bank answers. Search by name, sort by
last active, day, streak, recent marks or name. Server: `GET /api/admin/users` (admin only), built from each
user's `progress.summary`.

## Profile page
Tap the round initials at the top right (phone and laptop). It shows your name, username, role
(Admin/Customer), member since and last sign-in; your stats (days cleared, streak, questions and accuracy,
tests, mistake book, projected score, core-set and new-question progress); the apps you use (future job
profiles appear here automatically); and the theme (System/Light/Dark, saved to your account so every device
follows it). Account controls live here too: Sync now, Sign out, check for app updates, change your name or
password.

## Screen time (Profile page)
- **Today**, **weekly average** (per day, last 7 days) and **monthly average** (per day, last 30 days), each split
  into **focused** and **partial** time, a per-day chart (7 or 30 days) and a **by job** table.
- **Focused**: a visit of 1 minute or more where at least one question was answered or a test was taken.
  **Partial**: the app was only opened and looked at, or closed within a minute.
- Time counts only while the app is on screen and in use (a tap, key, scroll or mouse move in the last 2 minutes;
  10 minutes while a question or test is open). A visit ends when the app is closed, hidden or idle for 5 minutes.
- Averages use the days since tracking started, so the first week isn't diluted by empty days.
- Stored in `progress.state.st` per device and per day (`[focusedSec, partialSec, focusedVisits, partialVisits]`),
  kept 62 days, added up across phone and laptop. Readable totals are in `progress.summary.screenTime`.

## Logs
- **Render → your service → Logs**: everything: one line per API request, every step of question fetching,
  each Gemini call, warnings and errors. Never includes passwords, sign-in tokens or progress data.
- **MongoDB → lineclear → app_logs**: **errors only**, at most **1,000** entries (`LOG_CAP` in Render to change).
  When 1,000 are stored, storage is full: new errors still appear in Render's logs but are not saved until
  some are deleted. Entries are never deleted automatically.
- **Admin** (username `gabbar`; set `ADMIN_USERS=name1,name2` in Render to change): gets a red banner on Today
  and a badge on Review for new errors or full storage, and can view, filter and delete errors (one, selected
  or all) in **Review → Server errors**. Other users see none of this.

## App updates
Every push builds a new APK with a higher build number, signed with the same key
(`android/keystore/lineclear.jks`), so it installs over the old app and keeps your data.
The app checks for a newer build when it opens and shows a yellow "New version available" banner on Today;
Review → Account also has "Check for updates". Android requires you to tap Install yourself for apps
from outside the Play Store.

## Core question set (487 questions, every topic)
`shared/core_questions.json` holds at least 10 hand-written questions for each of the 47 topics, spread across
each topic's sub-topics (the `covers` field says which). The server loads them into `new_questions`
(`source: "core-set"`) on startup; questions already in the database are left alone, so edits or `"hidden"`
made in Atlas are kept. Daily sets and Practice hand out the core set first, then Gemini questions.
Review → Question bank shows the count per topic.

To change the core set: edit `tools/core/*.py`, run `python3 tools/core/build.py` (it re-checks every answer:
393 are recomputed by the script, syllogisms are tested against every possible Venn diagram and seating/order
puzzles against every arrangement), and commit the regenerated `shared/core_questions.json`.

## Reading and editing the data in MongoDB Atlas
Atlas → Browse Collections → database `lineclear`. Documents are stored with readable field names.

**new_questions** (one per question; safe to edit by hand)
```
topicName:     "Number system"            section: "Basic Science & Mathematics"
question:      "What is the unit digit of 7^95?"
options:       { A: "3", B: "7", C: "9", D: "1" }
correctOption: "A"                        explanation: "95 ÷ 4 leaves 3, so 7³ ends in 3."
status:        "active"                   ← set to "hidden" to stop handing out a bad question
appId, topicId, source, createdAt, hash   ← leave these as they are
```
Edits take effect the next time questions are handed out. `correctOption` must be A, B, C or D;
a question with a broken edit is skipped and logged as `newq.bad_question`.

**user_new_questions** (who received which question, and how they answered)
`username`, `topicName`, `questionPreview`, `correctOption`, `yourAnswer` (A–D or null),
`result` ("right", "wrong" or "not answered yet"), `assignedAt`, `answeredAt`.

**progress** (one per user per app)
- `summary`: readable view, rebuilt on every sync: current and best streak, days cleared,
  each day's date and score, accuracy per topic, mistake book by topic, test scores. Read-only:
  the app does not read it, so changing it changes nothing.
- `state`: the app's own data in compact form (what the app actually uses).

**users**: `username`, `name`, `createdAt`, `lastLoginAt`, `passwordHash` (never the real password).

Data saved in the older short format (`q`, `o`, `a`, `e`, `topic`, `chosen`, `correct`) is converted
automatically when the server starts.

## How sync works
- Progress saves on the device first, so the app works offline.
- It syncs a moment after each answer, whenever the app is reopened, and when the internet comes back.
- If you used both devices offline, the server combines them: every cleared day and study date is kept,
  topic accuracy keeps the copy with more practice, and test histories are merged.

## Adding a job profile later
1. Insert a document into `apps` (new `_id`, e.g. `rrb-ntpc`).
2. The question content and study plan for that exam need to be built into the app, the same way the
   RRB Station Master content is. The server and database already support any number of profiles.

## After setup: change your database password
Your current MongoDB password was shared in a chat. In Atlas → **Database Access** → edit the user →
**Edit Password**, then update `MONGODB_URI` in Render → your service → **Environment**. Nothing else changes.


## Daily focus quote (both apps)

- `quotes.js` holds the quotes and focus tips (45 for RRB, 30 for Merge Ready, written for these apps). They are used
  in order, so none repeats until all have been shown.
- At **12:00 AM India time** the server saves each app's quote for the day in MongoDB, collection `daily_quotes`
  (`_id` = `appId:YYYY-MM-DD`, with `appName`, `date`, `text`, `focusTip`, `createdBy`, `createdAt`).
- The free Render server sleeps when no one uses it, so it may be asleep at midnight. The quote is then saved when
  the server starts or on the first visit of the day (`createdBy` says which), so no day is missed.
- An app's job stops once every user of that app has finished its plan.
- `GET /api/quote/:appId` returns the day's quote, or `planDone: true` once this user has cleared the plan
  (RRB: 41 days, Merge Ready: 7 days).
- Today shows it as a "Today's focus" card. The phone caches it for the day, so it shows offline too.


## Phone app updates (no reinstall needed)

- The Android app carries a copy of the pages, so it opens instantly and works offline.
- Every time it opens, it asks the server for `/api/web-manifest`, the list of page files in `web/` with their
  SHA-256 hashes. It downloads only the files that changed, checks every hash, and keeps the full set in its own
  folder (`WebUpdater.java`).
- It switches to the new pages right away, unless a set, a test, the exam or a code editor is open (`lcCanReload()`
  in each page). In that case it waits until you leave that screen. A short "updated" message confirms the switch.
- Progress is not touched: it stays on the phone and on the server.
- If the phone is offline or the server is still waking up, the app keeps its pages and tries again on the next open.
- Each APK release carries `version.json` with its build number; the server reads that file (a plain download,
  so GitHub's API limit can't hide a new build) to decide whether to show "New version available".
- A new APK is built only when the Android app itself changes (`android/`, except `assets/`). That is the only time
  the "New version available" banner appears.
