# NexQode — Platform Requirements

> Generated after full codebase analysis. Every claim maps to actual code, not assumptions.

---

## Current State Summary

| Layer | Stack |
|---|---|
| Frontend | React 19, Vite 8, Tailwind 3, Monaco Editor, Recharts, React Router 7 |
| Backend | Node.js, Express 5, MongoDB + Mongoose, JWT auth, Zod validation |
| AI | Gemini 1.5 Flash (primary) + Groq llama-3.3-70b (fallback) |
| Execution | Piston API (primary) + Judge0 (optional fallback) |
| Auth | bcrypt passwords, JWT 24h, role-based (user / admin) |

---

## Feature Classification

### ✅ FULLY IMPLEMENTED

| Feature | Evidence |
|---|---|
| Multi-language code execution (JS, Python, C++, Java) | `executionService.js` — Piston + Judge0, rate-limited, sandboxed, 10s timeout, 128MB memory cap |
| Run code with custom stdin | `POST /api/execute` |
| Submit & judge against test cases | `POST /execute/submit` — exact stdout match, saves Submission, awards streak/badges |
| Problem browsing with filters | `GET /problems` — difficulty, tag, source, search, pagination |
| Problem detail with Monaco editor | `ProblemDetail.jsx` — 4 langs, localStorage autosave, font controls, fullscreen |
| Bookmarks | `POST /user/bookmark/:id` toggle, `GET /user/bookmarks` |
| Notes (per problem) | `GET/PATCH /user/notes/:id`, stored in `UserData.notes[]` |
| Solving streaks | Computed in `execute.js` on every accepted submission |
| Badges / achievements | 13 badges checked on solve, bookmark milestones in `user.js` |
| Dashboard stats | Solved, Easy/Medium/Hard counts, streak, daily challenge, recent submissions |
| Analytics charts | Daily velocity (area), difficulty ratio (pie), language distribution (bar) via Recharts |
| Global leaderboard | `GET /api/leaderboard` — ranked by solved count |
| AI chat mentor (hints, review, debug, complexity) | `POST /ai/chat` — 6 modes, 6 response languages, injection guard |
| AI complexity analysis | `POST /ai/analyze` — returns structured JSON |
| Voice AI mock interview (conversation) | `POST /ai/interview` — multi-turn with Groq, voice I/O via Web Speech API |
| Theme toggle (dark / light) | `ThemeContext.jsx` — persisted, cross-tab synced |
| External source reference links | `getExternalSourceLinks()` — LeetCode, GFG, HackerRank, CSES, AtCoder, Codeforces |
| DSA roadmaps (3 phases, 12 topics) | `Roadmaps.jsx` — live problem counts from backend |

### ⚠️ PARTIALLY IMPLEMENTED

| Feature | What Works | What's Missing |
|---|---|---|
| AI code reviewer | Backend modes `review`, `debug`, `complexity` exist in `/ai/chat` | No "Review Code" button in ProblemDetail; AIChatbot only uses `general` mode |
| AI mock interview feedback | Conversation is real AI | Final scores are **hardcoded static** (`total: 82, verdict: HIRE` always) |
| Multi-platform problem hub | `source` field, source filter, slug-based LeetCode deep links | GFG/HackerRank links are search/category pages not exact URLs; no company tags |
| Discussion | `Message` model + routes + `Discussion.jsx` component all exist | ProblemDetail discussion tab shows "coming soon" — `Discussion.jsx` not wired |
| Leaderboard rank in analytics | Rank displayed in Analytics KPI | Backend never returns `leaderboardRank` — always shows `—` |
| Problem schema (examples, test cases) | Frontend references `testCases`, `examples`, `constraints`, `hints[]`, `editorial` | These fields are **absent from Mongoose schema** — fragile passthrough |

### ❌ MISSING (not started)

| Feature | Complexity |
|---|---|
| AI Mistake Memory (recurring error analysis from submission history) | Medium |
| Personalized spaced-repetition revision scheduler | Medium |
| Company-wise interview prep (problem sets tagged by company) | Medium |
| Interactive algorithm visualization (array, tree, graph step-by-step) | High |
| Timed online assessment simulator (contests) | High |
| CS fundamentals / SQL / behavioral interview prep modules | High |
| Placement readiness dashboard (skill gap + company-match score) | High |
| Real-time coding battles (WebSocket, head-to-head) | Very High |
| AI Dry Run (step-by-step code trace with variable inspection) | High |

---

## Non-Functional Requirements (all phases)

| Requirement | Implementation Note |
|---|---|
| Never execute user code on app server | All execution goes via Piston or Judge0 — enforced |
| No third-party problem content reproduction | Problems stored with original descriptions; external links point to source sites |
| No fake statistics | All numbers from real DB queries; hardcoded values to be replaced |
| API keys on backend only | No secrets in frontend code; Vite only exposes `VITE_*` vars |
| Input validation | Zod on auth; length checks on code/AI payloads; language whitelisting |
| Rate limiting | authLimiter 10/15min, aiLimiter 30/min, executeLimiter 20/min, generalLimiter 200/15min |
| Authentication on write operations | `protect` middleware on all state-changing routes |
| Error handling | Global `errorHandler.js`, stack trace only in dev mode |
| Responsive design | Tailwind breakpoints: 360px, 768px, 1024px, 1440px |
| Accessibility | Existing: `aria-*` attrs, skip link, focus-visible styles, reduced-motion |

---

## Critical Bugs to Fix Before New Features

1. **Problem schema missing fields** — `testCases`, `examples`, `constraints`, `hints`, `editorial` must be added to `Problem` model
2. **Interview feedback hardcoded** — `endInterview()` must call AI to generate real structured feedback
3. **`leaderboardRank` missing** — `/api/analytics` must compute and return user's actual rank
4. **`accuracyRate` hardcoded** — must be calculated from actual submission acceptance ratio
5. **JWT `expiresIn` ignores env var** — should read `process.env.JWT_EXPIRES_IN`
6. **Discussion not wired** — `Discussion.jsx` component should replace the placeholder in ProblemDetail
7. **AIChatbot mode fixed to `general`** — should expose mode selection (hint, review, debug)
