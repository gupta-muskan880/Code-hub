# NexQode — Technical Design
> Post Phase-0 architecture. All new phases build on this foundation.

---

## System Architecture

```
Browser (React 19 + Vite 8)
    │
    │  HTTP/same-origin proxy (Vite dev) or direct (prod)
    │  Authorization: Bearer <JWT>
    ▼
Express 5 Server (Node.js)
    ├── Helmet + CORS + MongoSanitize
    ├── Rate limiters: auth(10/15m), ai(30/m), execute(20/m), general(200/15m)
    ├── EXISTING routes:
    │   ├── /auth (signup, login, logout, me)
    │   ├── /problems (CRUD, summary, search)
    │   ├── /execute (run, submit+judge)
    │   ├── /api (submissions, analytics, leaderboard, messages)
    │   ├── /ai (chat, interview, feedback, analyze)
    │   └── /user (bookmarks, notes, solve, badges, stats)
    │
    ├── NEW routes (phased):
    │   ├── /ai/dryrun          — Phase 1
    │   ├── /ai/mistakes        — Phase 1
    │   ├── /user/mistakes      — Phase 1
    │   ├── /revision/*         — Phase 2
    │   ├── /problems/companies — Phase 3
    │   ├── /placement/*        — Phase 3
    │   └── /contests/*         — Phase 4
    │
    ├── MongoDB (Mongoose 9)
    │   ├── EXISTING: User, Problem (extended), Submission, UserData, Message
    │   └── NEW (phased):
    │       ├── RevisionCard    — Phase 2
    │       ├── MistakePattern  — Phase 1
    │       └── Contest         — Phase 4
    │
    └── External Services
        ├── Piston API (code execution — primary, free)
        ├── Judge0/RapidAPI (code execution — optional fallback)
        ├── Gemini 1.5 Flash (AI — primary)
        └── Groq llama-3.3-70b (AI — fallback)
```

---

## New MongoDB Schemas

### MistakePattern (Phase 1)
```js
{
  userId:    String, required, indexed
  pattern:   String, required        // "off-by-one", "null check missed", etc.
  count:     Number, default 1
  problems:  [{ problemId: ObjectId ref Problem, title: String, status: String }]
  lastSeen:  Date
  aiInsight: String                  // AI explanation of the pattern
  timestamps
}
```

### RevisionCard (Phase 2) — SM-2 spaced repetition
```js
{
  userId:         String, required, indexed
  problemId:      ObjectId ref Problem, required
  problemTitle:   String
  problemDifficulty: String
  problemTags:    [String]
  easeFactor:     Number, default 2.5    // SM-2 EF
  interval:       Number, default 1      // days until next review
  repetitions:    Number, default 0
  nextReviewDate: Date, required, indexed
  lastResult:     String enum ['Again','Hard','Good','Easy']
  history: [{
    date:     Date
    result:   String
    interval: Number
  }]
  timestamps
}
```

### Contest (Phase 4)
```js
{
  title:            String, required
  description:      String, default ''
  type:             String enum ['practice','weekly','battle'], default 'practice'
  problems:         [ObjectId ref Problem]
  durationMinutes:  Number, default 90
  startTime:        Date
  endTime:          Date
  status:           String enum ['upcoming','active','ended'], default 'upcoming'
  participants: [{
    userId:     String
    username:   String
    score:      Number, default 0
    solvedIds:  [String]
    joinedAt:   Date
    finishedAt: Date
  }]
  timestamps
}
```

### Problem (Phase 3 — add fields)
```js
// Add to existing Problem schema:
companies: [String]   // ['Google','Amazon','Meta','Microsoft','Apple','Adobe']
pattern:   String     // 'Two Pointers', 'Sliding Window', 'BFS/DFS', etc.
```

### UserData (Phase 3 — add fields)
```js
// Add to existing UserData schema:
placementScore: {
  overall:     Number, default 0
  byTopic:     Map<String, Number>
  lastUpdated: Date
}
```

---

## New Frontend Routes (phased)

| Route | Page | Phase | Protected |
|---|---|---|---|
| `/visualize` | AlgorithmVisualizer | 1 | No |
| `/revision` | SpacedRevision | 2 | Yes |
| `/placement` | PlacementDashboard | 3 | Yes |
| `/contests/:id` | ContestWorkspace | 4 | Yes |
| `/cs-fundamentals` | CSFundamentals | 5 | No |
| `/sql` | SQLPractice | 5 | No |
| `/battle` | CodingBattle | 6 | Yes |

---

## New Backend API Endpoints (phased)

### Phase 1 — AI Tools
```
POST /ai/dryrun
  Body: { code, language, input?, problemTitle? }
  Returns: { steps: [{line, code, variables, note}], finalOutput, summary }
  Auth: optional (aiLimiter)

POST /ai/mistakes
  Body: { userId } — derived from JWT
  Fetches last 50 submissions, sends to AI for pattern analysis
  Returns: { patterns: [{ pattern, count, problems[], insight }] }
  Auth: required (protect)

GET /user/mistakes
  Returns: saved MistakePattern[] for user
  Auth: required (protect)
```

### Phase 2 — Spaced Repetition
```
GET  /revision/due
  Returns: RevisionCard[] with populated problem details where nextReviewDate <= today
  Auth: required (protect)

POST /revision/rate
  Body: { cardId, result: 'Again'|'Hard'|'Good'|'Easy' }
  Applies SM-2 algorithm, updates nextReviewDate
  Auth: required (protect)

POST /revision/enqueue
  Body: { problemId }
  Creates RevisionCard for user. Idempotent (no duplicate cards).
  Auth: required (protect)

GET  /revision/stats
  Returns: { due, upcoming7days, totalCards, dueToday }
  Auth: required (protect)
```

### Phase 3 — Company + Placement
```
GET /problems/companies
  Returns: sorted unique company name array
  Auth: none

GET /problems?company=X
  Adds company filter to existing paginated endpoint
  Auth: none

GET /placement/score
  Computes 0-100 readiness from: solved%, difficulty distribution,
  topic coverage (12 core topics), streak consistency
  Returns: { overall, byTopic, gaps, recommendations }
  Auth: required (protect)
```

### Phase 4 — Contests
```
GET  /contests
  Returns all contests with status (upcoming/active/ended)
  Auth: none

GET  /contests/:id
  Returns contest + problems (description only shown after joining)
  Auth: none

POST /contests/:id/join
  Adds user to participants. Returns contest + problems.
  Auth: required (protect)

POST /contests/:id/submit
  Validates now <= endTime (server-side). Runs judge. Awards score.
  Auth: required (protect)

GET  /contests/:id/leaderboard
  Returns live standings sorted by score then finishedAt
  Auth: none
```

---

## AI Design Principles (enforced across all phases)

1. **All AI calls via backend** — no API key in frontend
2. **Structured output** — `/ai/dryrun` and `/ai/mistakes` return validated JSON
3. **Prompt injection guard** — 6-pattern blocklist on all `/ai/*` routes
4. **Rate limiting** — existing aiLimiter (30/min) covers all new `/ai/*` routes
5. **Fallback chain** — Gemini → Groq → static error; never fails silently with fake data
6. **Context limits** — code truncated to 3KB for review/debug, 10KB for complexity
7. **No fake data** — if AI returns unparseable JSON, return 422 with `unavailable: true`

---

## SM-2 Algorithm (Phase 2)

Standard SM-2 implementation:
```
Again: interval = 1,     EF unchanged
Hard:  interval = max(1, interval * 1.2), EF = max(1.3, EF - 0.15)
Good:  interval = interval * EF,          EF unchanged
Easy:  interval = interval * EF * 1.3,    EF = EF + 0.1

New card: interval=1, EF=2.5, repetitions=0
nextReviewDate = today + interval (days)
```

---

## Visualization Engine Design (Phase 1)

Pure frontend — no new backend routes needed.

```
useVisualizer(algorithm, input) hook
  → generateFrames(algorithm, input): Frame[]
  → { frames, currentFrame, step, play, pause, prev, next, speed, reset }

Frame: { step: number, description: string, state: AlgorithmState }

AlgorithmState variants:
  ArrayState:  { array: [{value, state: 'default'|'comparing'|'pivot'|'sorted'|'found'}], pointers: {name:idx} }
  TreeState:   { nodes: [{id,value,left,right,state}] }
  GraphState:  { nodes: [{id,state}], edges: [{from,to,state}], visited: Set }

Supported algorithms (Phase 1):
  Searching: LinearSearch, BinarySearch
  Sorting:   BubbleSort, SelectionSort, MergeSort, QuickSort
  Patterns:  TwoPointers, SlidingWindow
  Graph:     BFS, DFS
```

---

## Placement Score Formula (Phase 3)

```
score = (
  solvedRatio * 25           // solved / total problems, max 25 pts
  + difficultyScore * 30     // easy=1, medium=2, hard=3 weighted avg, normalized, max 30 pts
  + topicCoverage * 25       // topics with ≥1 solve / 12 core topics, max 25 pts
  + streakScore * 10         // min(streak/30, 1) * 10, max 10 pts
  + consistencyScore * 10    // submissions in last 30 days / 30, max 10 pts
)

Output: 0-100 integer, never interpolated, always from real submission data
```

---

## Security Constraints (non-negotiable across all phases)

1. User code NEVER evaluated with eval(), new Function(), vm.runInThisContext(), or any Node.js exec
2. All execution through Piston or Judge0 (external sandboxed runners)
3. Contest submissions enforce server-side `now <= endTime` validation
4. Company tags assigned by admin-seeded data only — no user-submitted company associations
5. Placement scores from real submission data only — no interpolation
6. Hidden test cases never sent to client (sanitizeProblem enforces this)
7. Reference solutions never sent to client (sanitizeProblem enforces this)
