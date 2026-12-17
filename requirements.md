# NexQode — Platform Requirements
> Generated after full post-Phase-0 codebase audit. Every claim maps to actual code.
> Last updated: Phase 0 complete (f78aa7d)

---

## Current Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind 3, Monaco Editor, Recharts, React Router 7, Lucide React |
| Backend | Node.js, Express 5, MongoDB + Mongoose 9, JWT, Zod, bcryptjs |
| AI | Gemini 1.5 Flash (primary) → Groq llama-3.3-70b (fallback) |
| Execution | Piston API (primary) → Judge0 via RapidAPI (optional fallback) |
| Auth | bcrypt (salt 12), JWT (env-configurable expiry, default 24h), role: user/admin |
| State | React Context (AuthContext, ThemeContext), localStorage (code autosave, theme) |
| Styling | Tailwind + CSS custom properties (dark/light theme via nq-* tokens) |

---

## Existing Routes (App.jsx)

| Path | Component | Protected |
|---|---|---|
| `/` | Home | No |
| `/problems` | Problems | No |
| `/problems/:id` | ProblemDetail | No |
| `/roadmaps` | Roadmaps | No |
| `/contests` | Contests (placeholder) | No |
| `/interview` | Interview | No |
| `/leaderboard` | Leaderboard | No |
| `/dashboard` | Dashboard | Yes |
| `/analytics` | Analytics | Yes |
| `/badges` | Badges | Yes |
| `/bookmarks` | Bookmarks | Yes |
| `/login` | Login | No |
| `/signup` | Signup | No |
| `/about`, `/contact`, `/privacy`, `/terms` | InfoPage | No |

---

## Existing Backend API Endpoints

### Auth (`/`)
- `POST /signup` — Zod-validated, bcrypt hashed
- `POST /login` — returns JWT
- `POST /logout` — stateless
- `GET /me` — requires protect middleware
- `GET /admin/users` — requires protect + adminOnly

### Problems (`/problems`, `/api/problems`)
- `GET /` — paginated, filtered (difficulty, tag, source, search), solutions stripped
- `GET /summary` — counts, tagCounts, sourceCounts, popularProblems (no solutions)
- `GET /search` — query params: q, difficulty, tag, source
- `GET /:id` — single problem, solutions stripped, hidden testCases removed
- `POST /` — admin only create

### Execute (`/execute`, `/api/execute`)
- `POST /api/execute` — run code (Piston/Judge0), language whitelisted, 50KB cap
- `POST /execute/submit` — judge against testCases, save Submission, award streak/badges

### AI (`/ai`)
- `POST /ai/chat` — modes: hint, review, complexity, debug, explain, general
- `POST /ai/interview` — multi-turn with Groq (Gemini fallback)
- `POST /ai/feedback` — real AI-generated structured interview scores (Phase 0 fix)
- `POST /ai/analyze` — returns JSON {timeComplexity, spaceComplexity, explanation, optimizations[]}

### User (`/user`)
- `POST /bookmark/:problemId` — toggle bookmark, award badges
- `GET /bookmarks` — populated list
- `POST /note/:problemId` — save note
- `GET /note/:problemId` — get note
- `POST /solve/:problemId` — record solve, update streak/badges
- `GET /badges` — earned + all badges catalog
- `GET /stats` — solved count, solvedProblems[], streak, badges, bookmarks count

### API (`/api`)
- `POST /execute` — code run (duplicate mount)
- `POST /submission` — save submission record
- `GET /submissions/me` — last 20 submissions (populated)
- `GET /submissions/problem/:problemId` — last 10 for problem+user
- `GET /analytics` — totalSolved, easyCount, mediumCount, hardCount, streak, accuracyRate (computed), leaderboardRank (computed), dailyActivity, languageBreakdown, statusBreakdown
- `GET /leaderboard` — top 10 by solved count with static fallback
- `POST /message` — create discussion message
- `GET /message/:problemId` — messages for problem
- `DELETE /message/:messageId` — delete message

### Standalone
- `GET /daily-challenge` — deterministic by date
- `GET /health` — {status, db, timestamp}

---

## Feature Classification (Post Phase 0)

### ✅ FULLY IMPLEMENTED

| Feature | Evidence |
|---|---|
| Multi-language code execution (JS, Python, C++, Java) | Piston + Judge0, sandboxed, rate-limited, 10s timeout |
| Submit & judge against test cases | Exact stdout match, saves Submission, awards streak/badges |
| Problem browsing with filters | Difficulty, tag, source, search, URL-synced pagination |
| Monaco editor with 4 languages | localStorage autosave, font controls, fullscreen |
| Bookmarks | Toggle endpoint, badge check |
| Notes per problem | CRUD in UserData.notes[] |
| Solving streaks | Computed on every Accepted submission |
| Badges / achievements | 13 badges, checked on solve + bookmark milestones |
| Dashboard (stats, daily challenge, recent submissions) | Live data from backend |
| Analytics charts | Recharts area/pie/bar, real data |
| Global leaderboard | Ranked by solved count, rank returned in analytics |
| AI chat mentor (6 modes) | hint, review, complexity, debug, explain, general |
| AI complexity analysis | Structured JSON |
| AI mock interview (real feedback) | Multi-turn Groq, AI-generated scores (Phase 0) |
| Theme toggle (dark/light) | CSS custom properties, persisted, cross-tab sync |
| External source reference links | LeetCode, GFG, HackerRank, CSES, AtCoder, Codeforces |
| DSA roadmaps (3 phases, 12 topics) | Live problem counts |
| Discussion per problem | Message model, routes, Discussion.jsx wired (Phase 0) |
| Leaderboard rank in analytics | Computed server-side (Phase 0) |
| Computed acceptance rate | From real submission data (Phase 0) |
| JWT expiry from env | Reads JWT_EXPIRES_IN (Phase 0) |
| Solutions stripped from public GET | sanitizeProblem() helper (Phase 0) |
| Extended Problem schema | testCases, examples, constraints, hints[], editorial (Phase 0) |
| AIChatbot mode selector | 4 modes with auto code context (Phase 0) |

### ⚠️ PARTIALLY IMPLEMENTED

| Feature | What Works | What's Missing |
|---|---|---|
| Multi-platform problem hub | source field, source filter, slug-based LeetCode deep links | GFG/HackerRank links are search/category pages not exact problem URLs; no company tags on problems |
| Pattern-based roadmaps | 3-phase roadmap, 12 topics, live counts, links to filtered problems | No progress tracking per node, no "mark complete", no pattern descriptions |
| AI Dry Run | `/ai/analyze` returns complexity JSON | No step-by-step variable trace; no line-by-line execution trace UI |
| AI Code Review in ProblemDetail | Backend review mode exists, AIChatbot sends review mode | No dedicated "Review Code" button in ProblemDetail toolbar |
| Contests page | Route exists | Entirely static "coming soon" placeholder — no backend, no timer |

### ❌ NOT IMPLEMENTED

| Feature | Complexity |
|---|---|
| AI Dry Run (step-by-step variable trace with line tracking) | Medium |
| AI Mistake Memory (recurring error patterns from submission history) | Medium |
| Personalized spaced-repetition revision scheduler (SM-2) | Medium |
| Company-wise interview prep (problem sets tagged by company) | Medium |
| Interactive algorithm visualization (array/tree/graph animations) | High |
| Timed online assessment simulator (contests with server enforcement) | High |
| CS fundamentals / SQL practice modules | High |
| Placement readiness dashboard (skill gap + overall score) | Medium |
| Real-time coding battles (WebSocket head-to-head) | Very High |

---

## Non-Functional Requirements (all phases)

| Requirement | Status |
|---|---|
| User code never executed on app server | ✅ All execution via Piston/Judge0 |
| No third-party problem content reproduction | ✅ External links to source sites |
| No fake statistics | ✅ All numbers from real DB (Phase 0 fixed hardcoded values) |
| API keys on backend only | ✅ No secrets in frontend |
| Input validation | ✅ Zod on auth, length checks on code/AI payloads |
| Rate limiting | ✅ 4-tier rate limiter stack |
| Auth on all write operations | ✅ protect middleware |
| Error handling | ✅ Global errorHandler, stack trace dev-only |
| Responsive design | ✅ Tailwind breakpoints, mobile drawer |
| Accessibility | ✅ aria-*, skip link, focus-visible, reduced-motion |
| Hidden test cases never exposed | ✅ sanitizeProblem() strips them (Phase 0) |
