# NexQode — Technical Design
> Phase 0 output. Backward-compatible additive design; no existing collection is dropped or rewritten.

---

## 1. Target Architecture

```
Browser (React 19 + Vite)
   │  same-origin HTTP, Authorization: Bearer <JWT>   (api.js attaches token)
   ▼
Express 5 (Node, CommonJS)
   ├─ middleware/   helmet · cors · mongo-sanitize · rateLimiters(+providerLimiter, sqlLimiter)
   │                 validate (Zod) · errorHandler · asyncQueue (in-process)
   ├─ routes/        auth · problems · execute · api · ai · user            (existing)
   │                + profile · sql · visualizer · interview · mistakes · career   (new)
   ├─ controllers/   thin per-route controllers (new pattern for new routes only)
   ├─ providers/     githubProvider · codeforcesProvider · platformRegistry    (new)
   ├─ services/      executionService (existing) + sqlSandbox · mistakeClassifier
   │                 revisionScheduler · interviewEngine · cache(TTL, in-process)
   ├─ jobs/          providerSync · revisionDueSweep · reminderSweep          (setInterval sweeps)
   ├─ validators/    zod schemas for every new request body                   (new folder)
   └─ MongoDB (Mongoose)
        existing: User · Problem · Submission · UserData · Message · MistakePattern
        new:      ConnectedProfile · CodingStatsSnapshot · SQLProblem · SQLSubmission
                  VisualizerProgress · SavedVisualization · InterviewSession ·
                  InterviewEvaluation · MistakeRecord · MistakeSummary · RevisionTask ·
                  Internship · Application · ApplicationReminder
   External: Piston/Judge0 · Gemini · Groq · GitHub REST · Codeforces API ·
             better-sqlite3 (in-process, in-memory sandbox DB)
```

Modular folder layout (models/controllers/routes/services/middleware/validators/providers/jobs/utils/tests) is introduced for **new** code only; existing files stay in place so nothing breaks.

## 2. New Database Schemas (all additive)

### 2.1 Universal Coding Profile
```js
ConnectedProfile {
  userId: String, required, index            // from JWT only
  platform: String, enum ['leetcode','gfg','hackerrank','codechef','codeforces','github'], required
  handle: String, required, trim             // platform username
  profileUrl: String, required              // validated https URL
  mode: String, enum ['linked','manual'], default 'linked'   // manual = stats entered by user
  manualStats: { solvedTotal, easy, medium, hard, rating, rank }  // Numbers | null, user-maintained
  lastSyncAt: Date
  lastSyncStatus: String, enum ['ok','failed','unsupported']
  lastSyncError: String, default ''
}
index { userId: 1, platform: 1 }, unique

CodingStatsSnapshot {
  userId: String, required, index
  platform: String, required
  capturedAt: Date, default now, index
  solvedTotal: Number
  easy | medium | hard: Number | null
  rating: Number | null                     // codeforces/codechef
  rank: String | null
  contestsCount: Number | null
  repos: Number | null                       // github
  contributionsLastYear: Number | null        // github
  source: String, enum ['api','manual']      // provenance of every number
}
index { userId: 1, platform: 1, capturedAt: -1 }
```
`UserData` gains optional `publicProfileEnabled: Boolean` + `publicHandle: String` for the consent-gated shareable profile.

### 2.2 SQL Playground
```js
SQLProblem {
  title, difficulty enum, topic enum ['select-where','joins','group-having','aggregates',
        'subqueries','cte','window','set-ops','string-date'], description,
  schemaSQL: String,       // CREATE TABLE + INSERT seed dataset (executed inside sandbox)
  solutionSQL: String,     // hidden from clients
  explanation: String,     // shown after acceptance
  starterSQL: String,
  constraints: [String],
  testCases: [{ name, isHidden, expectedRowsJSON: String, expectedColumnsJSON: String }]
}
SQLTestCase lives embedded in SQLProblem.testCases (single source of truth, hidden rows stripped
in API responses). A separate collection is unnecessary; the spec's SQLTestCase name maps to this
embedded sub-schema.
SQLSubmission {
  userId: String, index; problemId: ref SQLProblem, index
  query: String; status enum ['Accepted','Wrong Output','Query Error','Timeout','Blocked']
  rowCount: Number; execMs: Number; testsPassed; totalTests
}
```

### 2.3 Visualizer persistence
```js
VisualizerProgress {
  userId: String, index; algorithmId: String
  completedRuns: Number; bestFrames: Number; lastPracticedAt: Date
}
index { userId: 1, algorithmId: 1 }, unique
SavedVisualization {
  userId: String, index; algorithmId: String; input: Mixed (JSON); title: String
  framesCount: Number; createdAt
}
```

### 2.4 Adaptive AI Interview
```js
InterviewSession {
  userId: String, index
  category: String, enum ['DSA','SQL','DBMS','OS','Networks','OOPs','SE','SystemDesign','HR','Resume']
  difficulty: String, enum ['Easy','Medium','Hard']
  targetRole: String; durationMinutes: Number
  startedAt; endsAt; status enum ['active','completed','aborted']
  currentDifficulty: String             // adaptive cursor
  questionCount: Number; transcript: [{ role:'interviewer'|'candidate', text, at }]  // bounded, last N kept
  codeSubmitted: String | null
}
InterviewEvaluation {
  sessionId: ref InterviewSession, unique, index; userId: String, index
  scores: { technical, communication, problemSolving, codeCorrectness, codeQuality,
            optimization, edgeCases }    // 0..100 each, AI-generated, schema-validated
  strengths: [String]; improvements: [String]; followUpTopics: [String]
  verdict: String enum ['Strong','Moderate','Needs Work']   // practice-assessment labels only
  aiProvider: String; generatedAt
}
InterviewMessage is embedded in InterviewSession.transcript (bounded context) rather than a
separate collection — keeps context trimming trivial and avoids unbounded reads.
```

### 2.5 Mistake Intelligence
```js
MistakeRecord {
  userId: String, index
  submissionId: ref Submission, index
  problemId; problemTitle
  categories: [{ code: String, enum [15 spec codes], confidence: Number (0..1),
                 evidence: String, source: String enum ['deterministic','ai','manual'] }]
  status enum ['analyzed','pending-ai','disputed']
  createdAt
}
unique index { userId: 1, submissionId: 1 }        // dedupe: one record per submission
MistakeSummary {
  userId: String, unique index
  totalAnalyzed: Number
  byCategory: Map<String, Number>
  byTopic: Map<String, Number>                    // tags of failing problems
  recentMistakeIds: [ObjectId]
  improvementTrend: [{ windowStart, windowEnd, rate }]   // acceptance rate per rolling window
  updatedAt
}
RevisionTask {
  userId: String, index
  problemId: ref Problem; reason: String            // e.g. 'mistake:off-by-one'
  intervals: [1,3,7,15,30] default
  stageIndex: Number; dueAt: Date, index; completedAt
  history: [{ reviewedAt, passed }]
}
index { userId: 1, dueAt: 1 }
```
Existing `MistakePattern` collection is retained read-only for backward compatibility; new reads
prefer MistakeSummary/MistakeRecord. No migration writes touch it.

### 2.6 Career Hub
```js
Internship {
  title, company, category enum [11 spec categories], location,
  mode enum ['Remote','Hybrid','On-site'], stipend: String,
  duration: String, eligibility: String, skills: [String],
  applyUrl: String (https), sourceName: String, sourceUrl: String,
  deadline: Date, lastVerifiedAt: Date,
  visibility enum ['public','user'], ownerUserId: String | null   // user-private entries
  isActive: Boolean
}
index { category: 1, deadline: 1 }
Application {
  userId: String, index; internshipId: ref Internship | null
  company: String; role: String; applyUrl
  stage enum ['Saved','Applied','Online Assessment','Shortlisted','Interview Scheduled',
              'Offer Received','Rejected','Withdrawn']
  notes: String; deadline: Date | null
  history: [{ stage, at }]
  position: Number                                   // Kanban ordering within stage
}
index { userId: 1, stage: 1 }
ApplicationReminder {
  userId: String, index; applicationId: ref Application, index
  remindAt: Date, index; message: String; deliveredAt: Date | null
}
```

## 3. API Contracts (new routes; all write routes use `protect`; ownership = req.user.id)

### 3.1 Profile (`/profile`)
| Method | Path | Body / Query | Response |
|---|---|---|---|
| GET | `/profile/connections` | — | ConnectedProfile[] (never manualStats of other users) |
| POST | `/profile/connections` | { platform, handle, profileUrl } (Zod; platform enum; URL https) | 201 connection |
| DELETE | `/profile/connections/:platform` | — | 204; cascades snapshots retention policy |
| POST | `/profile/manual-stats` | { platform, solvedTotal?, easy?, medium?, hard?, rating?, rank? } | upserts manualStats + snapshot(source:'manual') |
| POST | `/profile/sync` | { platform? } (omit = sync all supported) | per-platform { status, stats } |
| GET | `/profile/analytics` | — | aggregates: totals across platforms, per-platform breakdown (api vs manual provenance flags), heatmap from Submission+Snapshot daily counts, contest ratings |
| GET | `/profile/public/:handle` | — | consent-gated shareable payload (404 unless owner enabled) |
| GET | `/profile/snapshots` | ?platform= | latest snapshot per platform + history (capped 90 days) |
Rate limiting: new `providerLimiter` (10/min) on `/profile/sync`.

### 3.2 SQL (`/sql`)
| Method | Path | Notes |
|---|---|---|
| GET | `/sql/problems` | ?difficulty=&topic=&page= — hidden test rows stripped |
| GET | `/sql/problems/:id` | schemaSQL + sample rows preview; solutionSQL/testCases hidden rows stripped |
| POST | `/sql/run` | { problemId, query } → { columns, rows, rowCount, execMs, error? } — sandbox result only |
| POST | `/sql/submit` | { problemId, query } → judged vs all test cases (public+hidden), saves SQLSubmission |
| GET | `/sql/submissions/me` | auth; paginated history |
| GET | `/sql/submissions/problem/:id` | auth; own history only |
| POST | `/sql/hint` | aiLimiter; graded hint (schema-validated, no full solution) |
Rate limiting: `sqlLimiter` (20/min) on run/submit.

### 3.3 Visualizer (`/visualizer`)
| Method | Path | Notes |
|---|---|---|
| GET | `/visualizer/algorithms` | catalog: id, label, category, complexity, inputKind |
| POST | `/visualizer/progress` | { algorithmId } upsert progress |
| POST | `/visualizer/saved` | { algorithmId, title, input } persist saved visualization |
| GET | `/visualizer/saved` | own saved list |
| DELETE | `/visualizer/saved/:id` | own only |

### 3.4 Interview (`/interview`)
| Method | Path | Notes |
|---|---|---|
| POST | `/interview/sessions` | { category, difficulty, targetRole, durationMinutes } → creates session with first AI question |
| GET | `/interview/sessions` | own history, paginated |
| GET | `/interview/sessions/:id` | own session + transcript |
| POST | `/interview/sessions/:id/messages` | { text } → next adaptive question (bounded transcript, Zod) |
| POST | `/interview/sessions/:id/code` | { code, language } attaches code for evaluation |
| POST | `/interview/sessions/:id/complete` | triggers evaluation job; returns 202 + evaluationId |
| GET | `/interview/evaluations/:id` | own evaluation (scores schema-validated; provider provenance) |
Existing `/ai/interview` and `/ai/feedback` remain untouched for compatibility; new engine wraps them with session state and adaptive difficulty.

### 3.5 Mistakes & Revision (`/mistakes`, `/revision`)
| Method | Path | Notes |
|---|---|---|
| GET | `/mistakes/records` | ?page= own records w/ category chips + evidence |
| GET | `/mistakes/summary` | dashboard payload: totals, byCategory, byTopic, trend, recent |
| POST | `/mistakes/records/:id/dispute` | { note } marks disputed (user may dispute AI classification) |
| DELETE | `/mistakes/records/:id` | own only |
| GET | `/revision/tasks` | ?due=true own queue |
| POST | `/revision/tasks` | { problemId, reason } create |
| POST | `/revision/tasks/:id/review` | { passed } advances 1→3→7→15→30 or resets to stage 0 |
| DELETE | `/revision/tasks/:id` | own only |
| GET | `/revision/overview` | due counts + upcoming schedule |
Existing `POST /ai/mistakes` + `GET /user/mistakes` stay; new endpoints are authoritative.

### 3.6 Career (`/career`)
| Method | Path | Notes |
|---|---|---|
| GET | `/career/internships` | public listings: search q, filters category/mode/stipend/active, sort deadline/verified, pagination |
| POST | `/career/internships` | admin create (public) OR user-private entry (visibility 'user', owner only sees it) |
| GET | `/career/internships/:id` | detail |
| POST | `/career/internships/:id/bookmark` | auth toggle |
| GET | `/career/bookmarks` | own |
| GET | `/career/applications` | own, grouped by stage + analytics counts |
| POST | `/career/applications` | { company, role, applyUrl?, internshipId?, stage?, deadline? } |
| PATCH | `/career/applications/:id` | { stage?, notes?, deadline?, position? } appends history entry |
| DELETE | `/career/applications/:id` | own only |
| POST | `/career/reminders` | { applicationId, remindAt, message } |
| GET | `/career/reminders` | own upcoming |
| DELETE | `/career/reminders/:id` | own only |

## 4. Provider Services & Security Design

### 4.1 Platform registry (server-side only)
```js
platformRegistry = {
  github:     { apiEnabled: true,  provider: githubProvider },      // REST /users/{handle}
  codeforces: { apiEnabled: true,  provider: codeforcesProvider },  // user.info + user.rating
  leetcode | gfg | hackerrank | codechef: { apiEnabled: false }     // link + manual stats only
}
```
- URL construction is fixed by the service (base https constants); user supplies only the handle (regex-validated per platform).
- All outbound fetches: AbortController 8 s, response size cap (1 MB), JSON-only parse, no redirects beyond provider host, per-platform failure isolation, TTL cache (10 min) to respect upstream rate limits.
- SSRF posture: hosts are compile-time constants; no user-supplied URLs are ever fetched by the server (profileUrl is stored for display and client-side navigation only).
- Provenance: every persisted number carries `source: 'api' | 'manual'`; UI renders a "Manual (user-entered)" badge for manual values. No scraping anywhere.

### 4.2 SQL sandbox (`services/sqlSandbox.js`) — corrected per approved review
**Isolation model (authoritative):** every user query executes in a **separate
isolated worker process** (`child_process.spawn` of a dedicated runner script, or
`worker_threads` with a resource-capped worker). The Express request handler:
- spawns the runner with the seeded in-memory schema for that request only,
- enforces a **hard wall-clock timeout by terminating the worker** (default
  `SQL_TIMEOUT_MS`, 5 s) — timeouts are real kills, not cooperative checks,
- streams back at most `SQL_MAX_ROWS` (500) rows and truncates oversized
  serialized results with a `result_truncated` flag,
- caps query length (`SQL_MAX_QUERY_BYTES`, 20 KB) before spawning,
- rejects multi-statement input host-side before any worker exists.
Inside the worker: a fresh in-memory `better-sqlite3` database per request,
`PRAGMA query_only = ON` as defense-in-depth, extension loading disabled, no
filesystem paths attached, and no network capability is provided to the worker.
The SELECT/WITH token allow-list remains as an additional host-side filter — it
is never the only control. The sandbox never touches MongoDB or any persistent
database.

### 4.3 Mistake classification pipeline (`services/mistakeClassifier.js`)
1. Deterministic pass on every `/execute/submit` result (sync, cheap): map status + stderr/compile diagnostics to spec categories — Compilation Error→`syntax_error`; Runtime Error→`runtime_error`; TLE→`time_limit_exceeded` (+ `wrong_algorithm_selection` heuristic when status TLE and submitted complexity > problem target); Wrong Answer with testsPassed===totalTests-1 patterns→ candidate `off_by_one`/`loop_condition` (recorded as low-confidence deterministic candidates, never asserted).
2. AI enrichment runs through a **database-persisted job queue** (not an
   in-memory queue): each pending analysis is stored as a durable job record
   keyed idempotently (`{ submissionId }` unique) with status
   `pending|running|done|failed` and attempt counters. A startup + interval
   sweep re-claims stale `running` jobs after restarts and retries with
   backoff; duplicate dispatch is impossible by the unique key. Submission
   responses never await AI work — enqueue is a synchronous, cheap insert, so
   provider outages can never block or fail a DSA submission.
3. Dedupe: unique {userId, submissionId}; categories merged not duplicated.
4. Revision scheduling: first-time category occurrence creates RevisionTask(reason=`mistake:<code>`) with interval ladder [1,3,7,15,30].
5. Summary recomputation is incremental (atomic $inc per category/topic) plus nightly trend recompute in `jobs/`.

### 4.4 Adaptive interview engine (`services/interviewEngine.js`)
- State: { category, currentDifficulty, askedCount, transcript(last 12), askedTopics[] }.
- Adaptivity rules: candidate answer quality signal = AI-labeled {depth: shallow|adequate|strong} per turn; 2 consecutive strong → escalate difficulty; 2 shallow → de-escalate or re-ask fundamentals; never repeat askedTopics; always end technical threads with complexity/edge-case probes.
- Prompt contract: strict JSON out (schema-validated with Zod): { question, topic, depthSignal, rationale }. Provider chain Gemini→Groq identical to existing callAI fallback.
- Evaluation reuses `/ai/feedback` prompt design extended to the 7 spec dimensions; scores clamped 0..100; failure ⇒ evaluation record marked `unavailable` (never fabricated).
- Voice: existing Web Speech input + TTS retained; recording indicator + transcript privacy toggle stored per session (transcript persisted only if user enables `storeTranscript`).

## 5. Frontend Design & Navigation

Design tokens: verified palette (#0B1017 bg, #111923 card, #22D3EE primary, #8B5CF6 AI accent, #F8FAFC/#94A3B8 text, success #22C55E, error #EF4444), Inter/Plus Jakarta Sans, JetBrains Mono, Lucide icons, nq-* Tailwind aliases — unchanged.

Navigation (additive; existing routes preserved):
```
Home
Practice   → DSA Problems (/problems) · SQL Playground (/sql) · Algorithm Visualizer (/visualize)
AI Learning→ AI Mentor (chatbot, existing) · Mistake Intelligence (/mistakes) · Revision Center (/revision)
Interview  → Adaptive AI Interview (/interview) · Interview History (/interview/history)
             · Performance Reports (/interview/reports)
Career     → Internship Hub (/career/internships) · Application Tracker (/career/tracker)
Profile    → Universal Coding Profile (/profile) · Progress Analytics (/analytics) · Settings (/settings)
```
Navbar gains grouped dropdown menus (Practice/AI Learning/Interview/Career/Profile) on desktop and grouped accordion sections in the mobile drawer; current top-level links (Practice, Roadmaps, Visualizer, AI Interview, Contests) remain reachable (Roadmaps/Contests under Profile/Practice groups). New pages follow existing card/button/skeleton/toast/empty-state patterns.

New frontend routes: `/sql`, `/sql/:id`, `/mistakes`, `/revision`, `/profile`, `/interview/history`, `/interview/reports`, `/career/internships`, `/career/tracker`, `/settings` — all protected where user data is involved.

Kanban: `@dnd-kit/core` + `@dnd-kit/sortable` (free OSS) with stage columns per spec; optimistic PATCH + toast rollback.

## 6. Dependencies to Add (all free/OSS — approval requested per plan rules)

| Side | Package | Purpose |
|---|---|---|
| backend | `better-sqlite3` | SQL sandbox (in-memory) — native build; devDeps `sqlite3` not needed |
| backend (dev) | `supertest` | API integration tests |
| frontend | `@dnd-kit/core`, `@dnd-kit/sortable` | Kanban drag & drop |
| frontend (dev) | `vitest`, `@vitest/coverage-v8` (optional) | component + engine tests |

Testing runner: backend uses Node built-in `node:test`; frontend uses Vitest (replacing inert CRA-era `App.test.js` config with a real `test` script). Redis/BullMQ intentionally deferred (documented swap-in point at `services/asyncQueue`).

## 7. `.env.example` Additions
```
# Universal Coding Profile providers (optional, free)
GITHUB_API_TOKEN=            # optional PAT for higher GitHub rate limits
# SQL sandbox
SQL_MAX_ROWS=500
SQL_TIMEOUT_MS=5000
# Interview engine
INTERVIEW_MAX_TRANSCRIPT_TURNS=12
# Profile sync
PROFILE_CACHE_TTL_MS=600000
```
`.env` files remain git-ignored (verified).

## 8. Security Hardening Backlog (Phase 7)
1. ~~Ownership fix for `/api/message`~~ — ✅ completed before Phase 1 (commit 500cb5f): identity derives from JWT, ownership enforced on create/delete, cross-user regression tests added.
2. CSP with Monaco CDN allowlist; re-enable `helmet.contentSecurityPolicy`.
3. Account deletion endpoint cascading all user-owned collections.
4. Audit all new routes for: Zod validation, ownership scoping, pagination caps, hidden-data projection.
5. Timeout/abort coverage on provider fetches; per-provider failure isolation returns `lastSyncStatus`.
6. Regression suite wiring: `npm test` on both apps + smoke endpoints script executed each phase.
