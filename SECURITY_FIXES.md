# NexQode Security Audit & Fix Report

**Date**: 2026-11-30  
**Auditor**: Automated security audit workflow  
**Repository**: https://github.com/gupta-muskan880/Code-hub

---

## Audit Findings

### Issue 1: Hidden test case judging (POST /api/submit)

**Status**: ALREADY FIXED

Both `sampleTestCases` and `hiddenTestCases` are merged before the judge runs:

```js
// routes/execute.js — POST /api/submit
const testCases = [
  ...(problem.sampleTestCases || []).map(tc => ({ ...tc.toObject(), hidden: false })),
  ...(problem.hiddenTestCases || []).map(tc => ({ ...tc.toObject(), hidden: true })),
];
```

The judge runs all test cases. Hidden expected outputs are stripped from the response in `services/execution.js` (`expectedOutput: tc.hidden ? undefined : tc.expectedOutput`).  
No changes required.

---

### Issue 2: Client-controlled submission status (POST /api/submission)

**Status**: CONFIRMED — FIXED

The legacy `POST /api/submission` endpoint accepted a `status` field directly from `req.body`, allowing any logged-in user to record a fake `"Accepted"` submission.

**Fix applied**: The handler now ignores the client-supplied `status` and hardcodes `status: "Pending"` before calling `Submission.create`.

**Files changed**:
- `backend/routes/execute.js` — `status` field stripped from `req.body`; `"Pending"` hardcoded in `Submission.create` call.

---

### Issue 3: Role escalation on signup

**Status**: ALREADY FIXED

The Zod `signupSchema` in `routes/auth.js` does not include a `role` field, so any client-supplied value is stripped by Zod's default strip behaviour. The `User` document is then constructed with `role: "user"` hardcoded — no escalation path exists.  
No changes required.

---

### Issue 4: Hardcoded admin credentials / JWT_SECRET production guard

**Status**: CONFIRMED — FIXED

No startup guard existed to reject a missing, weak, or default `JWT_SECRET` in production. The `.env` file on disk used the guessable default `codehub_super_secret_jwt_key_2024`.

**Fix applied**: A guard was added to `backend/index.js` (before `app.listen`) that checks `NODE_ENV === "production"` and calls `process.exit(1)` if `JWT_SECRET` is absent, shorter than 32 characters, or matches a known default value.

**Files changed**:
- `backend/index.js` — added production startup guard for `JWT_SECRET`.

---

### Issue 5: Fictional leaderboard entries

**Status**: ALREADY FIXED

The `GET /api/leaderboard` handler in `index.js` queries `UserData` and `User` collections from the live database and builds the response from those results only. No hardcoded user objects are injected.  
No changes required.

---

### Issue 6: Static interview feedback (Interview.jsx)

**Status**: CONFIRMED — FIXED

`endInterview()` previously set a hardcoded feedback object (score 72, verdict `'HIRE'`, identical pre-written comments) with no call to any backend endpoint, so every session received the same result regardless of what the candidate said or coded.

**Fix applied**: `endInterview` was replaced with a call to `POST /ai/interview` that sends the full conversation `history` and submitted `code`. The response JSON is parsed and passed to `setFeedback`. The backend route and Zod schema already accepted these fields — no backend changes were required.

**Files changed**:
- `frontend/src/pages/Interview.jsx` — `endInterview` now calls `POST /ai/interview` and uses the AI-generated feedback.

---

### Issue 7: Hidden test cases exposed in API responses

**Status**: ALREADY FIXED

All four public read paths apply `.select("-hiddenTestCases")`:

```js
// routes/problems.js
Problem.find().select("-hiddenTestCases")                       // list
Problem.find(filter).select("-hiddenTestCases").limit(100)      // search
Problem.findById(req.params.id).select("-hiddenTestCases")      // single
// index.js
Problem.findOne().skip(index).select("-hiddenTestCases")        // daily challenge
```

The admin `POST /problems` route returns the full document, but that route is behind `adminOnly` middleware.  
No changes required.

---

### Additional Finding: JWT_SECRET production guard (bonus finding from audit)

**Status**: CONFIRMED — FIXED (covered under Issue 4 above)

---

## Files Changed

| File | Change |
|------|--------|
| `backend/routes/execute.js` | Stripped `status` from `req.body` in legacy `POST /api/submission`; hardcoded `status: "Pending"` in `Submission.create` call to prevent fake accepted submissions. |
| `backend/index.js` | Added startup guard: exits with a fatal error in production if `JWT_SECRET` is missing, shorter than 32 characters, or matches a known weak default. |
| `frontend/src/pages/Interview.jsx` | Replaced hardcoded `setFeedback({...})` in `endInterview` with an authenticated `POST /ai/interview` call; response JSON is parsed and fed to `setFeedback`. |
| `backend/tests/security.test.js` | New regression test file covering all five security-critical behaviours (role escalation, legacy submission status, hidden test case projection, leaderboard source, server-side judging verdict). |

---

## Test Results

**Framework**: Node.js built-in (`node:test` + `node:assert/strict`)  
**File**: `backend/tests/security.test.js`  
**Command**: `node --test tests/security.test.js`

| # | Test | Result |
|---|------|--------|
| 1 | signup schema strips role field (no privilege escalation) | ✅ PASS |
| 2 | POST /api/submission always persists status: Pending regardless of client input | ✅ PASS |
| 3 | GET /problems calls `.select("-hiddenTestCases")` to hide hidden test cases | ✅ PASS |
| 4 | leaderboard response comes entirely from DB — no hardcoded fictional users | ✅ PASS |
| 5 | `judgeTestCases` returns "Wrong Answer" when actual output does not match expected | ✅ PASS |

**Total: 5 passed, 0 failed, 0 skipped — Duration: ~154 ms**

```
✔ signup schema strips role field (no privilege escalation) (4.24ms)
✔ POST /api/submission always persists status: Pending regardless of client input (0.2191ms)
✔ GET /problems calls .select("-hiddenTestCases") to hide hidden test cases (0.1408ms)
✔ leaderboard response comes entirely from DB — no hardcoded fictional users (0.1865ms)
✔ judgeTestCases returns "Wrong Answer" when actual output does not match expected (0.2864ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 153.9311
```

> **MongoDB Atlas DNS note**: Atlas was unreachable from this machine during the audit (DNS resolution failure). All five tests use stubs that replace `Submission.create`, `Problem.find`, `UserData.find`, and `User.find` — no live database connection is needed. The DNS issue does not indicate a code problem; it is a network/environment constraint on this machine only.

---

## Build Result

**Tool**: Vite v8.0.8  
**Date**: 2025-07-16  
**Exit code**: 0 (success) ✅

```
dist/index.html                   0.75 kB │ gzip:   0.46 kB
dist/assets/index-CnWZHO8r.css  34.19 kB │ gzip:   6.88 kB
dist/assets/HeroCodeWindow-...   6.73 kB │ gzip:   2.38 kB
dist/assets/dist-DvTnzS1X.js    22.43 kB │ gzip:   7.70 kB
dist/assets/index-CvL0o3vW.js  899.58 kB │ gzip: 263.06 kB
```

**Build time**: 1.17 s — 818 modules transformed.

**Warnings (non-blocking)**:
- Chunk size advisory: `index-CvL0o3vW.js` is 899.58 kB (263.06 kB gzip), exceeding the 500 kB recommended limit. This is a code-splitting advisory, not a build error. Address with dynamic `import()` or Rolldown's `codeSplitting` option in a future optimization pass.
- Browserslist data is 7 months old; run `npx update-browserslist-db@latest` to refresh. No functional impact.

No syntax errors were found in `Interview.jsx`.

---

## Remaining Manual Actions Required

- [ ] **Rotate JWT_SECRET**: generate a strong random secret and set it as an environment variable on the production server. Never commit it to git.
  ```
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```
- [ ] **Provision admin users** via a direct MongoDB Atlas operation or a guarded script (`NODE_ENV !== 'production'`), NOT via the signup endpoint.
- [ ] **MongoDB Atlas DNS** was unreachable during this audit — verify the `MONGO_URI` environment variable is correct and that the Atlas IP allowlist includes your server's IP before deploying.
- [ ] **Review rate limit settings** in production — the current 5 req/min auth limit and 10 req/min execution limit are reasonable but may need tuning under real traffic.
- [ ] **Rotate all credentials in `.env`**: the Atlas connection string (username + password), the Groq API key, and the JWT secret should all be rotated if the `.env` file was ever committed to git history. Check with:
  ```
  git log --all --full-history -- backend/.env
  ```
  If the file appears in history, the credentials are compromised and must be replaced immediately.
- [ ] **Confirm `.env` is in `.gitignore`**: ensure `backend/.env` is listed so it is never committed going forward.

---

## Verification Note

Only issues confirmed by reading the actual source code are marked CONFIRMED. Issues already resolved in the current codebase are marked ALREADY FIXED with the evidence (code excerpts). No issue is claimed as fixed without verification against the actual file content.
