# NexQode — Requirements Specification
> Phase 0 output. Every statement below was verified against the repository at commit `9062c4f`
> (working tree clean, baseline tests green on 2026-12-15). Nothing here is assumed.

---

## 1. Verified Technology Stack

| Layer | Verified technology |
|---|---|
| Frontend runtime | React 19.2.5, Vite 8.0.8 (`@vitejs/plugin-react` 6) |
| Styling | Tailwind CSS 3.4.19 with `nq-*` token aliases + CSS custom properties (dark/light) |
| Editor | `@monaco-editor/react` 4.7.0 |
| Charts | Recharts 3.8.1 |
| Routing | react-router-dom 7.14.1 |
| UI extras | lucide-react 1.46, react-hot-toast, react-markdown, react-resizable-panels, axios |
| Auth client | JWT via AuthContext (`@clerk/clerk-react` is installed but NOT wired — no Clerk usage in src) |
| Backend runtime | Node.js (CommonJS), Express 5.2.1 |
| Database | MongoDB via Mongoose 9.4.1 with `local_db.json` resilient fallback store |
| Auth server | jsonwebtoken 9 + bcryptjs 3, Zod 4.6.7 request validation |
| AI providers | `@google/generative-ai` 0.24.1 (Gemini 1.5 Flash, primary) + `groq-sdk` 1.1.2 (llama-3.3-70b, fallback) |
| Code execution | Piston public API (primary) → Judge0 via RapidAPI (optional fallback) — external sandboxes only |
| Security middleware | helmet 8.3 (CSP disabled), CORS allow-list from `ALLOWED_ORIGINS`, express-mongo-sanitize, express-rate-limit (4 tiers) |

## 2. Verified Existing Database Models (backend/models)

| Model | Key fields (verified) |
|---|---|
| `User` | username, email (unique), bcrypt password, role `user/admin` |
| `Problem` | title, difficulty enum, description, tags[], source, complexities, hint + hints[], approach, editorial, solution/solutions{js,py,cpp,java}, starterCode{...}, examples[], constraints[], testCases[{input,expectedOutput,isHidden}] |
| `Submission` | userId, problemId, problemTitle, code, language, status enum (7 values), runtime, memory, testsPassed/totalTests — indexed on userId/problemId |
| `UserData` | userId (unique), bookmarks[], notes[], solvedProblems[], easy/medium/hard counts, badges[], streak, lastSolvedDate |
| `Message` | userId, username, problemId, text, likes |
| `MistakePattern` | userId, pattern label, count, problems[{title,status}], lastSeen, aiInsight |

## 3. Verified Existing API Surface

**Auth (`/`)**: `POST /signup`, `POST /login`, `POST /logout`, `GET /me` (auth), `GET /admin/users` (auth+admin).
**Problems (`/problems`, `/api/problems`)**: `GET /` (paginated; difficulty/tag/source/search filters), `GET /summary`, `GET /search`, `GET /:id` (solutions + hidden test cases stripped), `POST /` (admin).
**Execution**: `POST /api/execute` (run, optional auth, executeLimiter), `POST /execute/submit` (auth; judges against non-hidden test cases, saves Submission, awards streak/badges).
**AI (`/ai`)**: `POST /chat` (6 modes), `POST /interview` (multi-turn), `POST /feedback` (real AI-evaluated interview scores, 422 unavailable path), `POST /dryrun` (line-by-line trace), `POST /analyze` (complexity JSON), `POST /mistakes` (auth; pattern analysis).
**User (`/user`)**: bookmark toggle, bookmarks list, note CRUD, solve+streak, badges, stats, `GET /mistakes` (auth).
**API (`/api`)**: submissions CRUD/me/per-problem, `GET /analytics` (computed accuracyRate + leaderboardRank), `GET /leaderboard`, discussion messages (create/list/delete).
**Standalone**: `GET /daily-challenge`, `GET /health`, `GET /`.

## 4. Verified Existing Frontend Routes & Navigation

Routes: `/`, `/problems`, `/problems/:id`, `/roadmaps`, `/visualize`, `/contests` (static placeholder), `/interview`, `/leaderboard`, info pages (`/about|/contact|/privacy|/terms`), auth pages, protected `/dashboard`, `/analytics`, `/badges`, `/bookmarks`.
Navbar primary nav: Practice, DSA Roadmaps, Visualizer, AI Interview, Contests(Soon). User menu: Dashboard/Analytics/Leaderboard/Bookmarks/Badges.
Components present: AIChatbot (4-mode selector), Discussion (wired), Visualizers (Array+Graph renderers), ProtectedRoute, Navbar/Footer, TopicExplorer, BentoFeatures, HeroCodePreview, PopularProblemsSection.
Hooks present: `useVisualizer` (deterministic frame generators for Linear/Binary Search, Bubble/Selection/Merge/Quick Sort, Two Pointers, Sliding Window, BFS, DFS + playback controls).

## 5. Feature Classification (new spec vs. current state)

### Feature 1 — Universal Coding Profile: **MISSING**
No ConnectedProfile/CodingStatsSnapshot models, no provider services, no profile pages. Only per-platform external reference links exist in PopularProblemsSection.

### Feature 2 — SQL Playground: **MISSING**
No SQL models/routes/UI. (Earlier plan-phase existed on paper only.) No SQLite dependency installed.

### Feature 3 — Interactive Code Visualizer: **PARTIAL**
Existing: `/visualize` page, deterministic trace engine, 10 algorithms, play/pause/step/speed/reset, custom array/target/window inputs, complexity labels.
Missing per new spec: Insertion Sort; Stack/Queue; Linked List; BST; Heap; Dijkstra; Topological Sort; Recursion (call-stack frames); DP table visualization incl. 0/1 Knapsack and LCS; current code-line highlighting; variable tracking panel; comparison/operation counters; `VisualizerProgress`/`SavedVisualization` persistence.

### Feature 4 — Adaptive AI Interview: **PARTIAL**
Existing: multi-turn AI interviewer (Groq primary/Gemini fallback), voice I/O via Web Speech API, Monaco editor + submit-gating, real AI feedback endpoint with validated structured scores + practice-assessment disclaimer, per-problem flow.
Missing per new spec: topic/category selection (10 categories), difficulty/role/duration selection, interview timer, interview history persistence (InterviewSession/Message/Evaluation), adaptive follow-up/difficulty escalation logic, performance report page, category-scoped evaluation dimensions.

### Feature 5 — AI Mistake Memory: **PARTIAL**
Existing: MistakePattern model, `POST /ai/mistakes` (history analysis, unlock gate ≥3 non-accepted), `GET /user/mistakes`, Dashboard patterns card with analyze action; AI-dry-run and review modes in editor + chatbot.
Missing per new spec: deterministic mistake classification pipeline on every submission (15 spec categories with evidence + confidence), MistakeRecord/MistakeSummary/RevisionTask models, dedup keys, async AI enrichment decoupled from submission flow, mistake notebook UI with dispute/delete, frequency charts, topic weaknesses, revision scheduler with 1/3/7/15/30-day intervals, improvement history, spaced-repetition Revision Center page.

### Feature 6 — Internship & Application Tracker: **MISSING**
No career models/routes/UI anywhere.

## 6. External API Availability Findings (Phase 0 research)

| Integration | Status | Decision |
|---|---|---|
| GitHub REST API | Public, documented; unauthenticated 60 req/h per IP, authenticated 5,000 req/h | Use unauthenticated first; optional `GITHUB_API_TOKEN` env for higher limits (free) |
| Codeforces API | Official public HTTP API (`user.info`, `user.rating`, `contest.standings`), no key required | Integrate live stats + rating history |
| LeetCode | No official public REST API; GraphQL endpoint is undocumented/unauthorized for third-party aggregation | Profile URL link + clearly-labeled manual stats entry only — no scraping |
| GeeksforGeeks | No public API | Profile link + manual stats only |
| HackerRank | No public stats API | Profile link + manual stats only |
| CodeChef | No public API | Profile link + manual stats only |
| Internship listings | No authorized free aggregate API; official portals (company career pages, government/research programs) publish listings individually | Admin-curated `Internship` documents with source URL + lastVerified; users may add private manual entries; no scraping |
| Gemini / Groq | Already integrated server-side | Reuse; keys stay in backend `.env` |
| Piston / Judge0 | Already integrated | Reuse for SQL-free code execution paths |
| better-sqlite3 | Free OSS, in-process SQLite | SQL sandbox (in-memory DB per request) — requires native build step |
| Web Speech API | Browser-native (already used) | Reuse for voice interview |
| Google Calendar | OAuth scope required | Deferred — optional Phase 7 item, explicit user authorization only |
| Redis + BullMQ | Free OSS but adds infrastructure | Deferred — use an in-process async queue (post-response `setImmediate` + TTL cache) in Phase 5; swap-in path documented |

No paid services are proposed. Any future paid integration will be requested for approval first.

## 7. Non-Functional & Security Requirements (with current-state audit)

| Requirement | Current state | Required action |
|---|---|---|
| Secure auth, role-based access | JWT + protect/adminOnly verified | Keep; extend protect to all new write routes |
| userId never trusted from client | Analytics/execute use `req.user.id`; `/api/message` create/delete now derive identity from JWT with ownership enforced (commit 500cb5f) | Enforce on every new route; regression tests cover cross-user deletion |
| Hidden test cases never exposed | Stripped via projection on problems routes | Replicate projection pattern for SQLProblem hidden cases |
| NoSQL injection prevention | express-mongo-sanitize wired | Keep |
| XSS protection | React escaping + chatbot HTML formatter escapes `& < >` | Keep; never `dangerouslySetInnerHTML` on raw user content |
| Security headers | helmet present but CSP disabled for Monaco CDN | Phase 7: CSP with explicit Monaco CDN allowlist |
| CORS | Env-driven allow-list | Keep; document prod origins |
| Rate limiting | 4 verified tiers | Add `providerLimiter` (external sync) and `sqlLimiter`; keep ai/execute limits |
| Request timeouts & resource caps | Execution timeouts via AbortController; body cap 50 KB | Add SQL sandbox timeout/row caps; provider fetch timeouts |
| SSRF protection | N/A today | New provider service: allow-listed https hosts only, no redirects to private IPs, fixed URL construction |
| Secrets on backend only | Verified — frontend reads only `VITE_API_URL` | Keep; extend `.env.example` with every new variable |
| User data deletion/privacy | Missing | Phase 7: account deletion endpoint cascading user-owned documents |
| Never execute untrusted code on app server | Verified (external sandboxes only) | SQL sandbox must remain read-only, in-memory, per-request |
| No fake stats | Verified computed analytics | All new dashboards render only persisted/queried data; AI outputs labeled as practice assessments |

## 8. Testing Baseline (recorded this phase)

| Baseline check | Result |
|---|---|
| `GET /health` | ok (db=false — resilient fallback on this machine) |
| `GET /problems?limit=1` | total = 871 |
| `GET /api/analytics` without JWT | 401 |
| `GET /api/analytics` with JWT | computed solved/rate/rank fields present |
| `POST /ai/dryrun` empty body | 400 |
| Frontend production build | Success (1.09 MB bundle; pre-existing Monaco chunk-size warning only) |

Known environment limitation carried over: current `.env` Groq key returns 401 and Gemini key is blank — AI content generation endpoints return their designed 422/unavailable states until valid keys are supplied. This does not block Phase 0.
