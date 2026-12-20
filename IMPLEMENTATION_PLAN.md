# NexQode 3.0 — Implementation Plan

> **Date:** 2026-12-20  
> **Branch:** `feature/learning-platform`  
> **Principle:** Incremental, verified, non-destructive upgrades preserving existing NexQode branding, 871 legacy problems, user data, and passing tests.

---

## Execution Order & Dependencies

1. **Phase 0 — Audit & Planning** *(Complete)*
   - Update `AUDIT_REPORT.md`, `IMPLEMENTATION_PLAN.md`, `IMPLEMENTATION_PROGRESS.md`.
2. **Phase 3 — MongoDB Persistence & Data Integrity** *(Critical bugfix first)*
   - Add Mongoose models: `SQLSubmission`, `QuizAttempt`, `Internship`, `JobApplication`, `Contest`, `ContestRegistration`, `InterviewSession`, `RefreshSession`, `AssessmentAttempt`, `RoadmapProgress`, `UserNotebook`, `Notification`, `LearningActivity`, `MessageReport`, `AuthAuditLog`.
   - Refactor `sql.js`, `labs.js`, `career.js`, `contests.js`, `admin.js`, and `api.js` (reports) to dual-store persistence (MongoDB when connected, dev JSON fallback only outside production, `503` in production when DB unreachable).
3. **Phase 1 — Production-Grade Online Judge**
   - Add `C` language to backend & frontend language registries.
   - Add bounded async submission queue (`services/submissionQueue.js`) with concurrency control, retry backoff, and metrics.
   - Enforce stdout/stderr byte caps (`MAX_OUTPUT_BYTES`) and execution health monitoring.
4. **Phase 4 — Authentication & Security Hardening**
   - Extend `User` model (`emailVerified`, `oauthProviders`, `lastLoginAt`, `passwordChangedAt`).
   - Persist `RefreshSession` with family-based reuse detection, active sessions listing/revocation, logout-all, data export, account deletion, CSRF origin validation, and `AuthAuditLog`.
   - Add `backend/config/env.js` environment validator.
   - Add Forgot/Reset Password & Account Security UI in frontend.
5. **Phases 5, 6, 7 — Mistake Memory, Smart Revision Center, Study Planner**
   - Auto-record mistakes after verified failed submissions + auto-queue into spaced repetition.
   - Add mistake bookmarking, trends, repeated-mistake detection, revision history, calendar data, and notification preferences.
   - Add missed-task auto-rebalancing, role/company prep presets, and AI-assisted plan endpoint.
6. **Phases 8, 9, 10 — SQL Pro, CS Lab (10 Modules), Aptitude Lab**
   - Harden `sqlSandbox.js` (concurrency cap + result byte cap) and enrich SQL Playground UI (schema viewer, sample preview, hints, filters, analytics, history).
   - Expand CS bank to **165** questions (adding Web Fundamentals, REST APIs, Cloud & DevOps).
   - Add flashcards, bookmarks, formula sheets, timed tests, attempt history, and weak-topic analytics to `PracticeLabs.jsx`.
7. **Phase 2 — DSA Problem Bank Expansion (`25 → 100`)**
   - Build modular verified problem pack covering all 17 DSA topics with multi-language starters/solutions (JS, Python, C++, Java, C), public & hidden tests, hints, editorials, and complexity.
   - Verify reference implementations + intentionally wrong implementations via automated script.
8. **Phases 11–16, 19, 20 — Visualizer, Adaptive Interview, Assessments, Roadmaps, System Design, Career Hub, Coach, Admin**
   - Expand Algorithm Visualizer to 20+ algorithms.
   - Add `InterviewSession` persistence + Adaptive Interview controls.
   - Build Placement Assessment Simulator (`/assessments`).
   - Upgrade Roadmaps (`/roadmaps`) with `RoadmapProgress` & curated role/company categories.
   - Build System Design Lab (`/system-design`) with 11 topics + interactive architecture builder.
   - Upgrade Career Hub with Resume Skill-Gap Analyzer + reminders.
   - Build Admin Dashboard (`/admin`) with full server-enforced RBAC.
9. **Phases 21–25 — UI/UX Polish, Refactoring, QA, DevOps, Docs**
   - Add tests for every new model/route/security control/component.
   - Update Docker, CI, `.env.example`, and documentation (`README.md`, `ARCHITECTURE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `API_DOCUMENTATION.md`).
