# NexQode — Phased Implementation Plan

---

## Phase 0 — Critical Bug Fixes & Schema Completion
**Goal:** Fix known bugs and gaps before building anything new.  
**Complexity:** Low  
**Requires Approval Before:** Phase 1  
**Estimated effort:** 2–3 hours

### Tasks

#### 0.1 Extend Problem schema (Backend)
- Add `testCases[]`, `examples[]`, `constraints[]`, `hints[]`, `editorial`, `companies[]`, `pattern`, `similarProblems[]` fields to `models/Problem.js`
- Migrate seed data to formal schema fields
- **Acceptance:** `GET /api/problems/:id` returns populated `testCases`, `examples`, `constraints` for seeded problems

#### 0.2 Fix interview feedback — replace hardcoded scores (Frontend + Backend)
- Add `POST /ai/feedback` endpoint that takes `{ conversation: [], code, language, problemTitle }` and returns structured scores via AI
- Replace static score object in `Interview.jsx` `endInterview()` with API call to `/ai/feedback`
- **Acceptance:** Ending an interview session triggers a real AI call and returns a score object where values vary based on the actual conversation

#### 0.3 Fix leaderboard rank in analytics (Backend)
- In `GET /api/analytics`, compute `leaderboardRank` by counting users with more solved problems than the current user
- **Acceptance:** Analytics KPI "Leaderboard Rank" shows an actual number, not `—`

#### 0.4 Fix acceptance rate — replace hardcoded 82.5% (Backend)
- Compute `accuracyRate` from `Submission.countDocuments({ userId, status: 'Accepted' }) / total submissions`
- **Acceptance:** `GET /api/analytics` returns a computed percentage, not `'82.5%'`

#### 0.5 Wire Discussion component into ProblemDetail (Frontend)
- Import `Discussion.jsx` in `ProblemDetail.jsx`
- Replace the "coming soon" placeholder in the Discussion tab with `<Discussion problemId={id} />`
- **Acceptance:** Users can post and see messages on any problem page

#### 0.6 Add mode selector to AIChatbot (Frontend)
- Add a compact mode pill row in AIChatbot (Hint / Review / Debug / Complexity)
- Send selected `mode` and `userCode` (from localStorage key) to `/ai/chat`
- **Acceptance:** Selecting "Review" in the chatbot sends current editor code with `mode: 'review'`

#### 0.7 Add "AI Review" button to ProblemDetail toolbar (Frontend)
- Add a button in the editor toolbar that calls `/ai/chat` with `mode: 'review'` and the current code
- Display result in a panel below the editor
- **Acceptance:** Clicking "AI Review" returns code feedback without leaving the problem page

#### 0.8 Fix JWT expiry to respect env var (Backend)
- In `auth.js` `generateToken()`, use `process.env.JWT_EXPIRES_IN || '24h'`
- **Acceptance:** Setting `JWT_EXPIRES_IN=7d` in `.env` changes token expiry

---

## Phase 1 — AI Code Review, Debugger & Dry Run
**Goal:** Complete the partially-implemented AI code tools and add step-by-step dry run.  
**Dependencies:** Phase 0 complete  
**Complexity:** Medium  
**APIs needed:** Existing `/ai/chat` (extend modes), new `POST /ai/dryrun`

### Tasks

#### 1.1 Add Dry Run AI endpoint (Backend)
- `POST /ai/dryrun` — takes `{ code, language, input, problemTitle }`, returns structured JSON:
  ```json
  {
    "steps": [
      { "line": 3, "code": "const seen = new Map()", "variables": {"seen": "{}"}, "note": "Initialize hash map" },
      ...
    ],
    "finalOutput": "[0, 1]",
    "summary": "O(n) pass through array..."
  }
  ```
- Use Gemini with `response_mime_type: application/json` where available
- Max 100 steps to prevent runaway output
- **Acceptance:** `POST /ai/dryrun` with a valid Two Sum solution returns a steps array

#### 1.2 Dry Run panel in ProblemDetail (Frontend)
- New "Dry Run" tab in the bottom panel alongside Test Cases, Custom Input, Output
- Shows step-through table: Line | Code | Variables | Note
- Step forward/back controls (prev/next)
- Variable state shown as formatted JSON
- **Acceptance:** Clicking "Dry Run" steps through a submitted JavaScript solution line by line

#### 1.3 AI Mistake Memory — backend (Backend)
- `POST /ai/mistakes` — takes `{ userId }`, queries last 50 `Submission` records for the user, sends to AI for pattern analysis
- Returns `{ patterns: [{ pattern: string, count: number, problemIds: [], insight: string }] }`
- Saves to `MistakePattern` collection
- `GET /user/mistakes` — returns saved mistake patterns for user
- **Acceptance:** After 5+ submissions with Wrong Answer, calling `/ai/mistakes` returns at least one identified pattern

#### 1.4 Mistake Memory display (Frontend)
- New "Mistake Patterns" card in Dashboard
- Shows top 3 recurring mistake patterns with AI insight
- Links to relevant problems for targeted practice
- **Acceptance:** Dashboard shows a "Recurring Mistakes" section when the user has ≥5 submissions

---

## Phase 2 — Spaced Repetition Revision System
**Goal:** Build a personalized SM-2 spaced-repetition queue.  
**Dependencies:** Phase 0 complete  
**Complexity:** Medium  
**New model:** `RevisionCard`

### Tasks

#### 2.1 RevisionCard model (Backend)
- Create `models/RevisionCard.js` with SM-2 fields: `userId`, `problemId`, `easeFactor`, `interval`, `repetitions`, `nextReviewDate`, `lastResult`, `history[]`
- **Acceptance:** Model validates and saves correctly

#### 2.2 Revision API endpoints (Backend)
- `GET /revision/due` — returns problems where `nextReviewDate <= today` for the user (populated with problem title/difficulty/tags)
- `POST /revision/rate` — takes `{ cardId, result: 'Again'|'Hard'|'Good'|'Easy' }`, applies SM-2 algorithm, updates `nextReviewDate` and `easeFactor`
- `POST /revision/enqueue` — takes `{ problemId }`, creates a RevisionCard for the user
- `GET /revision/stats` — returns `{ due: n, upcoming7days: n, totalCards: n }`
- Auto-enqueue: when a submission is `Wrong Answer` or `Time Limit Exceeded`, auto-add to revision queue
- **Acceptance:** Rating a card "Again" keeps interval at 1 day; "Easy" doubles the interval

#### 2.3 Revision page (Frontend)
- New route `/revision`
- Shows today's review queue with problem cards
- Rating buttons: Again (red) / Hard (orange) / Good (teal) / Easy (green)
- Progress bar showing cards remaining today
- Empty state: "You're all caught up for today!"
- **Acceptance:** Completing all due cards shows the empty state

#### 2.4 Revision entry points (Frontend)
- After submitting a Wrong Answer: show "Added to revision queue" toast
- Dashboard: "Due for Review" count badge on a new card linking to `/revision`
- Problems page: bookmark icon shows a "review scheduled" indicator if problem is in queue
- **Acceptance:** A wrong answer submission adds the card and shows a toast

---

## Phase 3 — Company-Wise Prep & Placement Dashboard
**Goal:** Company-tagged problems and a placement readiness score.  
**Dependencies:** Phase 0 (Problem schema extension)  
**Complexity:** Medium

### Tasks

#### 3.1 Seed company tags into problems (Backend)
- Add `companies[]` field data to seed problems (based on publicly known interview problem categories, not scraped/unauthorized content)
- Companies: Google, Amazon, Microsoft, Meta, Apple, Adobe, Flipkart, Infosys, TCS, Wipro
- Source: Assign companies based on problem category and difficulty patterns from public domain knowledge — not copied from LeetCode premium or any paid source
- **Acceptance:** `GET /problems?company=Google` returns problems tagged with Google

#### 3.2 Company filter in Problems page (Frontend)
- Add "Company" filter row in Problems.jsx (similar to existing topic tag row)
- `GET /problems/companies` to fetch unique company list
- URL-synced: `?company=Amazon`
- **Acceptance:** Selecting a company filter reduces the problem list correctly

#### 3.3 Company prep page (Frontend)
- New section in Roadmaps or standalone route `/roadmaps?tab=companies`
- Grid of company cards (logo-less — just name + color initial, no unauthorized brand assets)
- Each card shows: problem count, difficulty breakdown, avg solved %
- **Acceptance:** Clicking a company card navigates to filtered problem list

#### 3.4 Placement readiness score (Backend)
- `GET /placement/score` — computes a placement readiness score (0–100) based on:
  - Total solved % of repository
  - Difficulty distribution (more Hard = higher score)
  - Topic coverage (solved at least 1 problem in each of 12 core topics)
  - Streak consistency
  - No fake company match — just overall readiness metric
- `GET /placement/gaps` — returns topics where user has solved 0 problems
- **Acceptance:** A user who has solved 0 problems gets score 0; a user who has solved 50+ medium/hard problems covering 10+ topics scores above 70

#### 3.5 Placement Dashboard page (Frontend)
- New route `/placement`
- Circular progress meter (0–100 readiness score)
- Topic coverage heatmap: 12 topics × solved/total bar
- "Gap Analysis" list: topics with 0 solved, links to filtered problems
- **Acceptance:** Page loads and shows a 0 score for a new user

---

## Phase 4 — Timed Assessment Simulator
**Goal:** Functional timed coding contests.  
**Dependencies:** Phases 0, 3  
**Complexity:** High  
**New model:** `Contest`

### Tasks

#### 4.1 Contest model (Backend)
- `models/Contest.js` with `title`, `type`, `problems[]`, `startTime`, `endTime`, `durationMinutes`, `participants[]`, `status`
- **Acceptance:** Model saves and queries correctly

#### 4.2 Contest seed data (Backend)
- Add 3 practice contests to seed: "Arrays Blitz" (3 easy/medium problems, 60 min), "Graph Sprint" (3 medium/hard, 90 min), "DP Challenge" (3 hard, 120 min)
- **Acceptance:** `GET /contests` returns 3 practice contests

#### 4.3 Contest API (Backend)
- `GET /contests` — list all with status
- `GET /contests/:id` — contest + problems (descriptions only shown after joining)
- `POST /contests/:id/join` — adds user to participants, records `joinedAt`
- `POST /contests/:id/submit` — validates that `now <= endTime`; runs judge; awards partial score per problem
- `GET /contests/:id/leaderboard` — returns live standings sorted by score, then finishedAt
- **Acceptance:** Submitting after `endTime` returns HTTP 403

#### 4.4 Contest list page (Frontend)
- Replace static Contests.jsx with real data from `GET /contests`
- Status badges: Upcoming / Active / Ended
- Each contest card: title, duration, problem count, difficulty range, participant count
- **Acceptance:** 3 practice contests display correctly

#### 4.5 Contest workspace (Frontend)
- Route `/contests/:id`
- Server-synced countdown timer (derives remaining time from `endTime - now`, not client-managed)
- Problem switcher (numbered tabs like A, B, C)
- Monaco editor with language selector
- Submit locked after `endTime` (server enforces independently)
- Live leaderboard sidebar (polls `GET /contests/:id/leaderboard` every 30s)
- **Acceptance:** Timer reaches 0 and disables the Submit button

---

## Phase 5 — Algorithm Visualization
**Goal:** Visual, step-by-step algorithm animations.  
**Dependencies:** None (pure frontend)  
**Complexity:** High  
**No new backend routes needed**

### Tasks

#### 5.1 Visualizer engine (Frontend)
- Build a generic `useVisualizer(algorithm, input)` hook that generates animation frames
- Each frame: `{ step: number, description: string, state: object }`
- Support algorithms:
  - Linear Search, Binary Search
  - Bubble Sort, Selection Sort, Merge Sort, Quick Sort
  - BFS, DFS (on adjacency list graph)
  - Two Pointers, Sliding Window
- **Acceptance:** Binary Search on `[1,3,5,7,9]` with target `7` generates correct frames

#### 5.2 Array visualizer component (Frontend)
- `ArrayVisualizer` component: renders colored bars/cells
- Cell states: default, comparing (amber), pivot (purple), sorted (emerald)
- Prev / Next / Play / Pause / Speed controls
- Input: custom array and target value
- **Acceptance:** Merge Sort visualization shows correct merge steps

#### 5.3 Tree visualizer component (Frontend)
- `TreeVisualizer` component: SVG-based binary tree
- Node states: default, visiting (amber), found (emerald), visited (slate)
- **Acceptance:** BFS traversal highlights nodes in correct order

#### 5.4 Visualizer page (Frontend)
- Route `/visualize`
- Algorithm selector (grouped: Searching, Sorting, Graph, Patterns)
- Input panel with custom data
- Visualization canvas
- Step description text
- Link from TopicExplorer cards to relevant algorithm visualizations
- **Acceptance:** Page is accessible and renders without errors on all screen sizes

---

## Phase 6 — CS Fundamentals & SQL Practice
**Goal:** Broaden beyond DSA into full placement preparation.  
**Dependencies:** Phase 0  
**Complexity:** High

### Tasks

#### 6.1 CS Fundamentals data (Backend)
- Add `type: 'cs-theory'` to Problem model (or separate `CSQuestion` model)
- Seed 30+ questions across: Operating Systems (10), Computer Networks (10), DBMS (10), System Design concepts (5)
- Questions are original content — no reproduction of copyrighted material
- Format: title, question text, options (MCQ), correctAnswer, explanation, topic
- **Acceptance:** `GET /problems?type=cs-theory&topic=OS` returns OS questions

#### 6.2 SQL runner (Backend)
- `POST /api/sql/run` — takes `{ query, problemId }`, runs against in-memory SQLite (via `better-sqlite3`)
- SQL problems have an embedded schema definition (CREATE TABLE statements) that runs first
- Output: `{ columns: [], rows: [], error: null }`
- Security: allowlist of SQL commands (SELECT only for most problems; no DROP/CREATE/INSERT in user queries)
- **Acceptance:** A SELECT query on a seeded table returns correct rows

#### 6.3 CS Fundamentals page (Frontend)
- Route `/cs-fundamentals`
- Tab navigation: OS / Networks / DBMS / System Design / Behavioral
- MCQ card UI with submit + explanation reveal
- Progress: X of Y questions answered correctly per topic
- **Acceptance:** Answering an MCQ shows the correct answer and explanation

#### 6.4 SQL Practice page (Frontend)
- Route `/sql`
- Split view: problem description (left) + SQL editor (right, Monaco with SQL syntax)
- Run query button → renders result table
- Expected output comparison
- **Acceptance:** Correct SQL query shows "Accepted" state

---

## Phase 7 — Real-Time Coding Battle
**Goal:** Head-to-head real-time problem solving.  
**Dependencies:** Phases 0, 4  
**Complexity:** Very High  
**Requires:** WebSocket (Socket.io)

### Tasks

#### 7.1 WebSocket server (Backend)
- Add `socket.io` to Express server
- Events: `battle:create`, `battle:join`, `battle:start`, `battle:submit`, `battle:end`
- Room-based: each battle is a room with 2 participants
- Server-authoritative timer and score
- **Acceptance:** Two clients in the same room see each other's status updates in <1s

#### 7.2 Battle API (Backend)
- `POST /battles/create` — creates a battle room with a random Medium problem
- `POST /battles/join/:code` — joins with invite code
- `POST /battles/submit` — judged submission, emits result to both participants
- `GET /battles/history` — user's past battles
- **Acceptance:** A battle ends correctly when one user submits an Accepted solution

#### 7.3 Battle UI (Frontend)
- Route `/battle`
- Lobby: Create Battle / Join with code
- Battle workspace: dual-pane showing your editor and opponent's status (typing indicator, test results)
- Real-time opponent progress (number of tests passing)
- **Acceptance:** When one player submits AC, both players see the "Winner" announcement

---

## Implementation Priority (Recommended order)

```
Phase 0  → Fix bugs first          (prerequisites for everything)
Phase 1  → AI Review + Dry Run     (high value, low risk)
Phase 2  → Spaced Repetition       (high retention value, self-contained)
Phase 3  → Company + Placement     (placement-prep positioning)
Phase 4  → Timed Contests          (engagement + retention)
Phase 5  → Algorithm Visualization (learning depth)
Phase 6  → CS Fundamentals + SQL   (placement completeness)
Phase 7  → Real-time Battle        (viral / social, complex)
```

---

## Acceptance Criteria Summary

Each phase is considered complete when:
1. All listed tasks are implemented
2. The backend compiles and starts without errors (`npm run dev`)
3. The frontend builds without errors (`npm run build`)
4. Each acceptance criterion listed per task passes manually
5. No existing features are broken (run smoke tests: login, solve a problem, view dashboard)

---

## What Will NOT Be Built

| Excluded Feature | Reason |
|---|---|
| Scraping LeetCode/GFG problem content | Unauthorized reproduction |
| Company interview statistics | No verified data source |
| AI-generated "sample company questions" | Cannot verify accuracy |
| Browser-based code execution (eval/Function) | Security risk |
| User-uploaded problem test cases visible to others | Privacy/data quality |
| Social features (follow, friend) | Out of scope |
| Payment / premium tier | Out of scope |
