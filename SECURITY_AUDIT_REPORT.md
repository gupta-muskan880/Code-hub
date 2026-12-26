# NexQode — Production Security Audit & Hardening Report

> **Date:** 2026-12-27  
> **Branch:** `integration/nexqode-consolidated` (baseline `be0452f`)  
> **Repository:** https://github.com/gupta-muskan880/Code-hub  
> **Standards Referenced:** OWASP Top 10 (2021) & OWASP API Security Top 10 (2023)

---

## 1. Security Findings Before Implementation

Auditing the full frontend and backend on `integration/nexqode-consolidated` (`be0452f`) identified the following findings. Previously fixed controls (role-escalation prevention in `validate.js` `.strict()`, DB-backed `RefreshSession` rotation & reuse detection, in-memory access tokens, hidden test stripping, ownership-checked discussion edits/deletes, and `adminOnly` middleware on `/api/admin/*`) were verified intact before making changes.

| ID | Severity | OWASP Reference | Affected File(s) | Summary | Status |
|---|---|---|---|---|---|
| SEC-01 | **Critical** | A07 / Secret Leakage | Historical commit `bfd08a7` (`backend/.agents/audit.md` on Lineage B `origin/security-fixes` / `origin/main`) | MongoDB connection string previously exposed in historical Git content. **Not** present on `integration/nexqode-consolidated` working tree. | **Release Blocker** (pending owner password rotation confirmation) |
| SEC-02 | **Critical / High** | A06 Vulnerable Components | `backend/package-lock.json`, `frontend/package-lock.json` | Backend: 7 vulns (3 critical, 1 high, 3 moderate — `mongodb`/`mongoose`, `proxy-addr`, `body-parser`, `semver`, `nodemon`/`minimatch`). Frontend: 15 vulns (1 critical, 11 high, 2 moderate, 1 low — `vite`, `react-router`, `axios`, `postcss`, `nanoid`, `source-map-js`, `postcss-selector-parser`). | **Substantially Fixed** (non-force `npm audit fix`) |
| SEC-03 | **High** | A07 Identification & Auth | `backend/routes/auth.js` | Password-reset, email-verification, and OAuth-state tokens were stored in process-local `Map`s (`resetTokens`, `verifyTokens`, `oauthStates`), lost on restart and unshared across instances. | **Fixed** (`AuthToken` MongoDB model + `authTokenStore.js`) |
| SEC-04 | **High** | A01 / A05 CSRF | `backend/routes/auth.js` | `POST /auth/refresh` skipped `Origin` validation when `ALLOWED_ORIGINS` was unset; `POST /logout` had no CSRF `Origin` validation. | **Fixed** (`checkCsrfOrigin` on both endpoints) |
| SEC-05 | **High** | A03 / LLM01 Prompt Injection & Abuse | `backend/routes/ai.js` | Untrusted user code, problem descriptions, and stderr were interpolated directly into `systemPrompt`. No per-user AI quota. Missing timeouts on Groq calls in `/feedback`, `/dryrun`, and `/mistakes`. `/ai/analyze` returned unvalidated raw output on JSON parse failure. | **Fixed** |
| SEC-06 | **High** | A10 SSRF | `backend/services/executionService.js` | Execution provider URLs (`PISTON_URL`, `JUDGE0_URL`) were passed to `fetch()` without scheme/metadata host allowlist validation. | **Fixed** (`validateProviderUrl`) |
| SEC-07 | **High** | A03 XSS / Defense-in-Depth | `frontend/src/components/AIChatbot.jsx`, `CareerHub.jsx`, `CodingProfile.jsx` | Sole remaining `dangerouslySetInnerHTML` usage in `AIChatbot.jsx` (escaped, but brittle). Dynamic external `href` attributes lacked explicit `http:`/`https:` scheme validation. | **Fixed** (pure JSX formatter + `safeExternalUrl`) |
| SEC-08 | **High** | CI/CD Supply Chain | `.github/workflows/ci.yml` | CI used `npm audit --audit-level=high \|\| true` bypasses, lacked least-privilege `permissions`, lacked lint/Gitleaks/CodeQL jobs, and omitted `integration/**`/`fix/**`/`security/**` branches. | **Fixed** |
| SEC-09 | **Medium** | A04 Insecure Design / Mass Assignment | `backend/routes/problems.js`, `backend/routes/assessments.js`, `backend/routes/interviews.js` | `POST /problems` passed raw `req.body` into Mongoose/fallback; `POST /api/assessments/:id/submit` still graded late answers after `expiresAt`; `POST /api/interviews` stored unbounded `feedback` objects and lacked `try/catch` on `DELETE`. | **Fixed** |
| SEC-10 | **Medium** | A07 Enumeration / Rate Limits | `backend/routes/auth.js`, `backend/middleware/rateLimiter.js`, `backend/index.js` | Non-existent email logins returned faster than existing emails (timing oracle); auth recovery/refresh/resume-analyze routes lacked dedicated rate limiters; `DELETE /auth/account` omitted deleting `Submission`, `SQLSubmission`, `QuizAttempt`, `InterviewSession`, and `AssessmentAttempt`. | **Fixed** |
| SEC-11 | **Medium** | A09 Logging & Monitoring | `backend/routes/auth.js`, `backend/routes/api.js`, `backend/routes/problems.js` | Missing `AuthAuditLog` events for `login_failed`, `login_success`, `signup_success`, `logout`, `password_changed`, `password_reset`, `admin_access_denied`, `csrf_origin_rejected`; raw `err.message` returned in several 500 responses; unbounded `GET /api/message/:problemId` query. | **Fixed** |
| SEC-12 | **Low** | Attack Surface Hygiene | `frontend/package.json` | Unused `@clerk/clerk-react` dependency remained installed (0 source references). | **Fixed** (removed 7 packages) |

---

## 2. Severity Classification Summary

- **Critical:** 1 unresolved release blocker (SEC-01 historical MongoDB credential rotation confirmation). Previous 3 backend + 1 frontend critical dependency vulns **resolved**.
- **High:** 7 fixed (SEC-02 partial, SEC-03–SEC-08); 1 remaining transitive High (`dompurify@3.4.17` pinned by `monaco-editor@0.58.0`).
- **Medium:** 3 fixed (SEC-09–SEC-11); 2 remaining dev-only moderate vulns in backend (`nodemon` → `minimatch`) + 1 moderate in frontend (`monaco-editor` tree).
- **Low:** 1 fixed (SEC-12 unused `@clerk/clerk-react`).

---

## 3. Vulnerabilities Fixed

- Replaced in-memory `resetTokens`, `verifyTokens`, and `oauthStates` `Map`s with persistent `AuthToken` model (`backend/models/PlatformModels.js`) + dual-store atomic `authTokenStore.js` (SHA-256 hashes only, TTL index, `findOneAndDelete` single-use consumption).
- Added TTL index `{ expireAfterSeconds: 0 }` on `RefreshSession.expiresAt`.
- Added per-process dummy bcrypt comparison in `POST /login` to eliminate timing-based account enumeration.
- Added `checkCsrfOrigin()` to both `POST /auth/refresh` and `POST /logout` (rejects disallowed `Origin` headers with `403`, logs `csrf_origin_rejected`).
- Added complete user-data cleanup on `DELETE /auth/account` across `Submission`, `SQLSubmission`, `QuizAttempt`, `InterviewSession`, `AssessmentAttempt`, and `authTokens`.
- Added structured `AuthAuditLog` entries for `login_failed`, `login_success`, `signup_success`, `logout`, `password_changed`, `password_reset`, `password_reset_failed`, `password_reset_requested`, `admin_access_denied`, and `csrf_origin_rejected` (zero passwords or tokens logged).
- Added `authRecoveryLimiter`, `refreshLimiter`, and mounted `aiLimiter` on `/api/career/resume-analyze` and `/api/v1/career/resume-analyze`.
- Added `validateProviderUrl()` SSRF guard in `backend/services/executionService.js` blocking non-HTTP(S) schemes, cloud metadata endpoints (`169.254.169.254`, `*.internal`), and unallowlisted cleartext `http://` hosts.
- Hardened `backend/routes/ai.js` with per-user hourly quota (`AI_USER_HOURLY_QUOTA`, HTTP `429`), `withTimeout` on all Groq calls, strict `<untrusted_context>` / `<user_message>` separation outside `systemPrompt`, and safe `422` response when `/ai/analyze` JSON parsing fails.
- Added `.strict()` Zod schema (`createProblemSchema`) on `POST /problems` to prevent mass assignment.
- Enforced `expiresAt` (+ 15s network grace) on `POST /api/assessments/:id/submit` so late answers receive zero credit.
- Capped `feedback` object size (`<= 16 KB`) and wrapped `DELETE /:id` in `try/catch` in `backend/routes/interviews.js`.
- Removed raw `err.message` leaks from `problems.js` and `api.js` 500 responses and capped `GET /api/message/:problemId` at 200 rows.
- Eliminated `dangerouslySetInnerHTML` in `frontend/src/components/AIChatbot.jsx` using pure JSX rendering.
- Added `frontend/src/utils/url.js` (`safeExternalUrl`) and applied it to dynamic links in `CareerHub.jsx` and `CodingProfile.jsx`.
- Removed unused `@clerk/clerk-react` package from `frontend/package.json`.
- Added zero-dependency syntax & security-hygiene `lint` scripts in both `backend/scripts/lintCheck.js` and `frontend/scripts/lintCheck.mjs`.
- Upgraded `.github/workflows/ci.yml` with `permissions: contents: read`, strict `npm audit --audit-level=high` (no `|| true`), lint steps, `mongo:7` service tests, Gitleaks secret scanning, CodeQL (`security-extended`), and expanded branch coverage. Updated `.github/dependabot.yml` to include `github-actions`.

---

## 4. Remaining Vulnerabilities and Release Blockers

1. **RELEASE BLOCKER — Historical MongoDB Credential Rotation (SEC-01):** Commit `bfd08a7` (`backend/.agents/audit.md` on Lineage B `origin/security-fixes` / `origin/main`) contains a `mongodb+srv://` URI. Confirm in MongoDB Atlas that the password has been rotated before any production deployment.
2. **HIGH (Transitive) — `dompurify@3.4.17` via `monaco-editor@0.58.0`:** Reported advisories `GHSA-qm7q-q8h9-jg8q` and `GHSA-hrxw-jjj6-2g2j` (`SAFE_FOR_TEMPLATES` bypass). Not force-overridden to avoid breaking pinned Monaco internals; monitor upstream `monaco-editor` release via Dependabot. Note: NexQode itself no longer calls `dangerouslySetInnerHTML` anywhere in `frontend/src/`.
3. **MODERATE (Dev-only) — `nodemon` → `minimatch`:** `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4` (requires `--force` downgrade to `nodemon@3.1.11`, avoided). Optional follow-up: migrate dev script to `node --watch index.js`.
4. **Unrelated `origin/main` Lineage B History:** Remote `origin/main` (`f2dd1c1`) shares no common ancestor with `integration/nexqode-consolidated` (`be0452f`). Cutover plan requires explicit owner approval.
5. **External Providers Not Live Locally:** Real MongoDB Atlas, SMTP delivery, Google/GitHub OAuth token exchange (`501`), and live Piston/Judge0 execution were not tested against live credentials locally.

---

## 5. Authentication Improvements

- Persistent MongoDB `AuthToken` model with SHA-256 hashing, TTL index, and atomic `findOneAndDelete` single-use consumption (`backend/services/authTokenStore.js`).
- Existing `RefreshSession` atomic rotation, replay/reuse detection, family revocation, and 15-minute in-memory access tokens preserved intact.
- Constant-time bcrypt dummy check on unknown emails in `POST /login`.
- CSRF `Origin` validation on both `POST /auth/refresh` and `POST /logout`.
- Dedicated rate limiters (`authLimiter`, `authRecoveryLimiter`, `refreshLimiter`).
- Complete account-deletion cascade across user collections.

---

## 6. Authorization Improvements

- Verified `adminOnly` enforces `403` and now emits `admin_access_denied` audit logs.
- Verified `POST /problems`, `/api/admin/*`, `/api/career/internships` (`POST`/`DELETE`), and `/api/contests` (`POST`) reject non-admins with `403`.
- Verified cross-user IDOR isolation via automated regression tests across `applications`, `interviews`, `messages`, `sessions`, and `assessments`.
- Verified `POST /problems` validates input with `.strict()` Zod schema (blocks mass assignment).

---

## 7. Database Security Improvements

- Added `AuthToken` schema with `unique: true` on `tokenHash` and MongoDB TTL auto-expiry (`expireAfterSeconds: 0`).
- Added MongoDB TTL auto-expiry on `RefreshSession.expiresAt`.
- Production mode remains strictly fail-closed (`503` when MongoDB is unavailable — never silently writes to `local_db.json`).
- **Backup & Recovery Procedure:**
  1. Enable MongoDB Atlas automated continuous backups (point-in-time recovery) with encrypted snapshots.
  2. Export periodic logical backups via `mongodump --uri="$MONGO_URI" --archive=nexqode-$(date -u +%Y%m%d).gz --gzip` stored in restricted object storage (never committed to Git).
  3. Test restores quarterly into an isolated staging database using `mongorestore --gzip --archive=...` and verify document counts and indexes before cutover.

---

## 8. Dependency Audit Results

| Package | Before Hardening | After Non-Force `npm audit fix` |
|---|---|---|
| **Backend** | 7 vulnerabilities (`3 critical`, `1 high`, `3 moderate`) | **2 vulnerabilities (`0 critical`, `0 high`, `2 moderate` — dev-only `nodemon` → `minimatch`)** |
| **Frontend** | 15 vulnerabilities (`1 critical`, `11 high`, `2 moderate`, `1 low`) | **2 vulnerabilities (`0 critical`, `1 high` `dompurify@3.4.17` pinned by `monaco-editor@0.58.0`, `1 moderate`)** |

Unused dependency removed: `@clerk/clerk-react` (7 packages removed). No `npm audit fix --force` was executed.

---

## 9. Secret Scan Results (No Values Displayed)

- Working tree (`integration/nexqode-consolidated`): **0** `mongodb+srv://` URIs in tracked non-markdown files; `.env` files are gitignored; `.env.example` contains placeholders only.
- Git history (`git log --all -S "mongodb+srv://" --oneline --name-only`): Confirmed **1** historical commit (`bfd08a7`, file `backend/.agents/audit.md` on Lineage B `origin/security-fixes` / `origin/main`).
- GitHub Actions now includes automated Gitleaks (`gitleaks/gitleaks-action@v2`, `fetch-depth: 0`) on future pushes/PRs.
- **No secret values were printed, copied, or committed.**

---

## 10. Backend and Frontend Test & Lint Results

| Check | Command | Result | Notes |
|---|---|---|---|
| Backend Lint | `npm --prefix backend run lint` | **PASS** | 61 files checked (`node --check`, conflict markers, `eval`/`new Function`) |
| Frontend Lint | `npm --prefix frontend run lint` | **PASS** | 48 files checked (conflict markers, `dangerouslySetInnerHTML`, `eval`/`new Function`, token in `localStorage`) |
| Backend Tests | `npm --prefix backend test` | **PASS (49/49)** | 0 fail, 0 skipped — includes new `tests/securityAudit.test.js` (5 test groups covering auth, persisted tokens, RBAC/IDOR, hidden tests, NoSQL injection, assessment expiry, AI quota/injection, SSRF/fail-closed judge) |
| Frontend Tests | `npm --prefix frontend test` | **PASS (18/18)** | 4 test files (`url.test.js`, `languages.test.js`, `session.test.js`, `profileFormat.test.js`) |
| Real MongoDB Suite | `npm --prefix backend run test:mongo` | **BLOCKED (local)** | No local MongoDB / Atlas unreachable; configured in CI `mongo:7` service |

---

## 11. Production Build Status

- `npm --prefix frontend run build` (`vite build`): verified after edits (see final chat output for exact module count & bundle sizes).

---

## 12. Real MongoDB Verification Status

- **Local:** **Not verified** (no local `mongod` service or Atlas DNS connectivity in sandbox).
- **CI:** `mongo:7` service container is configured in `.github/workflows/ci.yml` (`npm run test:mongo`).
- All `AuthToken` / `RefreshSession` dual-store tests passed locally against the isolated JSON fallback store (`LOCAL_DB_PATH` temp directory).

---

## 13. External Provider Limitations

- **SMTP email delivery:** Placeholder only; `devToken` is strictly suppressed when `NODE_ENV === 'production'`.
- **Google / GitHub OAuth:** CSRF `state` is now persisted atomically in `AuthToken`, while callback token exchange honestly returns `501` until live credentials are configured (Phase 5).
- **Piston / Judge0:** Public `emkc.org` Piston is whitelist-only; no live `PISTON_API_KEY` or `JUDGE0_API_KEY` configured locally. Contests remain honestly gated.
- **Gemini / Groq AI:** No live API keys configured in test env; endpoints cleanly return `503` when providers are unavailable (never fabricate verdicts or interview scores).

---

## 14. Files Modified / Added

- **Modified:**
  - `backend/models/PlatformModels.js`
  - `backend/routes/auth.js`
  - `backend/routes/ai.js`
  - `backend/routes/api.js`
  - `backend/routes/problems.js`
  - `backend/routes/assessments.js`
  - `backend/routes/interviews.js`
  - `backend/services/executionService.js`
  - `backend/middleware/rateLimiter.js`
  - `backend/index.js`
  - `backend/package.json` & `backend/package-lock.json`
  - `frontend/src/components/AIChatbot.jsx`
  - `frontend/src/pages/CareerHub.jsx`
  - `frontend/src/pages/CodingProfile.jsx`
  - `frontend/package.json` & `frontend/package-lock.json`
  - `.github/workflows/ci.yml`
  - `.github/dependabot.yml`
- **Added:**
  - `backend/services/authTokenStore.js`
  - `backend/scripts/lintCheck.js`
  - `backend/tests/securityAudit.test.js`
  - `frontend/src/utils/url.js`
  - `frontend/src/utils/url.test.js`
  - `frontend/scripts/lintCheck.mjs`
  - `SECURITY_AUDIT_REPORT.md`

---

## 15. Recommended Next Steps & Readiness Score

### Security Readiness Score: **8.0 / 10** *(codebase controls strong; held below 9.5 by external blockers)*

**Justification:**
- Core OWASP Top 10 / API Top 10 controls are implemented and regression-tested (`49/49` backend, `18/18` frontend, lint `PASS`, backend `0` Critical/High vulns, frontend `0` Critical vulns, no `dangerouslySetInnerHTML`, persisted single-use auth tokens, CSRF protection, SSRF allowlist, AI prompt separation & per-user quota, strict CI gates).
- Deductions (`-2.0`):
  - `-1.0`: Unconfirmed MongoDB Atlas password rotation for historical commit `bfd08a7`.
  - `-0.5`: `authSessions.mongo.test.js` and `AuthToken` MongoDB TTL/atomicity not yet executed against a live `mongo:7` instance.
  - `-0.5`: Remaining transitive `dompurify@3.4.17` (High, pinned by `monaco-editor@0.58.0`) and dev-only `nodemon`/`minimatch` (Moderate), plus live SMTP/OAuth/Judge providers deferred to Phase 5.

### Recommended Next Steps
1. **Confirm MongoDB Atlas password rotation** immediately (clears release blocker SEC-01).
2. **Push `integration/nexqode-consolidated` (after owner approval)** to trigger GitHub Actions CI with `mongo:7`, Gitleaks, CodeQL, and strict `npm audit --audit-level=high`.
3. **Monitor `monaco-editor` updates** via Dependabot for patched `dompurify`, and optionally replace `nodemon` with `node --watch index.js`.
4. **Proceed to Phase 5:** Integrate live SMTP, Google/GitHub OAuth token exchange, and a self-hosted Piston/Judge0 instance.
