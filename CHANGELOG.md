# NexQode Changelog

All notable changes to NexQode are documented here.

---

## [3.0.0] — 2026-12-20

### Added
- **DSA Problem Bank (100 Original Verified Problems):** Expanded from 25 to 100 original stdin/stdout problems (`nq-001`..`nq-100`) covering all 17 topics, verified `100/100` in JS, Python, and wrong-solution rejection (`verifyAll100Dsa.js`). Preserved all 871 legacy problems.
- **Online Judge Hardening:** Added `C` language support (`gcc` / Judge0 ID `50`), bounded async `SubmissionQueue` (concurrency limit, retry, overflow 503), `MAX_OUTPUT_BYTES` (64 KB) cap, and `GET /execute/queue`.
- **MongoDB Persistence (15 New Models):** Added `PlatformModels.js` (`SQLSubmission`, `QuizAttempt`, `Internship`, `JobApplication`, `Contest`, `ContestRegistration`, `InterviewSession`, `RefreshSession`, `AssessmentAttempt`, `RoadmapProgress`, `UserNotebook`, `Notification`, `LearningActivity`, `MessageReport`, `AuthAuditLog`) and shared dual-store repo helper (`repositories/store.js`).
- **Auth & Security Upgrades:** Persistent `RefreshSession` with family reuse detection, CSRF origin check on refresh, active sessions API, logout-all, data export, password-confirmed account deletion, `AuthAuditLog`, `config/env.js`, and Forgot/Reset Password UI in `Login.jsx`.
- **CS Fundamentals (165 / 10 Modules):** Added Web Fundamentals (15), REST APIs (15), and Cloud & DevOps (15) in `csBankExtra.js`.
- **Aptitude Lab & SQL Playground Pro:** Added streaming cursor row/byte limits (`128 KB` / `200 rows`), concurrency cap (4), sample table preview, SQL analytics/history, Aptitude formula sheets, and weak-topic analytics.
- **New Modules:** Placement Assessment Simulator (`/assessments`), System Design Lab (`/system-design`, 11 topics + interactive builder), Curated Roadmaps (`/roadmaps`, 7 tracks with persisted progress), Consent-Gated Interview Sessions (`/api/interviews`), Resume Skill-Gap Analyzer (`/career`), and RBAC Admin Console (`/admin`).
- **Auto Mistake Loop:** Verified failed submissions automatically log Mistake Memory entries and schedule spaced-repetition reviews (non-blocking).

### Fixed
- Fixed silent write-drop bugs where `sql.js`, `labs.js`, `career.js`, `contests.js`, and `api.js` (reports) only wrote to `local_db.json` even when MongoDB was connected.

---

## [2.0.0] — 2026-11-30

### 🆕 Added

#### Phase 1 — Code Execution
- Integrated Piston API as primary execution engine (free, no auth, sandboxed)
- Integrated Judge0 via RapidAPI as optional fallback (requires `JUDGE0_API_KEY`)
- `POST /api/execute` — Run code with custom stdin; returns stdout, stderr, exit code, time, memory
- `POST /execute/submit` — Judge code against hidden test cases; returns per-test results, status (Accepted / Wrong Answer / TLE / MLE / Runtime Error / Compilation Error)
- 50 KB code size limit enforced server-side
- Execution timeout enforced at service level
- Language support: JavaScript, Python, C++, Java
- **Security:** Removed old `new Function()` JavaScript execution vulnerability

#### Phase 2 — Problem Workspace (ProblemDetail.jsx)
- Resizable split-screen layout: Left panel + Monaco Editor + Bottom panel
- Left panel tabs: Description, Hints (progressive), Editorial, Notes, Submissions, Discussion
- Editor features: Language selector, font-size +/− controls, Reset code, Auto-save (1s debounce), Fullscreen toggle
- Per-problem per-language code persistence in localStorage
- Auto-saved indicator ("✓ Auto-saved")
- Bottom panel: Test Cases, Custom Input, Output tabs; collapse/expand toggle
- Test case accordion with pass/fail highlighting post-submit
- Run result: stdout, stderr, execution time, memory usage
- Submit result: overall status badge, per-test pass/fail, error messages
- Submission history tab: fetches `/api/submissions/problem/:id`, shows status + language + date
- Notes tab: auto-saved to localStorage per problem
- `react-hot-toast` notifications for run/submit feedback

#### Phase 3 — AI Tutor Backend
- `POST /api/ai/analyze` — Multi-mode AI: `general`, `hint`, `review`, `complexity`, `debug`, `explain`
- `POST /api/ai/interview` — Multi-turn AI mock interview with history
- Google Gemini as primary AI provider
- Groq as automatic fallback provider
- Prompt injection guard (strips `<script>`, `ignore previous instructions`, etc.)
- Request quota limit enforced via rate limiter (30 req/min)

#### Phase 7 — Leaderboard
- `GET /api/leaderboard` — Returns top 20 users by problems solved
- `/leaderboard` route in React app
- Leaderboard page: podium (top 3), full table with rank, XP, streak, badges
- Current user row highlighted
- Loading skeleton + empty state
- Navbar link added

#### Phase 10 — Backend Security
- Helmet.js security headers
- Strict CORS allowlist (via `ALLOWED_ORIGINS`)
- Rate limiting: auth (10/15min), AI (30/min), execute (20/min), general (200/15min)
- Zod input validation for signup/login
- `express-mongo-sanitize` for NoSQL injection prevention
- Global error handler middleware (sanitizes stack traces in production)
- 50 KB JSON body size limit
- `/health` endpoint for uptime monitoring

### 🔧 Fixed

- **Critical:** Removed `new Function()` JavaScript code execution on application server
- Analytics route: removed hardcoded fake fallback data (now returns empty arrays for real empty states)
- Analytics page: fixed fake KPI values (`#1` leaderboard rank, hardcoded daily/language data)
- Problems route: fixed to return paginated response `{ problems, total, page, pages }`
- Problems page: updated to handle both paginated and legacy array response shapes
- Added `GET /api/submissions/problem/:problemId` endpoint (was missing)

### 📝 Documentation

- `README.md` — Project overview, setup guide, API overview, folder structure
- `ARCHITECTURE.md` — System design, DB models, API contracts
- `SECURITY.md` — All security measures, remaining recommendations
- `CHANGELOG.md` — This file
- `backend/.env.example` — Updated with all required and optional environment variables

---

## [1.0.0] — 2026-09-15

- Initial project: basic problem listing, Monaco editor, JWT auth, Gemini AI chat, Recharts analytics
