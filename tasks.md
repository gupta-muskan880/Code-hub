# NexQode — Phased Implementation Tasks
> Phase 0 is COMPLETE (commit f78aa7d). Phases 1–6 pending approval.

---

## Status Legend
- ✅ Done
- 🔄 In Progress  
- ⏳ Pending Approval
- ❌ Not Started

---

## ✅ Phase 0 — Critical Bug Fixes (COMPLETE)

All 7 bugs fixed and verified with 12/12 automated tests passing.

| Task | Status | Commit |
|---|---|---|
| Extend Problem schema (testCases, examples, constraints, hints[], editorial) | ✅ | f78aa7d |
| Fix hardcoded interview feedback scores | ✅ | f78aa7d |
| Fix leaderboard rank always showing `—` | ✅ | f78aa7d |
| Fix hardcoded 82.5% acceptance rate | ✅ | f78aa7d |
| Wire Discussion component into ProblemDetail | ✅ | f78aa7d |
| AIChatbot mode selector (4 modes) | ✅ | f78aa7d |
| JWT expiry reads JWT_EXPIRES_IN env var | ✅ | f78aa7d |

---

## ✅ Phase 1 — AI Code Tools + Algorithm Visualizer (COMPLETE — verified via API smoke tests + production build; AI-dependent outputs additionally require valid GEMINI/GROQ keys)

**Goal:** Complete the AI tooling (Dry Run, Mistake Memory, dedicated Review button) and add the algorithm visualizer page.  
**Dependencies:** Phase 0 complete ✅  
**Complexity:** Medium  
**Requires approval before starting**

### Backend Tasks

#### 1.1 — `POST /ai/dryrun` endpoint
- Body: `{ code, language, input?, problemTitle? }`
- Sends code to AI with structured prompt requesting line-by-line trace
- Returns validated JSON: `{ steps: [{line, code, variables: {}, note}], finalOutput, summary }`
- Max 100 steps, max 3KB code, aiLimiter rate limited
- Returns 422 if JSON parse fails (no fake data)
- **Acceptance:** Calling with a Two Sum JavaScript solution returns ≥3 steps with variable state

#### 1.2 — `POST /ai/mistakes` endpoint + MistakePattern model
- Create `models/MistakePattern.js` with schema defined in design.md
- Fetches last 50 Submission records for the authenticated user
- Sends statuses and problem titles to AI for pattern analysis
- Saves/updates MistakePattern documents
- Returns `{ patterns: [{ pattern, count, problems[], insight }] }`
- Requires protect middleware
- **Acceptance:** User with ≥5 Wrong Answer submissions gets ≥1 pattern returned

#### 1.3 — `GET /user/mistakes` endpoint
- Returns saved MistakePattern[] for authenticated user, sorted by count desc
- **Acceptance:** Returns empty array for new user; returns saved patterns after /ai/mistakes called

### Frontend Tasks

#### 1.4 — Dry Run panel in ProblemDetail
- New "Dry Run" tab in the bottom panel (alongside Test Cases, Custom Input, Output)
- Calls `POST /ai/dryrun` with current editor code and language
- Step table: Line | Code Snippet | Variables | Note
- Prev / Next / Play (auto-step 1s delay) / Pause / Reset controls
- Variable state rendered as pretty JSON
- Loading skeleton, error state
- **Acceptance:** Clicking Dry Run for a JavaScript solution shows ≥3 steps

#### 1.5 — AI Review button in ProblemDetail toolbar
- Add "Review" button to editor toolbar (next to Run, Submit)
- Calls `POST /ai/chat` with `mode: 'review'` and current code
- Shows result in a slide-up panel below the editor
- Dismiss button to close the panel
- **Acceptance:** Clicking Review returns code feedback without leaving the problem page

#### 1.6 — Mistake Patterns card in Dashboard
- New card below the stats cards
- Fetches `GET /user/mistakes`
- Shows top 3 patterns with count, AI insight, link to practice
- Empty state: "Submit more problems to discover patterns"
- Loading skeleton
- **Acceptance:** Card renders without error; shows empty state for new user

#### 1.7 — Algorithm Visualizer page
- New route `/visualize`
- Pure frontend — no new backend routes
- `useVisualizer(algorithm, input)` custom hook generating animation frames
- Algorithms to implement (Phase 1):
  - Binary Search, Linear Search
  - Bubble Sort, Selection Sort, Merge Sort, Quick Sort
  - Two Pointers (example: Two Sum), Sliding Window (example: Max Subarray)
- `ArrayVisualizer` component: colored bars, pointer labels, state highlighting
- Controls: Prev / Next / Play / Pause / Speed slider (0.5x – 3x) / Reset
- Input panel: custom array, target value where applicable
- Step description text below visualizer
- Algorithm selector grouped by category
- Link from TopicExplorer cards to relevant visualization
- **Acceptance:** QuickSort on [5,2,8,1,9] shows correct pivot selection and partition steps

#### 1.8 — Register new routes in App.jsx
- Add `/visualize` → `<AlgorithmVisualizer />`
- Add `/visualize` to Footer and Navbar links under "Tools"

### Tests (Phase 1)
- `POST /ai/dryrun` returns 400 on empty code
- `POST /ai/dryrun` returns 422 on AI parse failure (mock)
- `POST /ai/mistakes` returns 400 without JWT
- `GET /user/mistakes` returns 401 without JWT
- `GET /user/mistakes` returns `[]` for new user
- Vite production build passes

---

## ⏳ Phase 2 — Spaced Repetition Revision System

**Goal:** SM-2 based revision scheduler.  
**Dependencies:** Phase 1 complete  
**Complexity:** Medium  
**Requires approval before starting**

### Backend Tasks

#### 2.1 — RevisionCard model
- Create `models/RevisionCard.js` per design.md schema
- **Acceptance:** Model validates and saves correctly

#### 2.2 — Revision API endpoints
- `GET /revision/due` — cards where `nextReviewDate <= today`, populated with problem title/difficulty/tags
- `POST /revision/rate` — SM-2 update per design.md formula
- `POST /revision/enqueue` — idempotent, creates card if not already in queue
- `GET /revision/stats` — `{ due, upcoming7days, totalCards }`
- Mount at `/revision` in index.js with protect middleware

#### 2.3 — Auto-enqueue on Wrong Answer
- In `execute.js` submit handler: if `finalStatus !== 'Accepted'`, call `POST /revision/enqueue` internally
- **Acceptance:** A wrong answer submission creates a RevisionCard with interval=1

### Frontend Tasks

#### 2.4 — Spaced Revision page
- Route `/revision` (ProtectedRoute)
- Fetches `GET /revision/due` on mount
- Problem cards showing: title, difficulty, tags, days since last attempt
- Rating row: Again (red) / Hard (orange) / Good (teal) / Easy (green) buttons
- Progress: "X of Y done today" progress bar
- Empty state: "All caught up! Check back tomorrow." with due count badge
- **Acceptance:** Rating last card shows empty state

#### 2.5 — Dashboard "Due for Review" badge
- New stat card in Dashboard: "Due for Review" count from `GET /revision/stats`
- Clicking navigates to `/revision`
- **Acceptance:** Shows accurate count after a wrong answer submission

#### 2.6 — Wrong Answer toast integration
- After WA submission in ProblemDetail: show toast "Added to revision queue" with link to `/revision`
- **Acceptance:** WA submission shows the toast within 1s

### Tests (Phase 2)
- SM-2 algorithm unit tests (Again → interval=1, Easy → interval increases, EF bounded)
- `POST /revision/rate` returns 400 without cardId
- `POST /revision/enqueue` is idempotent (second call returns same card, no duplicate)
- `GET /revision/due` returns 401 without JWT
- Build passes

---

## ⏳ Phase 3 — Company-Wise Prep + Placement Dashboard

**Goal:** Company-tagged problems and a placement readiness score.  
**Dependencies:** Phase 0 (Problem schema has companies[] field ready to add)  
**Complexity:** Medium  
**Requires approval before starting**

### Backend Tasks

#### 3.1 — Add companies[] and pattern to Problem schema
- Extend Problem.js: `companies: [String]`, `pattern: String`

#### 3.2 — Seed company tags
- Add company assignments to seed problems based on well-known public domain knowledge (not scraped from paid sources)
- Companies: Google, Amazon, Microsoft, Meta, Apple, Adobe, Flipkart, Infosys, TCS, Wipro

#### 3.3 — `GET /problems/companies` endpoint
- Returns sorted unique array of company names from all problems
- **Acceptance:** Returns at least 5 company names after seeding

#### 3.4 — Add company filter to `GET /problems`
- Add `?company=X` filter to paginated endpoint
- **Acceptance:** `?company=Google` returns only Google-tagged problems

#### 3.5 — `GET /placement/score` endpoint
- Computes 0-100 score per formula in design.md
- Returns `{ overall, byTopic: {tag: score}, gaps: [tag], recommendations: [string] }`
- Requires protect middleware
- **Acceptance:** User with 0 solves returns 0; user with 50+ medium/hard across 10 topics returns >70

#### 3.6 — Extend UserData schema (placementScore field)

### Frontend Tasks

#### 3.7 — Company filter in Problems page
- Add "Company" filter row below existing tag filters
- Fetches `GET /problems/companies`
- URL-synced: `?company=Amazon`
- **Acceptance:** Selecting a company updates URL and filters problems

#### 3.8 — Company prep section in Roadmaps
- New "By Company" tab in Roadmaps page
- Grid of company cards (name, problem count, difficulty breakdown)
- Clicking navigates to `/problems?company=X`
- **Acceptance:** Each company card shows accurate count

#### 3.9 — Placement Dashboard page
- Route `/placement` (ProtectedRoute)
- Circular progress meter (0–100)
- 12-topic coverage bar chart: solved/total per topic
- Gap analysis list: topics with 0 solved, links to filtered problems
- Recommendations list from API
- **Acceptance:** Page loads and shows 0 score for new user

### Tests (Phase 3)
- `GET /problems/companies` returns array
- `GET /problems?company=Google` returns problems with Google tag
- `GET /placement/score` returns 401 without JWT
- `GET /placement/score` returns `{ overall: 0 }` for new user
- Build passes

---

## ⏳ Phase 4 — Timed Assessment Simulator

**Goal:** Functional practice contests with server-enforced timer.  
**Dependencies:** Phase 0  
**Complexity:** High  
**Requires approval before starting**

### Backend Tasks

#### 4.1 — Contest model
- Create `models/Contest.js` per design.md schema

#### 4.2 — Seed practice contests
- 3 seeded contests: "Arrays Blitz" (60min, 3 problems), "Graph Sprint" (90min, 3 problems), "DP Challenge" (120min, 3 problems)
- Status: 'active' so they can be joined immediately for practice

#### 4.3 — Contest API
- `GET /contests` — list with status
- `GET /contests/:id` — contest details (problems shown only after join)
- `POST /contests/:id/join` — adds participant, returns problems
- `POST /contests/:id/submit` — validates `now <= endTime`; runs judge via `runCode`; updates participant score
- `GET /contests/:id/leaderboard` — sorted by score then finishedAt
- Mount at `/contests` in index.js

#### 4.4 — Replace Contests.jsx placeholder
- Fetches `GET /contests` on mount
- Contest cards: title, type badge, duration, problem count, participant count, status badge
- **Acceptance:** 3 practice contests display correctly

#### 4.5 — Contest workspace page
- Route `/contests/:id` (ProtectedRoute)
- Server-synced countdown timer (`endTime - Date.now()`)
- Problem switcher (tabs A, B, C)
- Monaco editor with language selector
- Run (uses existing `/api/execute`) and Submit buttons
- Submit disabled when `timeRemaining <= 0` (client) + server enforces independently
- Leaderboard sidebar polling every 30s
- **Acceptance:** Timer shows countdown; Submit blocked after expiry

### Tests (Phase 4)
- `POST /contests/:id/submit` returns 403 after endTime
- `POST /contests/:id/join` returns 401 without JWT
- `GET /contests` returns 3 practice contests after seed
- Build passes

---

## ⏳ Phase 5 — CS Fundamentals + SQL Practice

**Goal:** Broaden beyond DSA into full placement preparation.  
**Dependencies:** Phase 0  
**Complexity:** High  
**Requires approval before starting**

### Backend Tasks

#### 5.1 — CS Theory question type in Problem schema
- Add `type: { type: String, enum: ['dsa','cs-theory','sql'], default: 'dsa' }` to Problem model
- Add `options: [String]`, `correctAnswer: String` for MCQ support

#### 5.2 — Seed CS theory questions
- 30+ original MCQ questions: OS (10), Networks (10), DBMS (10), System Design (5)
- Original content — no reproduction of copyrighted material

#### 5.3 — `POST /api/sql/run` endpoint
- Takes `{ query, schemaSQL }`, runs against in-memory SQLite (`better-sqlite3`)
- Security: allowlist of commands (SELECT only); no DROP/CREATE/INSERT in user query
- Returns `{ columns, rows, error }`

#### 5.4 — Seed SQL problems with embedded schema definitions

### Frontend Tasks

#### 5.5 — CS Fundamentals page
- Route `/cs-fundamentals`
- Tab navigation: OS / Networks / DBMS / System Design / Behavioral
- MCQ card: question, 4 options, submit → reveal correct answer + explanation
- Topic progress: X/Y correct per section
- **Acceptance:** Answering an MCQ shows the correct answer and explanation

#### 5.6 — SQL Practice page
- Route `/sql`
- Split view: problem description (left) + Monaco SQL editor (right)
- Run query → renders result table or error
- Expected output comparison
- **Acceptance:** A correct SELECT query shows "Accepted"

### Tests (Phase 5)
- `POST /api/sql/run` with DROP TABLE returns 400
- `POST /api/sql/run` with valid SELECT returns columns + rows
- CS theory questions fetchable with `?type=cs-theory`
- Build passes

---

## ⏳ Phase 6 — Real-Time Coding Battles

**Goal:** Head-to-head real-time problem solving.  
**Dependencies:** Phases 0, 4  
**Complexity:** Very High — requires WebSocket (Socket.io)  
**Requires approval before starting**

### Backend Tasks

#### 6.1 — Socket.io integration
- Add `socket.io` to Express server
- Events: `battle:create`, `battle:join`, `battle:start`, `battle:submit`, `battle:end`, `battle:status`
- Room-based: 2 participants per room
- Server-authoritative timer

#### 6.2 — Battle API
- `POST /battles/create` — creates room with random Medium problem, returns invite code
- `POST /battles/join/:code` — joins room
- `POST /battles/submit` — judged submission, emits result to both participants via socket
- `GET /battles/history` — user's past battles

### Frontend Tasks

#### 6.3 — Battle lobby page (`/battle`)
- Create Battle / Join with code
- Shows opponent connection status

#### 6.4 — Battle workspace
- Dual-pane: your Monaco editor + opponent progress panel
- Real-time opponent status (typing indicator, test cases passing count via socket)
- Winner announcement when one player gets AC

### Tests (Phase 6)
- Socket connection established
- Two clients in same room see status updates
- Build passes

---

## Implementation Order

```
Phase 0  ✅ Complete
Phase 1  ✅ Complete (AI content generation requires valid provider keys)
Phase 2  ⏳ Spaced Repetition (approve after Phase 1 verified)
Phase 3  ⏳ Company Prep + Placement Dashboard (approve after Phase 2)
Phase 4  ⏳ Timed Contests (approve after Phase 3)
Phase 5  ⏳ CS Fundamentals + SQL (approve after Phase 4)
Phase 6  ⏳ Real-Time Battles (approve after Phase 5)
```

---

## What Will NOT Be Built

| Excluded | Reason |
|---|---|
| Scraping LeetCode/GFG problem content | Unauthorized reproduction |
| Actual company hiring data or statistics | No verified source |
| AI-generated "sample company questions" | Cannot verify accuracy |
| Browser-side eval/Function code execution | Security risk |
| Payment / premium tier | Out of scope |
| Social follow/friend features | Out of scope |
