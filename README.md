# Line Clear — exam prep with sync (laptop + Android)

One account, same progress everywhere. The laptop uses the website; the phone uses the Android app.
Both save to your MongoDB database through a small server, so the database password never sits inside the app.

```
Laptop browser ─┐
                ├──► Line Clear server (Render, free) ──► MongoDB Atlas  (database: lineclear)
Android app  ───┘
```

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
**users**: `username` (unique), `name`, `passwordHash` (bcrypt, never the real password), `createdAt`, `lastLoginAt`.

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

## New questions (Practice tab)
Each topic card has a **New questions** button. Questions come from a shared pool, so every question
is generated once and reused by all users.
- `new_questions`: the pool. One document per question (`appId`, `topic`, `q`, `o` (4 options), `a`, `e`,
  `hash`, `source`, `createdAt`). Unique on `appId + topic + hash`, so the same question can't be stored twice;
  near-duplicates (85% the same words) are also rejected. **At most 80 per topic.**
- `user_new_questions`: which questions each user has received (`userId`, `questionId`, `topic`,
  `assignedAt`) and their first answer (`chosen`, `correct`, `answeredAt`). Unique on `userId + questionId`.

When a user asks for new questions, the server hands out up to 10 they haven't had. If none are left,
it replies "New questions will be updated soon" and starts a background job: Gemini searches the web
for the current exam style, writes new original questions, a second pass re-solves each one and drops
any whose answer doesn't match, and duplicates are rejected. Once a topic has 80 and the user has had
them all, the app says the limit is reached.

Setup (free): get a key at **aistudio.google.com → Get API key → Create API key**, then add it as
**GEMINI_API_KEY** in Render → your service → Environment. The server picks the newest Gemini Flash model
your key can use, spaces requests to stay under the free per-minute limit, switches models if one hits its
daily limit, and uses Google Search grounding when the key allows it.
Optional: `GEMINI_MODEL` to force a model, `USE_WEB_SEARCH=false` to skip search.
(Alternative: set `ANTHROPIC_API_KEY` instead to use Claude; Gemini is used when both are set.)

## Logs
In the app: **Review → Server logs** (filter by Errors / Warnings / Events / Everything, or by text such as a topic id or `gemini`).
Set `ADMIN_USERS=yourusername` in Render to limit who can see them.

- **Render → your service → Logs**: one line per API request (method, path, status, time, user) plus events.
  Never includes passwords, tokens or progress data.
- **MongoDB → lineclear → app_logs**: important events kept for 30 days, then deleted automatically.
  `event` values: `auth.register`, `auth.login`, `auth.login_failed`, `newq.request`, `newq.job`,
  `newq.job_failed`, `newq.no_api_key`, `server.error`, `client.error` (errors from the phone or laptop app).
  In Atlas → Browse Collections → app_logs, filter with e.g. `{ "level": "error" }` or `{ "username": "ganesh" }`.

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
made in Atlas are kept. **New questions** hands out the core set first, then fetched questions.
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
Edits take effect the next time someone taps **New questions**. `correctOption` must be A, B, C or D;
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
