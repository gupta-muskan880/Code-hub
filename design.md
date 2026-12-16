# NexQode — Technical Design

---

## Architecture Overview

```
Browser (React 19 + Vite)
    │
    │  HTTP (same-origin, JWT Bearer)
    ▼
Express 5 Server (Node.js)
    ├── Helmet + CORS + MongoSanitize + Rate Limiters
    ├── routes/auth.js          — JWT auth
    ├── routes/problems.js      — Problem CRUD
    ├── routes/execute.js       — Code submission + judging
    ├── routes/api.js           — Submissions, analytics, leaderboard, messages
    ├── routes/ai.js            — AI chat, interview, analyze
    ├── routes/user.js          — Bookmarks, notes, stats, badges
    └── NEW routes (phased)
         ├── routes/revision.js     — Spaced repetition
         ├── routes/assessment.js   — Timed contests
         └── routes/placement.js    — Placement readiness
    │
    ├── MongoDB (Mongoose)
    │    ├── User              — credentials, role
    │    ├── Problem           — DSA problems + test cases (extended)
    │    ├── Submission        — code runs + results
    │    ├── UserData          — progress, bookmarks, badges, notes
    │    ├── Message           — discussion
    │    └── NEW models (phased)
    │         ├── RevisionCard      — spaced repetition schedule
    │         ├── Contest           — timed assessment sessions
    │         └── MistakePattern    — AI mistake memory
    │
    └── External Services
         ├── Piston API (code execution — primary)
         ├── Judge0 / RapidAPI (code execution — fallback)
         ├── Gemini 1.5 Flash (AI — primary)
         └── Groq llama-3.3-70b (AI — fallback)
```

---

## New MongoDB Schemas

### Problem (Extended)
Add missing fields to existing schema:
```js
testCases: [{
  input: String,
  expectedOutput: String,
  isHidden: { type: Boolean, default: false }
}]
examples: [{
  input: String,
  output: String,
  explanation: String
}]
constraints: [String]
hints: [String]           // array replaces single 'hint' field
editorial: String
companies: [String]       // e.g. ['Google', 'Amazon', 'Meta']
pattern: String           // e.g. 'Two Pointers', 'Sliding Window'
similarProblems: [{ type: ObjectId, ref: 'Problem' }]
```

### RevisionCard (new)
```js
userId: String, required, indexed
problemId: ObjectId ref Problem, required
easeFactor: Number, default 2.5         // SM-2 algorithm
interval: Number, default 1             // days until next review
repetitions: Number, default 0
nextReviewDate: Date, required, indexed // query by date
lastResult: String enum ['Again','Hard','Good','Easy']
history: [{ date: Date, result: String, interval: Number }]
timestamps
```

### MistakePattern (new)
```js
userId: String, required, indexed
pattern: String, required              // e.g. 'off-by-one', 'null check'
count: Number, default 1
problemIds: [ObjectId ref Problem]     // which problems triggered this
lastSeen: Date
aiInsight: String                      // AI-generated explanation
timestamps
```

### Contest (new)
```js
title: String, required
type: String enum ['weekly','practice','battle'], default 'practice'
problems: [ObjectId ref Problem]
startTime: Date
endTime: Date
durationMinutes: Number, default 90
participants: [{ userId: String, score: Number, finishedAt: Date }]
status: String enum ['upcoming','active','ended'], default 'upcoming'
timestamps
```

### UserData (Extended)
Add to existing schema:
```js
revisionQueue: [ObjectId ref RevisionCard]  // convenience index
contestsEntered: [ObjectId ref Contest]
placementScore: {
  overall: Number,
  byTopic: { type: Map, of: Number },
  lastUpdated: Date
}
mistakePatterns: [ObjectId ref MistakePattern]
```

---

## New API Endpoints (phased)

### Phase 1 — Schema Fixes & Bug Fixes
```
(no new routes, all fixes to existing routes/schemas)
```

### Phase 2 — AI Code Review & Dry Run
```
POST /ai/review          — AI code review (uses existing /ai/chat review mode)
POST /ai/dryrun          — Step-by-step variable trace
POST /ai/mistakes        — Analyze submission history for patterns
GET  /user/mistakes      — Fetch user's mistake patterns
```

### Phase 3 — Spaced Repetition
```
GET  /revision/due       — Problems due for review today
POST /revision/rate      — Submit SM-2 rating (Again/Hard/Good/Easy)
POST /revision/enqueue   — Add a problem to revision queue
GET  /revision/stats     — Queue size, upcoming reviews
```

### Phase 4 — Company + Placement
```
GET  /problems/companies     — List all unique company tags
GET  /problems?company=X     — Filter problems by company
GET  /placement/score        — Compute placement readiness score
GET  /placement/gaps         — Topic areas below threshold
```

### Phase 5 — Contests
```
GET  /contests               — List contests (upcoming / active / ended)
GET  /contests/:id           — Contest details + problems
POST /contests/:id/join      — Join a contest
POST /contests/:id/submit    — Submit during contest (timed window enforcement)
GET  /contests/:id/leaderboard — Live contest standings
```

### Phase 6 — Algorithm Visualization
```
GET  /api/visualize/algorithms   — List visualizable algorithms
(visualization is entirely frontend — no new backend routes needed)
```

---

## Frontend New Routes (phased)

```
/revision              → SpacedRevision page (Phase 3)
/placement             → PlacementDashboard page (Phase 4)
/contests/:id          → ContestWorkspace page (Phase 5)
/visualize             → AlgorithmVisualizer page (Phase 6)
/cs-fundamentals       → CSFundamentals page (Phase 7)
/sql                   → SQLPractice page (Phase 7)
```

---

## AI Design Principles

1. **All AI calls go through backend** — never expose keys to browser
2. **Structured output via JSON mode** — `/ai/analyze` already returns JSON; dry run and mistake analysis will also return structured JSON
3. **Prompt injection protection** — existing 6-pattern blocklist, extend for new endpoints
4. **Rate limiting** — existing `aiLimiter` (30/min) applies to all `/ai/*` routes
5. **Fallback chain** — Gemini → Groq → static error message; always degrades gracefully
6. **Context size management** — truncate code to 3KB for review/debug, 10KB for complexity; truncate conversation history to last 12 turns for interview

---

## Security Constraints (non-negotiable)

1. User code is NEVER evaluated with `eval()`, `new Function()`, `vm.runInThisContext()`, or any server-side Node.js execution
2. All code execution routes through Piston or Judge0 (external sandboxed runners)
3. Code submissions are size-limited (50KB), language-whitelisted, and rate-limited
4. Contest submissions enforce server-side time window validation — client-side timer is display-only
5. Company tags on problems come only from seed data maintained by admins — no user-submitted company associations
6. Placement scores are computed from real user submission data only — no interpolation or estimation

---

## Design System Constraints

All new UI components must use:
- Background: `#0B1017` (`var(--nq-bg)`)
- Card background: `#111923` (`var(--nq-card)`)
- Primary accent: `#22D3EE`
- Text colors: `var(--nq-text)`, `var(--nq-text-secondary)`, `var(--nq-text-muted)`
- Border: `var(--nq-border)` = `#263342`
- Font families: Inter / Plus Jakarta Sans (UI), JetBrains Mono (code)
- Lucide React icons only (no emojis in UI)
- Support both dark and light themes via CSS custom properties
- Tailwind classes via the existing `nq-*` color aliases
