# NexQode — API Documentation

OpenAPI 3.1 specification: [backend/openapi.json](./backend/openapi.json).  
All core routes are also available under `/api/v1/*` backward-compatible aliases.

## Key Endpoint Groups

- **Health & Readiness:** `GET /health`, `GET /ready` (includes `X-Request-Id` header)
- **Authentication:** `POST /signup`, `POST /login`, `POST /auth/refresh` (HttpOnly rotating cookie), `POST /auth/change-password`, `POST /logout` (JTI revocation), `GET /me`
- **Problems (Sanitized):** `GET /problems`, `GET /problems/summary`, `GET /problems/search`, `GET /problems/:id`, `GET /daily-challenge`
- **Online Judge:** `POST /execute/run` (sample/custom, never marks solved), `POST /execute/submit` (public + hidden tests, server verdicts only), `GET /execute/issues` (admin only)
- **Discussions:** `GET /api/message/:problemId`, `POST /api/message`, `PATCH /api/message/:messageId`, `DELETE /api/message/:messageId`, `POST /api/message/:messageId/report`
- **Learning Hub:** `GET/POST /api/learning/mistakes`, `POST /api/learning/mistakes/scan`, `PATCH/DELETE /api/learning/mistakes/:id`, `GET/POST /api/learning/revisions`, `POST /api/learning/revisions/:id/review`, `GET /api/learning/study-plan`, `POST /api/learning/study-plan/generate`, `PATCH /api/learning/study-plan/tasks/:taskId`, `GET /api/learning/readiness`
- **Universal Coding Profile:** `GET/POST /api/coding-profiles`, `POST /api/coding-profiles/:platform/sync`, `PATCH/DELETE /api/coding-profiles/:platform`, `GET /api/coding-profiles/public/:handle`
- **Admin (RBAC protected):** `GET /api/admin/overview`, `GET /api/admin/users`, `PATCH /api/admin/users/:userId/role`, `GET /api/admin/judge-issues`, `GET /api/admin/message-reports`
- **Extended Auth & Providers:** `POST /auth/request-verification`, `GET /auth/verify-email/:token`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/providers`, `GET /auth/oauth/:provider`, `GET /execute/providers`
- **SQL Playground (Isolated read-only SQLite worker):** `GET /api/sql/problems`, `GET /api/sql/problems/:id`, `POST /api/sql/run`, `POST /api/sql/submit`, `GET /api/sql/submissions/me`
- **CS & Aptitude Labs (Server-side scoring):** `GET /api/labs/cs/modules`, `GET /api/labs/cs/questions`, `POST /api/labs/cs/submit`, `GET /api/labs/aptitude/questions`, `POST /api/labs/aptitude/submit`
- **Career Hub & Contests:** `GET/POST /api/career/internships`, `GET/POST/PATCH/DELETE /api/career/applications`, `GET /api/contests`, `POST /api/contests/:contestId/register`
