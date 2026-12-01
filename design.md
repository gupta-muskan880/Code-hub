# NexQode — Technical Design Document (Phase 0)

> All decisions grounded in the actual codebase read during Phase 0 exploration.
> Existing patterns: Express routers in `backend/routes/`, Mongoose models in `backend/models/`,
> JWT via `backend/middleware/auth.js`, Groq via `groq-sdk`, zod validation on every route,
> React pages in `frontend/src/pages/`, Tailwind + lucide-react for UI.

---

## ASCII Architecture Diagram

```
Browser (React 19 + Vite)
│
├── React Router v7 (/problems, /sql, /visualizer, /profile, /interview, /mistakes, /internships)
│
├── Pages / Components (Tailwind CSS, lucide-react, recharts)
│   ├── Monaco Editor (@monaco-editor/react)  — existing, reused for SQL + Interview
│   ├── AIChatbot (floating widget)           — existing, extended for mistake hints
│   └── New: Visualizer (SVG/Canvas), Kanban (drag-and-drop), SQL editor, Profile
│
├── Axios (http://localhost:5000)
│
Express.js (Node.js)
├── helmet + CORS + express-rate-limit         — existing global middleware
├── protect middleware (JWT)                   — existing, reused on all new routes
│
├── Routes
│   ├── /api/profile/*                         — NEW: Phase 1
│   ├── /api/sql/*                             — NEW: Phase 4
│   ├── /api/visualizer/*                      — NEW: Phase 3 (save/load only)
│   ├── /ai/interview (upgraded)               — MODIFIED: Phase 6
│   ├── /api/mistakes/*                        — NEW: Phase 5
│   └── /api/internships/*                     — NEW: Phase 2
│
├── Services
│   ├── execution.js (Wandbox)                 — existing, unchanged
│   ├── platformSync.js                        — NEW: Phase 1 (GitHub + Codeforces calls)
│   └── sqlSandbox.js                          — NEW: Phase 4 (better-sqlite3)
│
└── MongoDB (via Mongoose)
    ├── Existing: User, Problem, UserData, Submission, RevisionSchedule, Message
    └── New: ConnectedProfile, CodingStatsSnapshot, SQLProblem, SQLTestCase, SQLSubmission,
              VisualizerProgress, SavedVisualization, InterviewSession, InterviewMessage,
              InterviewEvaluation, MistakeRecord, InternshipListing, InternshipApplication

External APIs
├── Wandbox (code execution — existing)
├── Groq API (AI — existing, extended)
├── GitHub REST API v3 (Phase 1)
├── Codeforces Public API (Phase 1)
├── Remotive API (Phase 2)
└── Adzuna API (Phase 2)
```

---

## Feature 1: Universal Coding Profile

### 1.1 New MongoDB Schemas

```
ConnectedProfile {
  userId:      ObjectId (ref: User, required, indexed)
  platform:    String (enum: ['leetcode','gfg','hackerrank','codechef','codeforces','github'], required)
  username:    String (required, max: 100)
  profileUrl:  String (max: 500) — stored for display only; never passed to fetch
  isPublic:    Boolean (default: false)
  lastSynced:  Date
  createdAt:   Date
  updatedAt:   Date
  indexes: compound { userId, platform } unique
}

CodingStatsSnapshot {
  userId:          ObjectId (ref: User, required, indexed)
  platform:        String (enum: same as ConnectedProfile, required)
  totalSolved:     Number (default: 0)
  easySolved:      Number (default: 0)
  mediumSolved:    Number (default: 0)
  hardSolved:      Number (default: 0)
  rating:          Number (nullable — only Codeforces/CodeChef)
  rank:            String (nullable)
  contestsEntered: Number (default: 0)
  githubRepos:     Number (nullable)
  githubStars:     Number (nullable)
  contributions:   Number (nullable — GitHub only, last year)
  activityData:    Mixed (nullable — sparse object: {date: count} for heatmap, max 365 entries)
  snapshotDate:    Date (required, default: now)
  source:          String (enum: ['api','manual'], required)
    — 'api' = fetched from GitHub/Codeforces
    — 'manual' = user-entered (LeetCode, GFG, HackerRank, CodeChef)
  indexes: { userId, platform, snapshotDate }
}
```

### 1.2 New API Endpoints

```
GET  /api/profile/me          — JWT: yes — rate: 60/min — no body
  Response: { profiles: [ConnectedProfile], latestSnapshots: [CodingStatsSnapshot] }

POST /api/profile/connect     — JWT: yes — rate: 10/min
  Body: { platform: string, username: string, profileUrl?: string, isPublic?: boolean }
  Response: { profile: ConnectedProfile }

PUT  /api/profile/:platform   — JWT: yes — rate: 10/min
  Body: { username?: string, profileUrl?: string, isPublic?: boolean }
  Response: { profile: ConnectedProfile }

DELETE /api/profile/:platform — JWT: yes — rate: 10/min — no body
  Response: { success: true }

POST /api/profile/sync/:platform — JWT: yes — rate: 5/min (tighter — hits external APIs)
  No body; triggers background fetch for github/codeforces; for manual platforms, returns 400
  Response: { snapshot: CodingStatsSnapshot }

POST /api/profile/manual-stats/:platform — JWT: yes — rate: 10/min
  Body: { totalSolved?, easySolved?, mediumSolved?, hardSolved?, rating?, rank?, contestsEntered? }
  Response: { snapshot: CodingStatsSnapshot }

GET  /api/profile/public/:userId — JWT: no — rate: 30/min
  Returns public profiles only (isPublic: true)
  Response: { profiles: [...], snapshots: [...] }
```

### 1.3 Frontend Routes + Pages + Components

New routes to add to `App.jsx`:
```
/profile              — CodingProfile page (protected)
/profile/:userId      — PublicProfile page (unprotected)
```

New files:
```
frontend/src/pages/CodingProfile.jsx
frontend/src/pages/PublicProfile.jsx
frontend/src/components/profile/PlatformCard.jsx
frontend/src/components/profile/StatsHeatmap.jsx
frontend/src/components/profile/PlatformComparison.jsx
frontend/src/components/profile/GitHubStats.jsx
```

### 1.4 External Dependencies

Backend (new):
- `axios@^1.x` — already in frontend; needs `npm install axios` in backend for server-side API calls
- `node-cron@^3.x` — optional scheduled background sync (Phase 1 can skip; manual sync is sufficient for MVP)

Frontend (new): None — recharts already installed for heatmap; no new packages needed.

### 1.5 Reuses Existing Code

- `backend/middleware/auth.js` — JWT protect on all profile routes
- `backend/models/User.js` — userId reference
- Groq (no AI usage in Phase 1 — purely REST API data)
- `frontend/src/context/AuthContext.jsx` — token for Axios headers
- recharts — heatmap and comparison chart

### 1.6 Security Considerations

- SSRF protection: `platformSync.js` service only calls hardcoded URLs (`api.github.com`, `codeforces.com/api`). The `profileUrl` field stored in `ConnectedProfile` is for display only and is never passed to `fetch` or `axios`.
- Username sanitization: strip whitespace and URL-encode before passing to external APIs; validate regex `^[a-zA-Z0-9_.-]+$` server-side.
- Manual stats are stored with `source: 'manual'` and displayed with a "User-reported" label.
- Public profile opt-in: `isPublic` defaults to `false`; profile URL never shared without explicit user action.

---

## Feature 2: Internship Hub + Application Tracker

### 2.1 New MongoDB Schemas

```
InternshipListing {
  externalId:    String (required, unique — from API source)
  source:        String (enum: ['remotive','adzuna','nexqode'], required)
  title:         String (required)
  company:       String (required)
  location:      String
  type:          String (enum: ['remote','hybrid','onsite'], default: 'remote')
  category:      String (enum: ['software','data','ml','design','product','marketing',
                               'finance','operations','content','hr','other'])
  url:           String (required) — original listing URL; opened in new tab only
  description:   String (max: 5000)
  postedAt:      Date
  expiresAt:     Date (nullable)
  isExpired:     Boolean (default: false)
  salaryRange:   String (nullable)
  tags:          [String]
  cachedAt:      Date (required, default: now)
  indexes: { source, externalId } unique; { category, isExpired }; { cachedAt }
}

InternshipApplication {
  userId:          ObjectId (ref: User, required, indexed)
  listingId:       ObjectId (ref: InternshipListing, nullable — may be from external URL)
  companyName:     String (required)
  role:            String (required)
  applicationUrl:  String
  stage:           String (enum: ['wishlist','applied','online_assessment','interview_1',
                                  'interview_2','offer','rejected','withdrawn'], default: 'wishlist')
  appliedAt:       Date
  deadlineAt:      Date
  notes:           String (max: 2000)
  salary:          String
  createdAt:       Date
  updatedAt:       Date
  indexes: { userId, stage }; { userId, deadlineAt }
}
```

### 2.2 New API Endpoints

```
GET  /api/internships          — JWT: no — rate: 30/min
  Query: ?category=&search=&type=&page=&limit=20
  Response: { listings: [...], total, page }

POST /api/internships/refresh  — JWT: yes (admin) — rate: 2/min — triggers Remotive+Adzuna fetch
  Response: { fetched: number, cached: number }

GET  /api/applications         — JWT: yes — rate: 60/min
  Response: { applications: [...grouped by stage...] }

POST /api/applications         — JWT: yes — rate: 20/min
  Body: { companyName, role, applicationUrl?, stage?, appliedAt?, deadlineAt?, notes?, salary?, listingId? }
  Response: { application: InternshipApplication }

PUT  /api/applications/:id     — JWT: yes — rate: 20/min
  Body: partial InternshipApplication fields
  Response: { application: InternshipApplication }

DELETE /api/applications/:id   — JWT: yes — rate: 20/min
  Response: { success: true }

PATCH /api/applications/:id/stage — JWT: yes — rate: 30/min
  Body: { stage: string }
  Response: { application: InternshipApplication }
```

### 2.3 Frontend Routes + Pages + Components

New routes to add to `App.jsx`:
```
/internships          — InternshipHub page (unprotected)
/tracker              — ApplicationTracker Kanban page (protected)
```

New files:
```
frontend/src/pages/InternshipHub.jsx
frontend/src/pages/ApplicationTracker.jsx
frontend/src/components/internships/ListingCard.jsx
frontend/src/components/internships/KanbanBoard.jsx
frontend/src/components/internships/KanbanColumn.jsx
frontend/src/components/internships/ApplicationCard.jsx
frontend/src/components/internships/ApplicationModal.jsx
frontend/src/components/internships/DeadlineAlert.jsx
```

### 2.4 External Dependencies

Backend (new): None beyond existing. HTTP calls to Remotive/Adzuna use built-in `https` (same as Wandbox in execution.js) or `axios` after it's installed in backend for Phase 1.

Frontend (new):
- `@hello-pangea/dnd@^16.x` — maintained MIT fork of react-beautiful-dnd; Kanban drag-and-drop

### 2.5 Reuses Existing Code

- `backend/middleware/auth.js` — JWT protect
- `backend/models/User.js` — userId ref
- Navbar Bell icon — extend to show deadline notification count

### 2.6 Security Considerations

- All listing URLs opened in `target="_blank" rel="noopener noreferrer"` only.
- Remotive/Adzuna calls are server-side; no user-supplied URLs are passed to external fetch.
- Application ownership enforced: every PUT/DELETE/PATCH checks `application.userId === req.user.id`.
- Admin-only `/api/internships/refresh` to prevent abuse of external API quota.
- Adzuna credentials stay in `.env`; never sent to frontend.

---

## Feature 3: Interactive Code Visualizer

> **PURELY FRONTEND — no backend code execution. A deterministic JS trace engine runs entirely in the browser. No user code is executed on the server.**

### 3.1 New MongoDB Schemas

```
VisualizerProgress {
  userId:      ObjectId (ref: User, required, indexed)
  algorithm:   String (enum: 18 algorithm keys, required)
  viewedAt:    Date (required, default: now)
  stepReached: Number (default: 0) — furthest step reached
  indexes: { userId, algorithm } unique
}

SavedVisualization {
  userId:      ObjectId (ref: User, required, indexed)
  algorithm:   String (required)
  inputData:   String (max: 500) — custom input string
  savedAt:     Date (default: now)
  label:       String (max: 100) — user-given name
  indexes: { userId, savedAt }
}
```

### 3.2 New API Endpoints

Minimal backend — only for saving/loading user progress:
```
GET  /api/visualizer/progress     — JWT: yes — rate: 60/min
  Response: { progress: [VisualizerProgress] }

POST /api/visualizer/progress     — JWT: yes — rate: 30/min
  Body: { algorithm: string, stepReached: number }
  Response: { progress: VisualizerProgress }

GET  /api/visualizer/saved        — JWT: yes — rate: 60/min
  Response: { saved: [SavedVisualization] }

POST /api/visualizer/saved        — JWT: yes — rate: 10/min
  Body: { algorithm, inputData, label }
  Response: { saved: SavedVisualization }

DELETE /api/visualizer/saved/:id  — JWT: yes — rate: 10/min
  Response: { success: true }
```

### 3.3 Frontend Routes + Pages + Components

New routes to add to `App.jsx`:
```
/visualizer           — Visualizer page (unprotected — view only; save requires login)
/visualizer/:algo     — Specific algorithm visualization
```

New files:
```
frontend/src/pages/Visualizer.jsx
frontend/src/pages/VisualizerDetail.jsx
frontend/src/components/visualizer/VisualizerControls.jsx
frontend/src/components/visualizer/ArrayVisualizer.jsx
frontend/src/components/visualizer/GraphVisualizer.jsx
frontend/src/components/visualizer/TreeVisualizer.jsx
frontend/src/components/visualizer/StackQueueVisualizer.jsx
frontend/src/components/visualizer/DPTableVisualizer.jsx
frontend/src/components/visualizer/RecursionTree.jsx
frontend/src/components/visualizer/VariableTracker.jsx
frontend/src/engines/bubbleSort.js
frontend/src/engines/selectionSort.js
frontend/src/engines/insertionSort.js
frontend/src/engines/mergeSort.js
frontend/src/engines/quickSort.js
frontend/src/engines/linearSearch.js
frontend/src/engines/binarySearch.js
frontend/src/engines/stackQueue.js
frontend/src/engines/linkedList.js
frontend/src/engines/bst.js
frontend/src/engines/heap.js
frontend/src/engines/bfs.js
frontend/src/engines/dfs.js
frontend/src/engines/dijkstra.js
frontend/src/engines/topoSort.js
frontend/src/engines/recursion.js
frontend/src/engines/dp.js
frontend/src/engines/knapsack.js
frontend/src/engines/lcs.js
```

Each engine exports a `generateSteps(input)` function that returns a deterministic array of step objects. No external process, no server-side execution.

### 3.4 External Dependencies

Backend (new): None.
Frontend (new): None required — SVG/Canvas via React directly; recharts not needed for visualizer.

### 3.5 Reuses Existing Code

- `backend/middleware/auth.js` — JWT for save/load endpoints
- `frontend/src/context/AuthContext.jsx` — token check before save
- Monaco Editor is NOT used in Visualizer (trace engine shows predefined pseudocode, not user code)

### 3.6 Security Considerations

- No user code runs on the server for the visualizer. The trace engine is deterministic JavaScript.
- Custom input is validated client-side (numbers only, max 20 elements) before passing to trace engine.
- Saved visualizations are stored as plain strings, not code — no eval or Function() calls.

---

## Feature 4: Adaptive AI Interview

### 4.1 New MongoDB Schemas

```
InterviewSession {
  userId:      ObjectId (ref: User, required, indexed)
  category:    String (enum: ['dsa','sql','dbms','os','cn','oop','se','system_design','hr','resume'], required)
  difficulty:  String (enum: ['easy','medium','hard'], default: 'medium')
  targetRole:  String (max: 100)
  status:      String (enum: ['active','completed','abandoned'], default: 'active')
  durationMin: Number (default: 30)
  startedAt:   Date (required, default: now)
  endedAt:     Date
  overallScore: Number (nullable — 0-100)
  verdict:     String (enum: ['hire','no_hire',null], default: null)
  indexes: { userId, startedAt }
}

InterviewMessage {
  sessionId:   ObjectId (ref: InterviewSession, required, indexed)
  role:        String (enum: ['user','assistant'], required)
  content:     String (required, max: 8000)
  timestamp:   Date (default: now)
  metadata:    Mixed (nullable — difficulty adjustment flags, question topic)
  indexes: { sessionId, timestamp }
}

InterviewEvaluation {
  sessionId:        ObjectId (ref: InterviewSession, required, unique, indexed)
  userId:           ObjectId (ref: User, required, indexed)
  technicalScore:   Number (0-100)
  communicationScore: Number (0-100)
  problemSolvingScore: Number (0-100)
  codingScore:      Number (0-100)
  optimizationScore: Number (0-100)
  edgeCaseScore:    Number (0-100)
  overallScore:     Number (0-100)
  verdict:          String (enum: ['hire','no_hire'])
  strengths:        [String]
  weaknesses:       [String]
  recommendations:  [String]
  aiLabel:          String (default: 'AI-generated practice assessment — not a hiring prediction')
  createdAt:        Date
  indexes: { userId, createdAt }
}
```

### 4.2 New API Endpoints

```
POST /api/interview/session         — JWT: yes — rate: 5/min
  Body: { category, difficulty?, targetRole?, durationMin? }
  Response: { session: InterviewSession, firstQuestion: string }

GET  /api/interview/sessions        — JWT: yes — rate: 30/min
  Response: { sessions: [InterviewSession with evaluation] }

GET  /api/interview/session/:id     — JWT: yes — rate: 30/min
  Response: { session, messages: [InterviewMessage], evaluation?: InterviewEvaluation }

POST /api/interview/session/:id/message — JWT: yes — rate: 30/min (per user)
  Body: { content: string, codeSubmission?: string }
  Triggers adaptive difficulty logic and Groq call
  Response: { message: InterviewMessage (assistant reply), difficultyAdjusted?: boolean }

POST /api/interview/session/:id/end — JWT: yes — rate: 5/min
  Body: {}
  Triggers evaluation generation (Groq structured JSON), saves InterviewEvaluation
  Response: { evaluation: InterviewEvaluation }

GET  /api/interview/evaluation/:sessionId — JWT: yes — rate: 30/min
  Response: { evaluation: InterviewEvaluation }
```

The existing `/ai/interview` endpoint in `backend/routes/ai.js` is preserved unchanged for the current Interview.jsx page. New session-based endpoints are additive.

### 4.3 Frontend Routes + Pages + Components

New routes to add to `App.jsx`:
```
/interview/setup      — InterviewSetup page (protected)
/interview/session/:id — InterviewSession page (protected)
/interview/history    — InterviewHistory page (protected)
/interview/report/:id — InterviewReport page (protected)
```

Existing `/interview` route kept as-is for the current non-persisted interview flow.

New files:
```
frontend/src/pages/InterviewSetup.jsx
frontend/src/pages/InterviewSession.jsx
frontend/src/pages/InterviewHistory.jsx
frontend/src/pages/InterviewReport.jsx
frontend/src/components/interview/CategorySelector.jsx
frontend/src/components/interview/DifficultyBadge.jsx
frontend/src/components/interview/InterviewTimer.jsx
frontend/src/components/interview/MessageBubble.jsx
frontend/src/components/interview/EvaluationRadar.jsx
frontend/src/components/interview/VoiceInput.jsx
```

### 4.4 External Dependencies

Backend (new): None — existing Groq SDK + zod handle structured response validation.

Frontend (new): None — recharts (RadarChart already used in Interview.jsx) + Monaco (already installed).

### 4.5 Reuses Existing Code

- `backend/routes/ai.js` — existing `/ai/interview` endpoint preserved; new session endpoints added in `backend/routes/interview.js`
- `backend/middleware/auth.js` — JWT protect
- `groq-sdk` — same model; structured JSON mode for evaluation
- `zod` — parse AI JSON response (InterviewEvaluation schema)
- Monaco Editor — reused for in-session coding
- Interview.jsx `FeedbackDashboard` component — refactored into `InterviewReport.jsx`
- `RadarChart` from recharts — already used in Interview.jsx

### 4.6 Security Considerations

- Bounded conversation context: `InterviewMessage` history sent to Groq is capped at last 20 messages to prevent token bloat.
- Structured AI responses validated with zod before saving to DB; malformed JSON from AI returns 500 with retry hint.
- Interview session ownership check: every session endpoint verifies `session.userId === req.user.id`.
- AI scores labeled with `aiLabel: 'AI-generated practice assessment — not a hiring prediction'` and displayed prominently in UI.
- Voice: Web Speech API is browser-local — no audio sent to any server.

---

## Feature 5: AI Mistake Memory

### 5.1 New MongoDB Schemas

```
MistakeRecord {
  userId:          ObjectId (ref: User, required, indexed)
  submissionId:    ObjectId (ref: Submission, required, indexed)
  problemId:       ObjectId (ref: Problem, required, indexed)
  language:        String (required)
  mistakeCategory: String (enum: [
    'array_indexing', 'off_by_one', 'loop_condition', 'missing_edge_case',
    'integer_overflow', 'recursion_base_case', 'binary_search_boundary',
    'dp_transition', 'graph_traversal', 'syntax_error', 'runtime_error',
    'time_limit_exceeded', 'memory_limit_exceeded', 'wrong_algorithm'
  ], required)
  evidence:        String (max: 2000) — compiler/runtime output excerpt
  confidence:      Number (min: 0, max: 1, required) — AI confidence (0.0–1.0)
  aiGenerated:     Boolean (default: true) — always true; displayed as "AI-identified"
  aiLabel:         String (default: 'AI-identified — may be inaccurate')
  status:          String (enum: ['active','reviewed','disputed','resolved'], default: 'active')
  nextReviewDate:  Date — spaced repetition (1/3/7/15/30 day schedule)
  reviewCount:     Number (default: 0)
  createdAt:       Date
  updatedAt:       Date
  indexes: { userId, mistakeCategory }; { userId, nextReviewDate }; { userId, status }
}
```

### 5.2 New API Endpoints

```
GET  /api/mistakes             — JWT: yes — rate: 60/min
  Query: ?category=&status=&page=&limit=20
  Response: { mistakes: [MistakeRecord with problem title], stats: {byCategory} }

GET  /api/mistakes/due         — JWT: yes — rate: 60/min
  Returns mistakes where nextReviewDate <= now
  Response: { mistakes: [...] }

PATCH /api/mistakes/:id/status — JWT: yes — rate: 20/min
  Body: { status: 'reviewed'|'disputed'|'resolved' }
  Response: { mistake: MistakeRecord }

DELETE /api/mistakes/:id       — JWT: yes — rate: 10/min
  Ownership enforced
  Response: { success: true }

GET  /api/mistakes/stats       — JWT: yes — rate: 30/min
  Response: { totalMistakes, byCategory: {...}, resolvedCount, dueCount }
```

Internal (not a REST endpoint): The `/api/submit` handler in `execute.js` is extended to trigger async analysis after the response is sent using `setImmediate`. This calls `backend/services/mistakeAnalyzer.js` which calls Groq and writes to `MistakeRecord`.

### 5.3 Frontend Routes + Pages + Components

New routes to add to `App.jsx`:
```
/mistakes             — MistakeDashboard page (protected)
```

New files:
```
frontend/src/pages/MistakeDashboard.jsx
frontend/src/components/mistakes/MistakeCard.jsx
frontend/src/components/mistakes/MistakeCategoryChart.jsx
frontend/src/components/mistakes/MistakeReviewCard.jsx
```

### 5.4 External Dependencies

Backend (new): None — Groq already installed; async trigger uses `setImmediate` (Node built-in).

Frontend (new): None — recharts for category chart already installed.

### 5.5 Reuses Existing Code

- `backend/routes/execute.js` — POST /api/submit extended with `setImmediate` async hook
- `groq-sdk` — mistake analysis prompt
- `zod` — parse AI mistake response
- `backend/models/RevisionSchedule.js` — spaced repetition interval logic can be copied/adapted; MistakeRecord has its own `nextReviewDate` field
- `backend/middleware/auth.js` — JWT protect

### 5.6 Security Considerations

- Async analysis via `setImmediate` — if Groq fails, the mistake record is simply not created; submission result already returned to user (non-blocking, non-fatal).
- All AI outputs stored with `aiGenerated: true` and `aiLabel: 'AI-identified — may be inaccurate'`.
- Confidence score stored in DB but UI shows it only as "High/Medium/Low" buckets, never raw decimal.
- User can delete any of their own mistake records.

---

## Feature 6: Adaptive AI Interview (Upgrade from Basic)

> Phase 6 extends Feature 4's new session-based endpoints with:
> adaptive difficulty, session history UI, performance reports, and voice.
> Phase 4 adds the models and basic CRUD; Phase 6 adds the intelligence layer.

### 6.1 New MongoDB Schemas

No new models beyond those defined in Feature 4. `InterviewSession`, `InterviewMessage`, and `InterviewEvaluation` are created in Phase 4.

### 6.2 New/Modified API Endpoints

The existing endpoints from Feature 4 are upgraded:

```
POST /api/interview/session/:id/message
  — Upgraded: adaptive difficulty logic reads last 3 messages; if 2 consecutive correct → bump difficulty
  — Upgraded: structured system prompt per category (DSA vs SQL vs HR have different question banks)
  — Body: { content, codeSubmission? }
  — Response: { message, difficultyAdjusted?, currentDifficulty }

POST /api/interview/session/:id/end
  — Upgraded: Groq call uses zod schema validation on response JSON
  — Saves InterviewEvaluation with all 6 score dimensions
  — Generates 3 personalized recommendation strings
```

### 6.3 Frontend Routes + Pages + Components

Routes and pages from Feature 4 are used. No additional routes in Phase 6.

Modified files:
```
frontend/src/pages/InterviewSession.jsx  — add VoiceInput component, real-time difficulty indicator
frontend/src/pages/InterviewReport.jsx   — connect to real API data (was mock data in Interview.jsx)
frontend/src/components/interview/VoiceInput.jsx  — Web Speech API (SpeechRecognition)
frontend/src/components/interview/AdaptiveDifficultyIndicator.jsx
```

### 6.4 External Dependencies

Backend (new): None — existing Groq + zod.
Frontend (new): None — Web Speech API is browser built-in; already used in AIChatbot.jsx.

### 6.5 Reuses Existing Code

- `backend/routes/ai.js` — `/ai/interview` prompt structure; Alex persona system prompt copied and adapted
- `groq-sdk` — same model; temperature 0.7 for questions, 0.3 for structured evaluation
- `zod` — schema for `InterviewEvaluation` JSON from Groq
- `frontend/src/components/AIChatbot.jsx` — `toggleListening()` voice input logic copied into `VoiceInput.jsx`
- recharts `RadarChart` — already used in `Interview.jsx` FeedbackDashboard

### 6.6 Security Considerations

- Same as Feature 4 (session ownership, bounded context, AI label).
- Voice: `SpeechRecognition` sends audio to browser's speech service (Google on Chrome) only. NexQode backend receives only the text transcript, never audio.
- Transcript storage: only stored in `InterviewMessage` (content field); user can delete entire session.

---

## Navigation Changes (App.jsx additions)

The following `<Route>` entries must be added to `App.jsx` by feature:

```jsx
{/* Phase 1 — Universal Coding Profile */}
<Route path="/profile" element={<ProtectedRoute><CodingProfile /></ProtectedRoute>} />
<Route path="/profile/:userId" element={<PublicProfile />} />

{/* Phase 2 — Internship Hub */}
<Route path="/internships" element={<InternshipHub />} />
<Route path="/tracker" element={<ProtectedRoute><ApplicationTracker /></ProtectedRoute>} />

{/* Phase 3 — Visualizer */}
<Route path="/visualizer" element={<Visualizer />} />
<Route path="/visualizer/:algo" element={<VisualizerDetail />} />

{/* Phase 4 + 6 — Interview (new session-based) */}
<Route path="/interview/setup" element={<ProtectedRoute><InterviewSetup /></ProtectedRoute>} />
<Route path="/interview/session/:id" element={<ProtectedRoute><InterviewSession /></ProtectedRoute>} />
<Route path="/interview/history" element={<ProtectedRoute><InterviewHistory /></ProtectedRoute>} />
<Route path="/interview/report/:id" element={<ProtectedRoute><InterviewReport /></ProtectedRoute>} />

{/* Phase 4 SQL */}
<Route path="/sql" element={<SQLPlayground />} />
<Route path="/sql/:id" element={<ProtectedRoute><SQLProblemDetail /></ProtectedRoute>} />

{/* Phase 5 — Mistake Memory */}
<Route path="/mistakes" element={<ProtectedRoute><MistakeDashboard /></ProtectedRoute>} />
```

Navbar additions (Navbar.jsx `NAV_LINKS` array):
```js
{ label: 'Visualizer', to: '/visualizer', soon: false },
{ label: 'SQL',        to: '/sql',        soon: false },
{ label: 'Internships',to: '/internships',soon: false },
```

Profile dropdown additions (Navbar.jsx dropdown):
```
/profile  → "My Profile"
/mistakes → "Mistake Memory"  (show due count badge like revision)
/tracker  → "Job Tracker"
```

---

## .env.example Additions

Add to `backend/.env.example`:

```bash
# GitHub Personal Access Token — optional but strongly recommended for Universal Profile
# Without this, GitHub API is limited to 60 req/hr (unauthenticated)
# Create at: https://github.com/settings/tokens (read:user, public_repo scopes)
GITHUB_TOKEN=your_github_personal_access_token_here

# Adzuna API credentials — required for Internship Hub job listings
# Free tier: 250 req/day. Register at: https://developer.adzuna.com/
# Attribution required in UI per Adzuna terms
ADZUNA_APP_ID=your_adzuna_app_id_here
ADZUNA_APP_KEY=your_adzuna_app_key_here

# Node environment — set to 'production' in production deployments
NODE_ENV=development
```
