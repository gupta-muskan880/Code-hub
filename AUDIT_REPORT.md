# NexQode 3.0 — Phase 0 Complete Project Audit Report

> **Date:** 2026-12-20  
> **Repository:** `https://github.com/gupta-muskan880/Code-hub.git`  
> **Audited Branch:** `feature/learning-platform` (`ba3ce24`)  
> **Scope:** Full reverification of git state, existing docs, backend routes/services/models/middleware, frontend pages/components/context, test suites, production build, dataset counts, security posture, and persistence integrity.

---

## 1. Git Status & Recent History

| Commit | Summary |
|---|---|
| `ba3ce24` *(HEAD)* | SQL 50/50, CS 120/120, Aptitude 150/150, Piston auth/Docker profile, Linux C++ CI, 78% bundle split |
| `abd2712` | Verified 25-problem pilot bank, SQL worker sandbox, CS/Aptitude labs, Career Hub, auth reset/OAuth |
| `9d3de41` | Phase 1 security/auth/CSP, AI context fix, Learning Hub MVP, CI/Docker/OpenAPI |
| `b41e0e4` | Hidden test judging, verdicts, language registry, sanitization (Task 02) |
| `56be3fe` | Universal coding profile phase complete |

---

## 2. Baseline Verification Results (Reverified 2026-12-20)

| Check | Command | Result | Details |
|---|---|---|---|
| Backend tests | `npm --prefix backend test` | **PASS (40 / 40)** | 7 test files, 21.3s, uses isolated temp DB |
| Frontend tests | `npm --prefix frontend test` | **PASS (14 / 14)** | 2 test files (`languages.test.js`, `profileFormat.test.js`), 1.82s |
| Frontend production build | `npm --prefix frontend run build` | **PASS** | Initial chunk `248.58 kB` (`74.72 kB` gzip), 5.91s, 0 chunk warnings |
| Lint checks | `package.json` inspection | **Missing** | No lint script in root, backend, or frontend `package.json` |
| Dataset counts | Direct Node import | **Verified** | Legacy: `871`, Pilot DSA: `25`, SQL: `50`, CS: `120` (7 modules), Aptitude: `150` |
| MongoDB connectivity | Live backend startup | **Blocked locally** | Atlas DNS unreachable (`querySrv ENOTFOUND`), no local Mongo on `27017`; dev fallback active |
| Code execution provider | `.env` inspection + docs | **Blocked locally** | Public `emkc.org` Piston whitelist-only (Feb 15, 2026); no `PISTON_API_KEY` or `JUDGE0_API_KEY` set |

---

## 3. Feature Classification Matrix

Classifications: **Fully working** · **Partially working** · **Missing** · **Blocked by configuration**

| Module / Feature | Classification | Verified Findings |
|---|---|---|
| Legacy DSA Problem Bank (`871`) | **Partially working** | Preserved intact; lacks stdin/stdout harnesses and test cases (`0/871`), safely returns `Judging Unavailable` on submit |
| Verified Original Pilot DSA (`25`) | **Partially working** | `nq-001`..`nq-025` verified in JS/Python/Java; needs expansion `25 → 100` across all 17 topics and **C** language support |
| Online Judge (`executionService.js`, `execute.js`) | **Partially working** / **Blocked by configuration** | Fail-closed verdicts, hidden test protection, `HIDDEN_TESTS_PATH` loader exist. Missing: **C** language, async submission queue, output byte limits, retry/health tracking. Live provider blocked without self-hosted Piston/Judge0 key |
| MongoDB Persistence & Data Integrity | **Partially working** | Core auth/problem/submission/userData/profile/learning models exist. **CRITICAL:** `sql.js`, `labs.js`, `career.js`, `contests.js`, `admin.js` (messageReports), and `auth.js` (refresh/reset/verify/revokedJtis) are **fallback-only or in-memory only** — and drop writes when MongoDB IS connected |
| Authentication & Session Security | **Partially working** / **Blocked by configuration** | Strong Zod v4 validation, HS256 JWT, `JTI` revocation, cookie refresh rotation, anti-enumeration forgot/reset exist. Missing: persistent `RefreshSession` model, reuse detection, active session management, logout-all, account deletion, data export, CSRF protection, `AuthAuditLog`, `User.emailVerified`, `nodemailer` SMTP transport, OAuth PKCE/exchange UI. Live email/OAuth blocked by missing credentials |
| AI Mistake Memory (`learning.js`) | **Partially working** | Manual `/mistakes/scan`, deterministic classification, confidence, review/dispute/delete exist. Missing: automatic creation after failed submissions, bookmarking, repeated-mistake & topic-weakness trends, auto-scheduling to Revision Center |
| Smart Revision Center (`learning.js`) | **Partially working** | 1/3/7/15/30-day UTC intervals, Again/Hard/Good/Easy ratings, overdue/upcoming queues exist. Missing: revision history, calendar view, notification preferences |
| AI Study Planner (`learning.js`) | **Partially working** | Deterministic planner preserves completed/locked tasks. Missing: missed-task auto-rebalancing, company-style prep presets, optional AI-assisted plan generation |
| SQL Playground Pro (`sql.js`, `sqlSandbox.js`) | **Partially working** | **50/50** SQL problems pass public+hidden datasets inside read-only worker. Missing: MongoDB `SQLSubmission` persistence, result byte cap, concurrency cap, schema visualization & sample table preview UI, progressive hints, filters, analytics |
| CS Fundamentals Lab (`csBank.js`, `labs.js`) | **Partially working** | **120** verified questions across 7 modules; server-side scoring hides answer keys. Missing: **Web Fundamentals, REST APIs, Cloud & DevOps Fundamentals** (3 modules), MongoDB `QuizAttempt` persistence, flashcards, timed assessments, bookmarks, weak-topic analytics |
| Aptitude & Reasoning Lab (`aptitudeBank.js`, `labs.js`) | **Partially working** | **150** deterministic formula-verified questions. Missing: MongoDB `QuizAttempt` persistence, formula sheets, timed tests, previous attempts, accuracy/time analysis, recommendations |
| Algorithm Visualizer (`AlgorithmVisualizer.jsx`) | **Partially working** | 10 deterministic algorithms work. Missing: Insertion Sort, Stack/Queue, Linked List, BST, Heap, Dijkstra, Bellman-Ford, Floyd-Warshall, Topological Sort, Union Find, Recursion/Backtracking, 0/1 Knapsack, LCS |
| Adaptive AI Interview (`Interview.jsx`, `ai.js`) | **Partially working** | Voice/text + Groq/Gemini evaluation works. Missing: MongoDB `InterviewSession` persistence, role/topic/round/duration/difficulty selectors, timer, transcript consent, session history |
| Placement Assessment Simulator | **Missing** | No route, model, or page exists |
| Company-Wise Prep & Roadmaps (`Roadmaps.jsx`) | **Partially working** | Hardcoded 3 phases; missing `RoadmapProgress` persistence, role/company categories, prerequisite links, mastery indicators |
| System Design Lab | **Missing** | No route, content bank, diagram builder, or page exists |
| Career Hub (`career.js`, `CareerHub.jsx`) | **Partially working** | Admin-only HTTPS listings + 8-stage Kanban exist (fallback-only!). Missing: MongoDB persistence, expired listing filter, reminders/interview dates, deterministic Resume Skill-Gap Analyzer with consent & deletion |
| Universal Coding Profile (`codingProfiles.js`) | **Fully working** | GitHub & Codeforces live sync, provenance-tagged manual entries, UTC heatmap, consent-gated public profile |
| Contests & 1v1 Coding Battles (`contests.js`) | **Blocked by configuration** | Correctly gated until live judge is verified; missing `Contest` & `ContestRegistration` Mongoose models |
| AI Placement Coach | **Partially working** | Readiness summary exists in `LearningHub`; needs unified actionable workflow connecting mistakes, revisions, assessments, and interviews |
| Admin Dashboard | **Partially working** | Backend `routes/admin.js` exists (RBAC enforced). **Frontend `/admin` dashboard page is completely missing** |
| DevOps & CI | **Fully working** | Dockerfiles, `docker-compose.yml` with `mongo:7` + optional `piston` profile, GitHub Actions CI |
| Dead/Legacy Frontend Artifacts | **Cleanup needed** | Unused `src/pages/LoginPage.jsx` (`@clerk/clerk-react`), unused `frontend/codehub-ui/` starter folder, broken CRA `src/App.test.js` |

---

## 4. Critical Defects Identified for Immediate Fix

1. **Silent Data Loss When MongoDB Is Connected:** `routes/sql.js`, `routes/labs.js`, `routes/career.js`, and `routes/contests.js` write only to `getFallbackStore()` and guard `saveFallbackStore()` with `if (!isDBConnected())`, so writes are never persisted to MongoDB in production!
2. **In-Memory Auth Session State:** `refreshSessions`, `revokedJtis`, `resetTokens`, `verifyTokens`, and `oauthStates` in `routes/auth.js` vanish on server restart and lack refresh-token reuse detection.
3. **Missing `C` Language Support:** `LANGUAGE_REGISTRY` supports JS, Python, C++, Java — missing `C` (`gcc` / Judge0 ID `50`).
4. **No Bounded Judge Queue / Output Size Cap:** Concurrent submissions can saturate provider connections and huge stdout/stderr payloads are not capped.
5. **Missing Core Pages:** Admin Dashboard (`/admin`), Placement Assessment Simulator (`/assessments`), System Design Lab (`/system-design`).
6. **Missing CS Modules:** Web Fundamentals, REST APIs, and Cloud & DevOps Fundamentals.
