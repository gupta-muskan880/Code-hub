# NexQode — Implementation Task Plan

> Phase 0 exploration confirmed: 5 models, 35 existing endpoints, 11 frontend routes.
> Every file path below is absolute. Backend root: `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend`.
> Frontend root: `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend`.

---

### Phase 1: Universal Coding Profile
**Complexity**: L — requires two new models, a platform sync service, external API integration (GitHub REST + Codeforces), and a new multi-section profile page.
**Dependencies**: Phase 0 (this plan) complete. No prior phases needed.
**Out of scope**: Automatic scheduled sync (node-cron), OAuth-based platform auth, LeetCode/GFG/HackerRank/CodeChef live stats (manual input only), friend/follower social features.

**Files to CREATE**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\ConnectedProfile.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\CodingStatsSnapshot.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\profile.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\services\platformSync.js` — calls GitHub REST API + Codeforces API; never passes user URLs to fetch
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\CodingProfile.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\PublicProfile.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\profile\PlatformCard.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\profile\StatsHeatmap.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\profile\PlatformComparison.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\profile\GitHubStats.jsx`

**Files to MODIFY**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\index.js` — add `app.use('/api/profile', require('./routes/profile'));`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\.env.example` — add `GITHUB_TOKEN`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\App.jsx` — add `/profile` and `/profile/:userId` routes
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\Navbar.jsx` — add "My Profile" to profile dropdown; add link to nav

**npm packages to install**:
- Backend: `axios@^1.9.0` (for server-side HTTP calls to GitHub/Codeforces)
- Frontend: none

**Acceptance criteria**:
1. `POST /api/profile/connect` with `{platform: "github", username: "torvalds"}` returns a `ConnectedProfile` document persisted in MongoDB.
2. `POST /api/profile/sync/github` fetches real repo count and contribution data from `api.github.com/users/torvalds` and stores a `CodingStatsSnapshot` with `source: "api"`.
3. `POST /api/profile/connect` with platform `"leetcode"` stores the profile; `POST /api/profile/manual-stats/leetcode` with `{totalSolved: 150, easySolved: 80}` stores a snapshot with `source: "manual"`.
4. `GET /api/profile/public/:userId` returns only profiles where `isPublic: true`; profiles with `isPublic: false` are excluded.
5. CodingProfile page renders all connected platforms with their latest snapshots; each manual-stat platform shows a "User-reported" label.
6. Attempting to sync LeetCode/GFG/HackerRank/CodeChef via `/api/profile/sync/:platform` returns HTTP 400 with message "Manual input only — no official API for this platform".
7. No user-supplied profile URL is ever passed to `axios.get()` or any server-side fetch call.

**External API requirements**:
- GitHub REST API (`api.github.com`) — 60 req/hr unauthenticated; 5000 req/hr with `GITHUB_TOKEN` in Authorization header. Add `GITHUB_TOKEN` to `.env`.
- Codeforces Public API (`api.codeforces.com`) — free, no key; ~1 req/sec rate limit.

---

### Phase 2: Internship Hub + Application Tracker
**Complexity**: L — requires two new models, external API integrations (Remotive + Adzuna), a drag-and-drop Kanban board, and listing/tracker pages.
**Dependencies**: Phase 1 complete (axios now installed in backend).
**Out of scope**: Socket.io real-time collaboration, interview scheduling calendar integration, email notifications, resume parsing.

**Files to CREATE**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\InternshipListing.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\InternshipApplication.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\internships.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\services\listingFetcher.js` — calls Remotive + Adzuna APIs server-side
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\InternshipHub.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\ApplicationTracker.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\internships\ListingCard.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\internships\KanbanBoard.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\internships\KanbanColumn.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\internships\ApplicationCard.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\internships\ApplicationModal.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\internships\DeadlineAlert.jsx`

**Files to MODIFY**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\index.js` — register `/api/internships` and `/api/applications` routers
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\.env.example` — add `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\App.jsx` — add `/internships` and `/tracker` routes
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\Navbar.jsx` — add "Internships" nav link; add "Job Tracker" to profile dropdown

**npm packages to install**:
- Backend: none (uses existing axios)
- Frontend: `@hello-pangea/dnd@^16.6.0` (Kanban drag-and-drop, MIT license)

**Acceptance criteria**:
1. `POST /api/internships/refresh` (admin JWT) fetches listings from Remotive API and caches at least 20 results in `InternshipListing` collection.
2. `GET /api/internships?category=software` returns cached software internships with correct category filter applied.
3. Expired listings (where `expiresAt` is in the past) show an "Expired" badge in InternshipHub.jsx.
4. `POST /api/applications` creates an application with stage `'wishlist'`; `PATCH /api/applications/:id/stage` with `{stage: "applied"}` updates it.
5. ApplicationTracker Kanban board renders 8 columns; dragging a card between columns calls `PATCH /api/applications/:id/stage` and updates the UI.
6. Attempting to access another user's application returns HTTP 403.
7. No user-supplied URL is passed to server-side fetch or axios calls.

**External API requirements**:
- Remotive API (`remotive.com/api/remote-jobs`) — free, no auth, no key needed.
- Adzuna API (`api.adzuna.com`) — free tier 250 req/day; requires `ADZUNA_APP_ID` + `ADZUNA_APP_KEY`. **Budget approval required if daily limit is exceeded in production.**

---

### Phase 3: Interactive Code Visualizer
**Complexity**: XL — 18 deterministic trace engines, all purely frontend JS; complex SVG/Canvas rendering; play/pause/step controls for each algorithm type.
**Dependencies**: Phase 1 and Phase 2 complete (backend profile routes in place for save/load endpoints).
**Out of scope**: User-code execution (no server-side eval of user-submitted algorithms), automated testing of trace engines against known outputs (manual QA only in this phase), mobile touch drag interactions.

**Files to CREATE**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\VisualizerProgress.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\SavedVisualization.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\visualizer.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\Visualizer.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\VisualizerDetail.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\visualizer\VisualizerControls.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\visualizer\ArrayVisualizer.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\visualizer\GraphVisualizer.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\visualizer\TreeVisualizer.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\visualizer\StackQueueVisualizer.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\visualizer\DPTableVisualizer.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\visualizer\RecursionTree.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\visualizer\VariableTracker.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\bubbleSort.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\selectionSort.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\insertionSort.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\mergeSort.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\quickSort.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\linearSearch.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\binarySearch.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\stackQueue.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\linkedList.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\bst.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\heap.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\bfs.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\dfs.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\dijkstra.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\topoSort.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\recursion.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\dp.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\knapsack.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\engines\lcs.js`

**Files to MODIFY**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\index.js` — register `/api/visualizer` router
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\App.jsx` — add `/visualizer` and `/visualizer/:algo` routes
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\Navbar.jsx` — add "Visualizer" nav link

**npm packages to install**:
- Backend: none
- Frontend: none (SVG/Canvas via React; no additional visualization library needed)

**Acceptance criteria**:
1. `GET /visualizer` renders a page listing all 18 algorithms as cards; clicking one navigates to `/visualizer/bubble-sort`.
2. BubbleSort trace engine: calling `generateSteps([5,3,1,4,2])` returns a deterministic array of step objects; the array is sorted in the final step. No server request is made.
3. Play/Pause/Next/Prev/Reset controls work: Next advances one step, Prev goes back, Reset returns to step 0, Play auto-advances at the configured speed, Pause stops auto-advance.
4. VisualizerControls speed slider changes animation interval (0.5x, 1x, 2x).
5. `POST /api/visualizer/saved` stores a saved visualization; `GET /api/visualizer/saved` returns it; the saved custom input is restored when the user reopens it.
6. All 18 engines produce a non-empty steps array for valid input without throwing exceptions.
7. No user code is executed on the server at any point in the visualizer flow.

**External API requirements**: None.

---

### Phase 4: SQL Playground
**Complexity**: XL — 50 original problems with verified solutions, isolated SQLite execution engine, hidden test-case judge, schema explorer, and 3 new MongoDB models.
**Dependencies**: Phase 1 complete (no other dependency).
**Out of scope**: MySQL/PostgreSQL support (SQLite only in Phase 4), collaborative SQL editing, query optimizer hints, real-time query plan visualization.

**Files to CREATE**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\SQLProblem.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\SQLTestCase.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\SQLSubmission.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\sql.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\services\sqlSandbox.js` — better-sqlite3 execution; read-only mode; 5s timeout; 1000-row limit; blocks `.load`, `ATTACH`, `PRAGMA writable_schema`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\data\sqlProblems.js` — seed data: 50 original problems with schema DDL, sample data, test cases
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\SQLPlayground.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\SQLProblemDetail.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\sql\SQLEditor.jsx` — Monaco with SQL language mode
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\sql\SchemaExplorer.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\sql\ResultTable.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\sql\TestCasePanel.jsx`

**Files to MODIFY**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\index.js` — register `/api/sql` router
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\App.jsx` — add `/sql` and `/sql/:id` routes
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\Navbar.jsx` — add "SQL" nav link

**npm packages to install**:
- Backend: `better-sqlite3@^11.x` (synchronous SQLite in Node.js process; MIT license)
- Frontend: none (Monaco already supports SQL language mode)

**Acceptance criteria**:
1. `GET /api/sql/problems` returns at least 50 problems with `difficulty`, `title`, `topics` fields.
2. `POST /api/sql/run` with a valid SELECT query returns result rows within 5 seconds; a query that produces >1000 rows returns exactly 1000 rows and an `isTruncated: true` flag.
3. `POST /api/sql/run` with `DROP TABLE` or `.load extension` returns HTTP 400 with error "Operation not permitted".
4. `POST /api/sql/submit` with the correct solution for problem ID 1 returns `verdict: "Accepted"`.
5. `POST /api/sql/submit` with an incorrect solution returns `verdict: "Wrong Answer"` and shows which test cases failed (without revealing hidden test case expected output).
6. `GET /api/sql/submissions/me` returns the user's SQL submission history.
7. The SQLite in-process sandbox never reads from or writes to the MongoDB production database.
8. Monaco SQL editor shows syntax highlighting; Run and Submit buttons are distinct and functional.

**External API requirements**: None (better-sqlite3 is a local npm package; no external service).

---

### Phase 5: AI Mistake Memory
**Complexity**: M — one new model, async hook into existing submit route, one new page, Groq integration with structured prompt.
**Dependencies**: Phase 1 complete. The existing `POST /api/submit` in `backend/routes/execute.js` must be working (it is).
**Out of scope**: Mistake detection for SQL submissions (Phase 4+ integration), cross-user anonymized mistake statistics, gamification around mistake resolution.

**Files to CREATE**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\MistakeRecord.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\mistakes.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\services\mistakeAnalyzer.js` — async Groq call; returns {mistakeCategory, evidence, confidence}
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\MistakeDashboard.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\mistakes\MistakeCard.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\mistakes\MistakeCategoryChart.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\mistakes\MistakeReviewCard.jsx`

**Files to MODIFY**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\execute.js` — after `res.json(...)` in `/api/submit`, add `setImmediate(() => mistakeAnalyzer.analyze({...}))` for non-Accepted verdicts
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\index.js` — register `/api/mistakes` router
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\App.jsx` — add `/mistakes` route
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\Navbar.jsx` — add "Mistake Memory" to profile dropdown with due-review count badge

**npm packages to install**:
- Backend: none (Groq already installed)
- Frontend: none (recharts already installed)

**Acceptance criteria**:
1. Submitting code that gets "Wrong Answer" on a problem triggers async analysis; within ~5 seconds a `MistakeRecord` appears in MongoDB with `aiGenerated: true` and a valid `mistakeCategory` enum value.
2. The submission response is returned to the user immediately — the async analysis does not block or delay the HTTP response.
3. `GET /api/mistakes` returns the user's mistake records with problem title populated.
4. `PATCH /api/mistakes/:id/status` with `{status: "disputed"}` updates the record; `DELETE /api/mistakes/:id` removes it.
5. MistakeDashboard renders a bar chart of mistakes by category using recharts.
6. Every mistake in the UI shows the label "AI-identified — may be inaccurate".
7. `GET /api/mistakes/due` returns only records where `nextReviewDate <= now`; records start with 1-day interval and increment on review.

**External API requirements**: Groq API — reuses existing `GROQ_API_KEY`; no additional cost beyond existing usage.

---

### Phase 6: Adaptive AI Interview Upgrade
**Complexity**: L — three new models, session-based interview flow replacing stateless single-turn, adaptive difficulty logic, structured evaluation with zod, voice input.
**Dependencies**: Phase 1 complete. Existing `/ai/interview` endpoint in `backend/routes/ai.js` is preserved unchanged — this phase adds new endpoints alongside it.
**Out of scope**: Real recruiter integration, resume PDF parsing, proctoring/screen recording, live coding pair session.

**Files to CREATE**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\InterviewSession.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\InterviewMessage.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\models\InterviewEvaluation.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\interview.js` — new session-based routes; does NOT replace `routes/ai.js`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\InterviewSetup.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\InterviewSession.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\InterviewHistory.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\InterviewReport.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\interview\CategorySelector.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\interview\DifficultyBadge.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\interview\InterviewTimer.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\interview\MessageBubble.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\interview\EvaluationRadar.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\interview\VoiceInput.jsx`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\interview\AdaptiveDifficultyIndicator.jsx`

**Files to MODIFY**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\index.js` — register `/api/interview` router (new); existing `/ai/interview` in `routes/ai.js` stays
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\App.jsx` — add `/interview/setup`, `/interview/session/:id`, `/interview/history`, `/interview/report/:id` routes
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\components\Navbar.jsx` — update "AI Interview" link to point to `/interview/setup`

**npm packages to install**:
- Backend: none (Groq + zod already installed)
- Frontend: none (Monaco + recharts already installed; Web Speech API is browser built-in)

**Acceptance criteria**:
1. `POST /api/interview/session` with `{category: "dsa", difficulty: "medium"}` creates an `InterviewSession` document and returns a first question string.
2. `POST /api/interview/session/:id/message` with a user answer saves an `InterviewMessage` (role: 'user') and returns an assistant `InterviewMessage` from Groq.
3. After 2 consecutive user answers that the AI evaluates as correct, the session's difficulty is bumped from 'medium' to 'hard' and the next question reflects the new difficulty.
4. `POST /api/interview/session/:id/end` generates an `InterviewEvaluation` with all 6 score fields (0-100), `verdict` ('hire'|'no_hire'), and `aiLabel: 'AI-generated practice assessment — not a hiring prediction'`.
5. `GET /api/interview/sessions` returns all past sessions for the authenticated user with their evaluation scores.
6. InterviewReport page renders a Recharts RadarChart with the 5 score dimensions from InterviewEvaluation.
7. VoiceInput component records via Web Speech API; transcript appears in the message input field; a visible "Recording..." indicator shows while active.
8. Existing `/interview` page and `/ai/interview` backend endpoint continue to work without modification.

**External API requirements**: Groq API — reuses `GROQ_API_KEY`; structured JSON output mode used for evaluation (temperature: 0.3).

---

### Phase 7: Security Hardening, Testing, and Performance
**Complexity**: M — no new features; audit existing + new routes for security gaps, add integration tests, tighten rate limits, fix Analytics page mock data.
**Dependencies**: Phases 1–6 complete.
**Out of scope**: Socket.io real-time battles (future phase), load testing at scale, penetration testing engagement, CI/CD pipeline setup.

**Files to CREATE**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\tests\phase1.test.js` — profile routes
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\tests\phase2.test.js` — internship routes
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\tests\phase4.test.js` — SQL sandbox
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\tests\phase5.test.js` — mistake analyzer
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\tests\phase6.test.js` — interview session

**Files to MODIFY**:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\frontend\src\pages\Analytics.jsx` — replace all hardcoded mock data with real API calls to `GET /api/analytics`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\sql.js` — audit input validation; add row count limit assertion test
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend\routes\profile.js` — add username regex validation; confirm no user-URL-to-fetch path
- All new routes — verify zod schema covers every input field; add missing validations

**npm packages to install**:
- Backend: none (node --test already in backend/package.json scripts)
- Frontend: none

**Acceptance criteria**:
1. `node --test tests/phase1.test.js` passes all assertions.
2. `node --test tests/phase4.test.js` confirms SQL sandbox blocks `.load`, `DROP TABLE`, `ATTACH`, and query timeout at 5s.
3. Analytics page renders real data from `GET /api/analytics` (not mock data); charts match the user's actual submission history.
4. `node --test tests/security.test.js` (existing) still passes without regressions.
5. All new routes return HTTP 401 when called without a JWT token (where auth is required).
6. All new routes return HTTP 400 with zod field details when given invalid input.

**External API requirements**: None.
