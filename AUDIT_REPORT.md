# NexQode 2.0 — Phase 0 Repository Audit Report

> **Date:** 2026-12-19  
> **Repository:** `https://github.com/gupta-muskan880/Code-hub.git`  
> **Audited Branch:** `feature/universal-coding-profile` (`56be3fe`)  
> **Working Tree:** Clean prior to this report  
> **Scope:** Full read-only audit of frontend, backend, database models, authentication, security, AI integrations, code execution, problem dataset (`seedData.json`), git branches, existing tests, and documentation. No secret `.env` values were read or recorded.

---

## 1. Git Branches & History Status

| Branch | Commit | Relationship | Notes |
|---|---|---|---|
| `feature/universal-coding-profile` *(checked out)* | `56be3fe` | 5 commits ahead of `origin/main` | Contains Phase 1 Universal Coding Profile + commit `500cb5f` (discussion message JWT ownership fix). Synced with `origin/feature/universal-coding-profile`. |
| `main` | `2f60db7` | Matches `origin/main` | Phase 0 ecosystem upgrade docs only (`requirements.md`, `design.md`, `tasks.md`). |
| `origin/security-fixes` | `bfd08a7` | **Diverged history** (not merged) | Contains earlier security hardening commits (`548f52b`: strip client-controlled status, `JWT_SECRET` guard, real AI interview eval; `ddeffc7`: `backend/tests/security.test.js`; `bfd08a7`: `audit.md`, wandbox test artifacts). Must NOT be auto-merged; relevant security regression tests can be selectively re-implemented/ported cleanly. |

---

## 2. Baseline Tests, Build & Environment

| Check | Command | Result | Pre-existing Warnings / Notes |
|---|---|---|---|
| Backend unit & API tests | `npm --prefix backend test` | **PASS (15/15)** in 3.5s | Covers `messageAuth.test.js` (3), `codingProfile.test.js` (7), `units.test.js` (5). **Side effect:** tests mutate `backend/local_db.json` directly (currently polluted with 25 `@nq.dev` users, 18 `codingProfiles`, 12 `codingSnapshots`). Zero test coverage for auth, Zod validation, problem leaks, execution/judging, submission integrity, AI routes, or prod fallback guards. |
| Frontend unit tests | `npm --prefix frontend test` | **PASS (10/10)** in 0.85s | `vitest.config.js` runs only `src/utils/profileFormat.test.js`. Legacy `src/App.test.js` (CRA `/learn react/i`) is broken/excluded. No component or E2E tests. |
| Frontend production build | `npm --prefix frontend run build` | **PASS** in 2.25s | Output: `dist/assets/index-BsNJebvG.js` (`1,109.64 kB`, gzip `317.13 kB`). Pre-existing warnings: Vite >500 kB chunk-size warning and 8-month-old `caniuse-lite` notice. |
| Live combined server | `http://localhost:5000` | **UP** (`db: false`) | MongoDB Atlas URI failed DNS (`querySrv ENOTFOUND _mongodb._tcp.cluster0.7cja4sg.mongodb.net`); running in `local_db.json` fallback mode with 871 problems. |
| Backend `.env` key names | *(names only)* | Partial | Present: `MONGO_URI`, `PORT`, `JWT_SECRET`, `GROQ_API_KEY`, `GEMINI_API_KEY`. Missing vs `.env.example`: `NODE_ENV`, `JWT_EXPIRES_IN`, `ALLOWED_ORIGINS`, `PISTON_URL`, `JUDGE0_API_KEY`, `JUDGE0_URL`, `GITHUB_API_TOKEN`, `PROFILE_CACHE_TTL_MS`. |

---

## 3. Verified Tech Stack & Dataset Reality

- **Frontend:** React `19.2.5`, Vite `8.0.8`, Tailwind CSS `3.4.19`, Monaco Editor (`@monaco-editor/react` `4.7.0`), Recharts `3.8.1`, React Router `7.14.1`, `lucide-react`, `react-hot-toast`, `react-markdown`, `axios`, `vitest`. Unused/dead dependencies: `@clerk/clerk-react` (`src/pages/LoginPage.jsx` unused), `react-resizable-panels` (installed, unused), leftover `frontend/codehub-ui/` starter folder, CRA-era files (`App.test.js`, `setupTests.js`, `reportWebVitals.js`, `logo.svg`).
- **Backend:** Node.js (CommonJS), Express `5.2.1`, Mongoose `9.4.1` + `local_db.json` fallback, JWT + `bcryptjs`, `zod` `4.6.7`, `@google/generative-ai`, `groq-sdk`, `helmet`, `cors`, `express-mongo-sanitize`, `express-rate-limit`.
- **Database Models (8):** `User`, `Problem`, `UserData`, `Submission`, `Message`, `MistakePattern`, `ConnectedProfile`, `CodingStatsSnapshot`.
- **Problem Dataset (`backend/seedData.json`):**
  - **Total:** `871` unique problems (`Easy: 120`, `Medium: 513`, `Hard: 238`).
  - **Sources:** LeetCode `695`, GFG `70`, CSES `59`, AtCoder `25`, Interview Pattern `15`, Codeforces `7`.
  - **Present on 871/871:** `title`, `difficulty`, `description`, `tags`, `source`, `timeComplexity`, `spaceComplexity`, `hint`, `approach`, `solution`, `solutions{javascript,python,cpp,java}`, `starterCode{javascript,python,cpp,java}`.
  - **Missing on 871/871 (`0 / 871`):** `testCases` (0 public, 0 hidden), `hiddenTestCases`, `examples`, `constraints`, `hints`, `editorial`, `sourceUrl`, `sourceProblemId`, `contentProvenance`.
  - **Execution compatibility:** `0 / 871` starter codes include stdin/stdout driver harnesses; `871 / 871` Java starters declare `class Solution` (no `main`); `371 / 871` share identical generic `function solve() {}` JS stub.
  - `backend/migrateProblems.js` only patches 3 problems (`Two Sum`, `Contains Duplicate`, `Valid Anagram`) and is Mongo-only.

---

## 4. Feature Classification Matrix

Classifications: **Implemented** · **Partially implemented** · **Missing** · **Broken** · **Requires security improvements**

### A. Existing Platform Features

| Feature | Classification | Evidence & Notes |
|---|---|---|
| Landing Page (`/`) | **Implemented** | Live `/api/problems/summary`, `/user/stats`, `TopicExplorer`, `PopularProblemsSection`, `BentoFeatures`, labeled demo `HeroCodePreview`. |
| Problem Library (`/problems`) | **Partially implemented** | Search, difficulty, topic tags, source filter, client-side pagination over `limit=1000`. Missing server-side filtering/pagination, status filter, sort, patterns, company sheets, collections, bookmarks toggle, POTD, random mode. |
| Problem Detail & IDE (`/problems/:id`) | **Broken** / **Partially implemented** | Monaco editor, Run/Submit, Hints/Editorial/Notes/Submissions/Discussion work partially. **Dry Run tab is nested inside `bottomTab === 'output'` (`ProblemDetail.jsx:999-1088`) and renders blank.** Fixed `w-[420px]` panel, hardcoded dark theme, no bookmark button, no state reset on `:id` change, bypasses `src/api.js`. |
| Algorithm Visualizer (`/visualize`) | **Implemented** *(10 algorithms)* | Deterministic frames for Linear/Binary Search, Bubble/Selection/Merge/Quick Sort, Two Pointers, Sliding Window, BFS, DFS with playback controls. Graph input fixed 6-node sample; `inputError` state unused. |
| Universal Coding Profile (`/profile`, `/profile/public/:handle`) | **Implemented** | Live GitHub & Codeforces sync, manual provenance-tagged entries for LeetCode/GFG/HackerRank/CodeChef, UTC heatmap, consent-gated public view. Minor bugs: `CodingProfile.jsx:541-545` redundant `.filter()`, line `650` parses pathname instead of `useParams()`. |
| Dashboard (`/dashboard`) | **Broken** *(status bug)* | Stats, POTD countdown, badges, AI Mistake Memory, recent submissions. **Bug:** `Dashboard.jsx:427-428` defaults missing/unknown `sub.status` to green `'Accepted'`. Status mismatch (`Time Limit` vs `Time Limit Exceeded`). Mistake links go to `/problems` instead of `/problems/:id`. |
| Analytics (`/analytics`) | **Implemented** *(parity gap)* | Recharts velocity/difficulty/language charts + leaderboard. Mongo `dailyActivity` sorts `'%b %d'` alphabetically and counts all submissions as `solved` (`routes/api.js:128-133`), unlike fallback mode. |
| Leaderboard (`/leaderboard`) | **Broken** / **Requires security improvements** | Mongo query sorts by invalid `'solvedProblems.length'` (`routes/api.js:248`). Pads with **5 hardcoded fake users** when `<5` entries (`routes/api.js:267-287`). |
| Bookmarks (`/bookmarks`) | **Partially implemented** / **Requires security improvements** | List/remove page exists, **no UI to add bookmarks** anywhere. **`GET /user/bookmarks` (`routes/user.js:95-110`) leaks `solution`, `solutions`, and hidden `testCases`.** |
| Badges (`/badges`) | **Partially implemented** | Displays earned/locked badges from `/user/badges`. `POST /execute/submit` never calls `checkAndAwardBadges`; badges currently only awarded via spoofable `POST /user/solve/:problemId` and `POST /user/bookmark/:id`. |
| Discussion (`Discussion.jsx`, `/api/message`) | **Implemented** *(minor UI bug)* | JWT-derived identity & ownership check enforced (`routes/api.js:299-376`, commit `500cb5f`). UI bug: `Discussion.jsx:40-46` does not reset `loading`/`messages` when `problemId` changes. |
| AI Mock Interview (`/interview`) | **Partially implemented** / **Broken** / **Requires security improvements** | Unprotected route; hardcoded **Two Sum** canonical solution for every problem (`Interview.jsx:244-256`); naive substring check unlocks editor (`line 295`); empty `catch {}` blocks; `POST /ai/interview` & `/ai/feedback` unauthenticated and vulnerable to `role: 'system'` history injection. |
| DSA Roadmaps (`/roadmaps`) | **Partially implemented** | Hardcoded 3-phase list mapped to live tag counts; no user progress tracking. |
| Contests (`/contests`) | **Missing** | Static "Coming Soon" placeholder. |
| Info Pages (`/about`, `/contact`, `/privacy`, `/terms`) | **Implemented** | Static informational pages. |

### B. NexQode 2.0 Critical Requirements (Sections 4 & 5)

| Area / Requirement | Classification | Exact Findings |
|---|---|---|
| **Code Judging — Public & hidden test execution** | **Broken** | `routes/execute.js:30` runs max 5 public tests and **never executes hidden test cases**. |
| **Code Judging — Reject problems without test cases** | **Broken** | `routes/execute.js:38-43` accepts any exit-code-0 code when `testCases` is empty. Since `0/871` seed problems have `testCases`, **all 871 problems auto-pass**. |
| **Code Judging — Starter code / harness validation** | **Missing** / **Broken** | `0/871` starters have stdin/stdout harnesses; Java uses `class Solution` without `main`. |
| **Code Judging — Multiple valid outputs / custom checkers** | **Missing** | Only strict `.trim() === .trim()` string comparison (`routes/execute.js:32-34`). |
| **Code Judging — Error classification (WA/RE/CE/TLE/MLE/infra)** | **Broken** | `routes/execute.js:45-51` collapses RE, MLE, and infra failures into `'Wrong Answer'`. Piston lacks MLE classification (`executionService.js:42-75`). Judge0 fails open to `'Accepted'` on unknown status (`executionService.js:112-113`), lacks timeout, and hardcodes `X-RapidAPI-Host`. |
| **Code Judging — Never expose hidden tests / reference solutions** | **Requires security improvements** | **3 active leaks:** (1) `GET /problems` excludes `'testCases.isHidden': 0` (`routes/problems.js:46-54`) breaking `.filter(tc => !tc.isHidden)`; (2) `GET /daily-challenge` (`index.js:106-122`) unsanitized; (3) `GET /user/bookmarks` (`routes/user.js:95-110`) unsanitized. |
| **Centralized Language Registry (C++, Python, Java, JS)** | **Partially implemented** / **Broken** | Duplicated across `executionService.js`, `api.js`, `ProblemDetail.jsx`, `Interview.jsx`, `HeroCodePreview.jsx` with mixed casing (`cpp` vs `C++`, `javascript` vs `JavaScript`). `execute.js` does not validate `language`. Piston sends files with no extension. |
| **Submission Integrity — No client-controlled Accepted/solved** | **Requires security improvements** | `POST /api/submission` (`routes/api.js:32-60`) trusts client `status` (defaults to `'Accepted'`). `POST /user/solve/:problemId` (`routes/user.js:171-256`) marks any problem solved & awards badges without judging. |
| **Submission Integrity — Honest acceptance rate, counts, streaks, rank** | **Broken** | Inflated by spoofable endpoints and fake leaderboard padding; `execute/submit` skips badges & fallback `userData` updates; streaks use server-local midnight instead of UTC. |
| **MongoDB vs `local_db.json` parity** | **Broken** | Divergence in `execute/submit`, `user/mistakes`, `ai/mistakes`, `user/bookmark` & `user/note` init fields, `api/analytics` `dailyActivity`, `api/submission` titles, and bcrypt cost (`12` vs `10`). |
| **Auth & Security — Remove prod default `JWT_SECRET`** | **Requires security improvements** | `routes/auth.js:11-18` falls back to hardcoded dev string with no `NODE_ENV=production` fail-fast. |
| **Auth & Security — Signup role escalation** | **Requires security improvements** | **Critical:** `routes/auth.js:65,71,89` accepts `role` from `req.body` (anyone can register as `admin`). |
| **Auth & Security — Zod v4 validation crash** | **Broken** | `middleware/validate.js:25` accesses `result.error.errors` (undefined in Zod v4; uses `.issues`) → 500 `TypeError` on invalid `/signup` & `/login`. |
| **Auth & Security — Disable demo admin in prod** | **Requires security improvements** | `db.js:64-71` unconditionally seeds `alex@codehub.dev` / `password123` (`admin`). |
| **Auth & Security — JWT expiry validation** | **Implemented** | `routes/auth.js:48-59` validates `/^\d+[smhd]$|^\d+$/`, defaults to `'24h'`. |
| **Auth & Security — Restrict JSON fallback to dev / no silent prod switch** | **Requires security improvements** | `db.js:14-35` silently switches to `local_db.json` in all environments. Only `routes/codingProfiles.js` returns `503` in prod. |
| **Auth & Security — Expired session handling (frontend)** | **Broken** | `api.js:28-32` has 401 handler commented out; `AuthContext.jsx:11-24` never verifies JWT `exp` or calls `/me`. |
| **Auth & Security — Password reset & email verification** | **Missing** | Not implemented anywhere in frontend or backend. |
| **Auth & Security — CSP, ReDoS, error sanitization, AI auth** | **Requires security improvements** | Helmet CSP disabled (`index.js:20`); unescaped `$regex` (`routes/problems.js:39,145`); `errorHandler.js:6` exposes `err.message` in prod; 5/6 `/ai/*` routes unauthenticated; double-applied `aiLimiter` & `executeLimiter`. |
| **AI Context Wiring (problem, lang, active code, error, verdict)** | **Broken** | `App.jsx:78` mounts `<AIChatbot />` with no props; `AIChatbot.jsx:155-163` grabs the **first** arbitrary `nexqode_code_*` key from `localStorage`; hardcodes `language: 'English'`. `routes/ai.js:103` interpolates spoken language as programming language. |
| **Problem Source Reference Fields (`sourcePlatform`, `sourceProblemId`, `sourceUrl`, `canonicalProblemId`, `contentProvenance`, `lastVerifiedAt`)** | **Missing** | Absent from `models/Problem.js` and `0/871` records in `seedData.json`. Frontend generates generic links for HackerRank/CSES/Codeforces/AtCoder. |
| **Advanced DSA Problem Hub (patterns, company sheets, collections, recently viewed, similar problems, POTD in hub, random mode, server notes, report problem, server-side pagination/status)** | **Missing** *(partial filters/search/hints/editorial/submissions/discussion exist)* | *Note: User's Section 5 prompt truncated after `Trees, BST,`. Re-audit remaining items once full spec is provided.* |

---

## 5. Prioritized Vulnerability & Bug Register

### P0 — Critical Security & Data Integrity
1. **Signup privilege escalation:** `POST /signup` accepts `role` from `req.body` (`backend/routes/auth.js:65,71,89`).
2. **Zod v4 crash:** `backend/middleware/validate.js:25` uses `.errors` instead of `.issues` (HTTP 500 on invalid auth payloads).
3. **Hidden test / reference solution leaks:** `GET /problems` (`routes/problems.js:46-54`), `GET /daily-challenge` (`index.js:106-122`), `GET /user/bookmarks` (`routes/user.js:95-110`).
4. **Fake/unverified Accepted & Solved paths:** `POST /api/submission` (`routes/api.js:32-60`), `POST /user/solve/:problemId` (`routes/user.js:171-256`), `POST /execute/submit` empty-test-case auto-accept (`routes/execute.js:38-43`), Judge0 fail-open default (`executionService.js:112-113`).
5. **Production hardening:** hardcoded `JWT_SECRET` fallback (`auth.js:11-18`), unconditional demo admin seeding (`db.js:64-71`), silent prod fallback to `local_db.json` (`db.js:14-35`), unauthenticated `/ai/*` routes & `/ai/interview` role injection (`routes/ai.js:137-141`).

### P1 — High Functional Bugs
6. **Dry Run tab blank:** nested inside `bottomTab === 'output'` (`ProblemDetail.jsx:999-1088`).
7. **Dashboard defaults unknown status to `'Accepted'`:** `Dashboard.jsx:427-428`.
8. **AI Mentor wrong context:** pulls arbitrary `localStorage` code, lacks problem/error/execution context, sends `language: 'English'` (`App.jsx:78`, `AIChatbot.jsx:155-185`, `routes/ai.js:103`).
9. **Auth session staleness:** commented-out 401 handler (`api.js:28-32`), no JWT expiry/`/me` check (`AuthContext.jsx:11-24`).
10. **Leaderboard broken sort & fake users:** `routes/api.js:248,267-287`.
11. **Execution error collapsing & missing language registry:** `routes/execute.js:45-51`, `executionService.js`, duplicated language lists.
12. **Interview hardcoded Two Sum canonical solution:** `Interview.jsx:244-256`.
13. **Test suite pollutes `backend/local_db.json`:** `db.js:155` hydrates live file during `npm test`.

### P2 — Medium Quality & Parity
14. `ProblemDetail.jsx` bypasses `src/api.js`, uses inconsistent `/api/execute` vs `/execute/submit`, lacks bookmark button, ignores light mode, fixed width, doesn't reset state on `:id` change.
15. `Discussion.jsx` doesn't reset state on `problemId` change.
16. MongoDB vs `local_db.json` parity gaps (`analytics`, `execute/submit`, `mistakes`, `user` init fields, bcrypt cost, UTC vs local streak).
17. Double-applied `aiLimiter` & `executeLimiter`; unescaped `$regex` in `routes/problems.js:39,145`; raw `err.message` in `errorHandler.js:6`.
18. `CodingProfile.jsx` minor bugs (redundant filter, pathname parsing instead of `useParams()`).
19. Dead/legacy artifacts (`LoginPage.jsx`, `@clerk/clerk-react`, `App.test.js`, `frontend/codehub-ui/`).

---

## 6. Pending Input Required

The user's NexQode 2.0 specification prompt ended mid-sentence at:
> `Support DSA topics: Arrays, Strings, Linked Lists, Stack, Queue, Trees, BST,`

Once the remaining sections are provided, `requirements.md`, `design.md`, and `tasks.md` will be updated in full to avoid overwriting existing Phase 1–6 specifications prematurely.
