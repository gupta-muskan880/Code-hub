# NexQode API Documentation (v3.0)

All routes are also exposed under `/api/v1/*` for versioned compatibility.

## Health & Diagnostics
- `GET /health` — liveness probe (`status`, `db`, `mode`)
- `GET /ready` — readiness probe (`503` in production if DB unavailable)

## Authentication & Sessions
- `POST /signup`, `POST /login`, `POST /logout`
- `POST /auth/refresh` — rotating cookie refresh with CSRF origin guard & family reuse detection
- `POST /auth/change-password` — revokes existing sessions
- `POST /auth/forgot-password`, `POST /auth/reset-password` — anti-enumeration flow
- `POST /auth/request-verification`, `GET /auth/verify-email/:token`
- `GET /auth/providers`, `GET /auth/oauth/:provider`, `GET /auth/oauth/:provider/callback`
- `GET /auth/sessions` — list active sessions (no hashes exposed)
- `DELETE /auth/sessions/:sessionId` — revoke specific session
- `POST /auth/logout-all` — revoke all sessions
- `GET /auth/export` — export user-owned records (excludes password hash)
- `DELETE /auth/account` — password-confirmed permanent deletion

## Online Judge & Problems
- `GET /problems`, `GET /problems/summary`, `GET /problems/search`, `GET /problems/:id`
- `POST /execute/run` — sample or custom stdin (never marks solved)
- `POST /execute/submit` — authoritative public+hidden test judging (auto-records mistakes & revisions on verified failure)
- `GET /execute/providers`, `GET /execute/queue`

## SQL Playground Pro (50 Verified Problems)
- `GET /api/sql/problems`, `GET /api/sql/problems/:id` (includes public sample preview)
- `POST /api/sql/run`, `POST /api/sql/submit`
- `GET /api/sql/submissions/me`, `GET /api/sql/analytics/me`

## CS Fundamentals (165 / 10 Modules) & Aptitude (150 / 15 Topics)
- `GET /api/labs/cs/modules`, `GET /api/labs/cs/questions`, `POST /api/labs/cs/submit`
- `GET /api/labs/aptitude/formulas`, `GET /api/labs/aptitude/questions`, `POST /api/labs/aptitude/submit`
- `GET /api/labs/attempts/me` — history & weak-topic accuracy

## Placement Assessments, System Design, Roadmaps & Interviews
- `GET /api/assessments/templates`, `POST /api/assessments/start`, `POST /api/assessments/:id/submit`, `GET /api/assessments/history/me`
- `GET /api/system-design/topics`, `GET /api/system-design/progress`, `POST /api/system-design/progress/:topicId/toggle`
- `GET /api/roadmaps`, `GET /api/roadmaps/progress/me`, `POST /api/roadmaps/:roadmapId/toggle`
- `GET /api/interviews`, `POST /api/interviews` (consent-gated transcript), `DELETE /api/interviews/:id`

## Career Hub & Admin Console
- `GET /api/career/internships`, `POST /api/career/internships` (admin), `DELETE /api/career/internships/:id` (admin)
- `GET/POST/PATCH/DELETE /api/career/applications`
- `POST /api/career/resume-analyze` (consent required; raw text never stored)
- `GET /api/admin/overview`, `GET /api/admin/health`, `GET /api/admin/users`, `PATCH /api/admin/users/:userId/role`
- `GET /api/admin/judge-issues`, `PATCH /api/admin/judge-issues/:problemId/resolve`
- `GET /api/admin/message-reports`, `PATCH /api/admin/message-reports/:id`
- `GET /api/admin/audit-logs`
