# NexQode — Phased Implementation Tasks
> Phase 0 complete (this document set). One phase at a time; each phase ends with a Git checkpoint,
> regression run, and a phase report. No phase starts without explicit approval.

Status legend: ✅ done · ⏳ awaiting approval · □ task

---

## ✅ Phase 0 — Inspection & Specifications (COMPLETE)
□ Verified stack, all route/controller endpoints, models, frontend routes, nav — done (requirements.md §1–4)
□ Classified Features 1–6 implemented/partial/missing — done (§5)
□ External API availability research + no-scraping decisions — done (§6)
□ Security audit incl. `/api/message` ownership gap — done (§7)
□ Baseline tests recorded: health ok, 871 problems, auth guards 401, analytics computed,
  dry-run guard 400, production build success — done (§8)
□ requirements.md / design.md / tasks.md written — done
□ Git checkpoint + push of docs — done this phase

---

## ⏳ Phase 1 — Universal Coding Profile — ✅ COMPLETE (branch `feature/universal-coding-profile`)
Verified live against real GitHub (octocat: repos=8) and Codeforces (tourist: rating=3408,
rank=legendary grandmaster) APIs; 15/15 backend tests + 10/10 frontend util tests + production
build + regression smoke green. Manual platforms enforce provenance; aggregates carry the
explicit not-deduplicated flag; consent-gated public profile omits private fields; production
returns 503 instead of silently using the fallback store.
Dependencies: none. Complexity: Medium-High (2 live providers + manual-mode platform matrix).

Backend
□ `models/ConnectedProfile.js`, `models/CodingStatsSnapshot.js` (schemas §2.1) + UserData optional publicProfile fields
□ `providers/githubProvider.js` (REST users/{handle}: repos, followers) + `providers/codeforcesProvider.js` (user.info: rating/rank/solved-count proxy, user.rating history) — done
□ `services/cache.js` TTL in-process cache; `services/platformRegistry.js` with apiEnabled flags (leetcode/gfg/hackerrank/codechef → manual mode only) — done (registry at providers/index.js; shared client at services/httpClient.js)
□ `routes/profile.js` + controllers + validators (Zod: platform enum, handle regex, https URL) mounting §3.1 contract
□ `providerLimiter` (10/min) added to rateLimiter.js and index.js; snapshot writes carry source api|manual
Frontend
□ `/profile` Universal Coding Profile page: connection cards per 6 platforms, connect/disconnect dialogs, manual-stats form (clearly labeled), last sync status, refresh button
□ Analytics tab: cross-platform totals, per-platform breakdown (provenance badges), contest ratings, activity heatmap (SVG, from Submission+snapshot dates), GitHub repos/contributions cards
□ Public share toggle + `/profile/public/:handle` read view (consent-gated)
Tests & acceptance
□ Unit: provider response mapping (mocked fetch), cache TTL, registry gating
□ API: connect→sync→snapshots→disconnect lifecycle; unauthorized access to another user's connections returns 404/403; manual stats upsert provenance='manual'
□ Regression: existing auth/problems/analytics smoke still green; build passes
□ Verify: connecting invalid handle formats → 400; unsupported platform sync → status 'unsupported' (never fabricated numbers)

## ⏳ Phase 2 — Internship Hub & Application Tracker
Dependencies: Phase 1 (nav scaffolding reused). Complexity: Medium.

Backend
□ Models: Internship, Application, ApplicationReminder (schemas §2.6) with indexes
□ `routes/career.js` + controllers + validators implementing §3.6 (public listing filters/sort/pagination; admin-public vs user-private creation; stage enum; history append; reminders)
□ `jobs/reminderSweep.js` in-process sweep marking due reminders delivered (no external cron)
□ Seed: curated public listing documents sourced only from official portal URLs (sourceUrl mandatory, lastVerifiedAt set) — no scraping, no fabricated stipends (empty string when unknown)
Frontend
□ `/career/internships` hub: category chips (11 categories), search, filters (mode, stipend presence), sort (deadline, recently verified), expired badges, bookmark toggles, official-link emphasis
□ `/career/tracker` Kanban: 8 stage columns, @dnd-kit drag/drop, add-application modal, notes editor, deadline field, per-card history drawer, stage analytics header
□ Reminder toasts driven by reminderSweep state; calendar integration deferred (Phase 7 optional)
Tests & acceptance
□ API: CRUD lifecycle incl. stage transitions appending history; cross-user access denial; pagination caps
□ Component: Kanban drag transitions stage via PATCH and rolls back on failure
□ Verify: user-private internship visible only to owner; admin-only public creation enforced (403 otherwise)

## ⏳ Phase 3 — Interactive Code Visualizer (expansion)
Dependencies: none (frontend-heavy). Complexity: High.

Engine (`hooks/useVisualizer.js` extension — deterministic traces, no user code execution)
□ Extend frame schema: { codeLine, variables, comparisons, operations, callStack, dpTable, adjacency rendering } keeping existing fields backward-compatible
□ New generators: Insertion Sort; Stack; Queue; Linked List (insert/search/delete); BST (insert/search); Heap (insert/extract on array-backed tree); Dijkstra; Topological Sort; Recursion (factorial/fib with call-stack frames); DP grid + 0/1 Knapsack table; LCS table with traceback
□ Counters: comparisons/operations per frame; complexity explanation constants per algorithm
UI (`pages/AlgorithmVisualizer.jsx` + `components/Visualizers.jsx` extension)
□ Algorithm catalog grouped: Sorting/Searching/Patterns/Graphs/Recursion/DP/Data Structures
□ New renderers: CodePane (line highlight), VariablesPanel, CallStackPanel, DPTableGrid, LinkedListView, TreeView (SVG), HeapTreeView — reusing existing cell-state color mapping
□ Save/load: persist input+algorithm via `/visualizer/saved`; progress badges via `/visualizer/progress`
Backend
□ `models/VisualizerProgress.js`, `models/SavedVisualization.js` + `routes/visualizer.js` (§3.3) with ownership scoping
Tests & acceptance
□ Engine correctness tests (Vitest): Binary Search indices, Quick Sort final array + pivot placements, Dijkstra distances, Knapsack optimal value, LCS length for known fixtures
□ UI: controls (play/pause/prev/next/reset/speed) functioning per algorithm; save→reload restores exact input
□ Regression: existing `/visualize` behavior unchanged for the 10 shipped algorithms

## ⏳ Phase 4 — SQL Playground
Dependencies: backend sandbox security first. Complexity: High (50 authored problems).

Backend
□ Install `better-sqlite3`; implement `services/sqlSandbox.js` exactly per design §4.2 (single-statement SELECT/WITH allow-list, pragma query_only, 5 s/500 rows/20 KB caps, per-request in-memory DB, finally-close)
□ Models: SQLProblem (embedded testCases incl. hidden expected outputs), SQLSubmission (schemas §2.2)
□ Author 50 original problems across the 9 spec topics (≥5 per topic) with schemaSQL datasets, verified solutionSQL, explanation, starter, constraints, public+hidden cases — stored via idempotent seed script (runs only if collection empty; never overwrites)
□ `routes/sql.js` + controllers + validators (§3.2) incl. `sqlLimiter`; projection strips solutionSQL and hidden case expectations on every read path
□ AI hint endpoint reusing Gemini/Groq with graded reveal (never full solution)
Frontend
□ `/sql` library page: topic/difficulty filters, progress badges; `/sql/:id` workspace: schema explorer (tables/columns/sample rows), Monaco SQL editor, Run vs Submit split results, execution time chip, expected-vs-actual diff table, submission history tab
Tests & acceptance
□ Sandbox security tests (node:test): blocked statements (INSERT/UPDATE/DELETE/DROP/PRAGMA/ATTACH/multi-statement), timeout on infinite CTE, row cap enforcement, filesystem/extension access absent
□ Judging tests: correct/incorrect/error/timeout submission statuses persisted with execMs
□ Hidden-case leak tests: GET problem never includes solutionSQL or hidden expectations
□ Regression: build + auth smoke green

## ⏳ Phase 5 — AI Mistake Memory & Revision Center
Dependencies: Phases 4 build queue utilities. Complexity: High.

Backend
□ Models: MistakeRecord (unique {userId,submissionId}), MistakeSummary, RevisionTask (§2.5)
□ `services/mistakeClassifier.js`: deterministic category mapping (15 spec codes incl. overflow/base-case/binary-search-bound/DP-transition/graph-traversal heuristics recorded as low-confidence candidates only), async AI enrichment via `services/asyncQueue.js` (AI failure ⇒ pending-ai, submission never blocked), evidence + confidence storage
□ Hook classification into `/execute/submit` post-save path; RevisionTask auto-creation on first occurrence of a category (interval ladder 1/3/7/15/30)
□ `routes/mistakes.js` + `routes/revision.js` implementing §3.5 incl. dispute/delete (own-only) and review advancement
□ `jobs/` sweeps: summary trend recompute; due-revision notifications payload
Frontend
□ `/mistakes` dashboard: analyzed totals, category frequency charts (Recharts), topic weaknesses, recent records with code excerpt + highlighted error line + AI explanation + confidence chip, suggested practice links, improvement trend chart
□ Personal notebook: dispute action, delete action, filters by category/source
□ `/revision` center: due queue cards, review pass/fail flow advancing interval, upcoming schedule strip
□ ProblemDetail toast: wrong-answer submit → revision task created (real confirmation from API, not assumption)
Tests & acceptance
□ Classifier unit tests: status→category deterministic mapping; dedupe (double-submit same submissionId creates one record)
□ Async queue failure test: AI unavailable ⇒ record remains pending-ai, HTTP submit latency unaffected
□ Revision ladder test: failed review resets stage; passed advances 1→3→7→15→30
□ Ownership tests: another user's records/tasks return 404/403

## ⏳ Phase 6 — Adaptive AI Interview
Dependencies: Phase 5 queue infra for evaluation jobs. Complexity: High (AI statefulness).

Backend
□ Models: InterviewSession (bounded transcript), InterviewEvaluation (§2.4)
□ `services/interviewEngine.js`: adaptive rules (depthSignal escalation/de-escalation, no topic repeats, mandatory complexity/edge-case probes), strict Zod-validated JSON turns, bounded 12-turn context
□ `routes/interview.js` session lifecycle endpoints (§3.4) reusing Gemini→Groq chain; 202 + polling for evaluation; evaluation marked unavailable on provider failure (never fabricated)
□ Keep `/ai/interview` + `/ai/feedback` untouched for compatibility
Frontend
□ Interview setup screen: category (10), difficulty, target role, duration, voice toggle + transcript-privacy consent
□ Session workspace: timer (server endsAt authoritative), single-question-at-a-time chat pane, adaptive difficulty indicator, optional voice I/O with recording state, Monaco pane for DSA/SQL categories
□ `/interview/history` sessions list + `/interview/reports/:id` evaluation report (7 dimension radar + strengths/improvements + follow-up topics), labeled "Practice assessment — not a hiring prediction"
Tests & acceptance
□ Engine tests: schema rejection of malformed AI JSON (fallback/retry path), escalation/de-escalation transitions, topic-repeat prevention
□ API: session create→message→complete→evaluation read lifecycle with ownership scoping
□ Voice degradation: unsupported browser → text-only mode with notice

## ⏳ Phase 7 — Integration, Hardening, Regression, Deployment Prep
Dependencies: Phases 1–6. Complexity: Medium.

□ Ownership fix: `/api/message` create/delete switch to req.user.id (+ tests)
□ CSP enablement with Monaco CDN allowlist; helmet re-verified
□ Account/data deletion endpoint cascading every user-owned collection (profile snapshots, sessions, mistakes, revisions, career apps/reminders, submissions, userData)
□ Pagination/index audit across all new collections; TTL snapshot pruning (retain ≤90 days)
□ Performance: route-level lazy imports for heavy pages; bundle size re-baseline vs Phase 0
□ Optional (approval-gated): Google Calendar OAuth for reminders; Redis+BullMQ swap at asyncQueue boundary
□ Full regression matrix executed: auth, problems browsing/detail sanitization, execution run/submit, AI chat modes, dry-run guard, analytics computed fields, leaderboard, discussion, visualizer save/load, SQL sandbox security set, mistake pipeline, revision ladder, interview lifecycle, career CRUD, public prod build both apps
□ `.env.example` final pass + README run/test instructions

---

## Reporting Template (filled per phase before approval of the next)
Completed features · Files created · Files modified · Dependencies installed · Database changes ·
API endpoints added · Tests passed/failed · Known limitations · Required manual configuration · Remaining tasks.

## Explicitly Deferred / Out of Scope (per verified constraints)
- LeetCode/GFG/HackerRank/CodeChef live stat aggregation (no authorized APIs) — manual + links only
- Any scraping of restricted portals
- Weekly contests & real-time battles (earlier roadmap item) — superseded by this spec; revisit after Phase 7
- Clerk authentication activation (installed but unwired) — JWT remains authoritative
- Redis/BullMQ and Google Calendar unless separately approved
