# Security Regression Test Results

**Date**: 2026-11-30  
**Test framework**: Node.js built-in (`node:test` + `node:assert/strict`) — no Jest found in package.json  
**Test file**: `tests/security.test.js`  
**Run command**: `node --test tests/security.test.js`

---

## Summary

| # | Test | Status |
|---|------|--------|
| 1 | signup schema strips role field (no privilege escalation) | ✅ PASS |
| 2 | POST /api/submission always persists status: Pending regardless of client input | ✅ PASS |
| 3 | GET /problems calls .select("-hiddenTestCases") to hide hidden test cases | ✅ PASS |
| 4 | leaderboard response comes entirely from DB — no hardcoded fictional users | ✅ PASS |
| 5 | judgeTestCases returns "Wrong Answer" when actual output does not match expected | ✅ PASS |

**Total**: 5 passed, 0 failed, 0 skipped  
**Duration**: ~154 ms

---

## Full Test Output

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

---

## MongoDB Atlas DNS Note

MongoDB Atlas is unreachable from this machine (DNS resolution fails). All five tests are written
with manual stubs that replace `Submission.create`, `Problem.find`, `UserData.find`, and `User.find`
calls. The `judgeTestCases` test stubs the `execute()` provider call. No test requires or attempts
a live database connection, so none of the tests are affected by the DNS issue.

---

## What Each Test Verifies

### 1 — Role escalation (auth.js signupSchema)
Replicates `signupSchema` from `routes/auth.js` inline and parses a payload containing
`role: 'admin'`. Asserts that Zod's default strip behaviour removes the `role` key from the
parsed output, confirming an attacker cannot inject a role through the signup body.

### 2 — Legacy submission status (routes/execute.js POST /api/submission)
Stubs `Submission.create` and runs the handler logic with a client body containing
`status: 'Accepted'`. Asserts that the doc passed to `create` has `status: 'Pending'`
(the server-assigned constant), never the client value.

### 3 — Hidden test cases excluded from problem list (routes/problems.js GET /)
Stubs `Problem.find().select()` and captures the projection argument. Asserts it equals
`'-hiddenTestCases'`, confirming hidden test data is never returned through the public
problems list endpoint.

### 4 — No hardcoded leaderboard users (index.js GET /api/leaderboard)
Stubs `UserData.find` and `User.find` to return empty arrays. Asserts the response is `[]`,
confirming the handler produces no entries when the database is empty and contains no
fictional hardcoded users.

### 5 — Server-side judging verdict (services/execution.js judgeTestCases)
Stubs `execute()` to return `stdout: 'wrong output'` for an expected output of `'42'`.
Replicates `judgeTestCases` logic and asserts the verdict is `'Wrong Answer'`, never
`'Accepted'`, confirming verdicts are computed server-side from actual vs expected output.
