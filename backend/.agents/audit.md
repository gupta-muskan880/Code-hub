# NexQode Security Audit

**Date**: 2026-11-30  
**Auditor**: Automated security audit step  
**Scope**: backend routes, middleware, models, frontend Interview page

---

## Issue 1: POST /api/submit — hidden test cases included in judging

**Status**: ALREADY FIXED  
**Evidence**:
```js
// routes/execute.js — POST /api/submit
const testCases = [
  ...(problem.sampleTestCases || []).map(tc => ({ ...tc.toObject(), hidden: false })),
  ...(problem.hiddenTestCases || []).map(tc => ({ ...tc.toObject(), hidden: true })),
];
```
Both `sampleTestCases` and `hiddenTestCases` are merged into `testCases` before the `judgeTestCases` call. The judge runs all of them. Hidden test-case expected output is withheld from the response (`expectedOutput: tc.hidden ? undefined : tc.expectedOutput` in `services/execution.js`).  
**Action needed**: None — issue is fully resolved.

---

## Issue 2: POST /api/submission (legacy route) — accepts client-controlled `status`

**Status**: CONFIRMED  
**Evidence**:
```js
// routes/execute.js — POST /api/submission
router.post("/submission", protect, async (req, res) => {
  try {
    const { problemId, code, language, status, runtime, memory } = req.body;
    const sub = await Submission.create({
      userId: req.user.id, problemId, code, language, status, runtime, memory,
    });
    res.status(201).json(sub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
```
The `status` field is taken directly from `req.body` and stored without any server-side judging. A logged-in user can POST `{ status: "Accepted" }` to record a fake accepted submission.  
**Action needed**: Remove this endpoint entirely, or strip the `status` field and require the caller to use `POST /api/submit` for any judged submission. If the frontend still calls this route for non-judged logging, at minimum hardcode `status` to a neutral value (e.g. `"Saved"`) and never accept it from the client.

---

## Issue 3: POST /signup — accepts `role` from client

**Status**: ALREADY FIXED  
**Evidence**:
```js
// routes/auth.js — signupSchema
const signupSchema = z.object({
  username: z.string().min(2).max(32).regex(/^[a-zA-Z0-9_]+$/, "Alphanumeric and underscore only"),
  email:    z.string().email().max(255),
  password: z.string().min(6).max(128),
});

// and in the route handler:
const user = new User({ username, email, password, role: "user" });
```
The Zod schema does not include a `role` field, so any client-supplied `role` is stripped before it reaches `parsed.data`. The `User` is then constructed with `role: "user"` hardcoded — no escalation path exists.  
**Action needed**: None — issue is fully resolved.

---

## Issue 4: JWT_SECRET not validated in production

**Status**: CONFIRMED  
**Evidence**:  
No guard exists anywhere in `index.js`, `middleware/auth.js`, or any startup code that checks:
- whether `JWT_SECRET` is set at all, or
- whether it matches a known weak/default value when `NODE_ENV === "production"`.

The `.env` file on disk uses the weak, guessable default `codehub_super_secret_jwt_key_2024`:
```
JWT_SECRET=codehub_super_secret_jwt_key_2024
```
If this value is ever used in production (or if `JWT_SECRET` is simply unset), tokens signed with it are trivially forgeable.  
**Action needed**:  
1. Add a startup check in `index.js` (before `app.listen`):
   ```js
   if (process.env.NODE_ENV === "production") {
     const knownDefaults = ["change_me_to_a_long_random_string", "codehub_super_secret_jwt_key_2024"];
     if (!process.env.JWT_SECRET || knownDefaults.includes(process.env.JWT_SECRET) || process.env.JWT_SECRET.length < 32) {
       console.error("FATAL: JWT_SECRET is missing or is a known default. Set a strong secret before running in production.");
       process.exit(1);
     }
   }
   ```
2. Rotate `JWT_SECRET` in the production environment and invalidate all existing tokens.  
3. Ensure `.env` is in `.gitignore` and never committed. Verify the GROQ API key and MongoDB credentials in `.env` have not been exposed in git history (they appear as real credentials — rotate them immediately if this file was ever pushed).

---

## Issue 5: GET /api/leaderboard — hardcoded fictional users

**Status**: ALREADY FIXED  
**Evidence**:
```js
// index.js — GET /api/leaderboard
app.get("/api/leaderboard", async (req, res) => {
  try {
    const leaders = await UserData.find()
      .sort({ "solvedProblems.length": -1 })
      .limit(10)
      .lean();
    const userIds = leaders.map(l => l.userId);
    const users = await User.find({ _id: { $in: userIds } }).select("username email");
    const result = leaders.map((l, i) => {
      const user = users.find(u => u._id.toString() === l.userId);
      return { rank: i + 1, username: user?.username || "Anonymous", solved: l.solvedProblems?.length || 0, streak: l.streak || 0 };
    });
    res.json(result);
  } catch {
    res.status(500).json({ error: "Leaderboard unavailable" });
  }
});
```
The leaderboard is built entirely from live database records. No hardcoded fictional user objects are injected into the response.  
**Action needed**: None — issue is fully resolved.

---

## Issue 6: `endInterview()` in Interview.jsx — hardcoded score and verdict

**Status**: CONFIRMED  
**Evidence**:
```js
// frontend/src/pages/Interview.jsx — endInterview()
const endInterview = () => {
  window.speechSynthesis.cancel()
  setFeedback({
    total: 72,
    verdict: 'HIRE',
    technical: 75, technicalFeedback: 'Good use of HashMap for O(n) solution. Edge case handling was adequate.',
    communication: 70, communicationFeedback: 'Clear explanation of approach. Could improve by asking more clarifying questions upfront.',
    logical: 72, logicalFeedback: 'Correctly identified the optimal approach after initial hint. Good problem decomposition.',
    problemSolving: 75, codingStyle: 68, optimization: 72, edgeCases: 65,
    strengths: [ ... ],
    improvements: [ ... ],
    edgeCases_table: [ ... ]
  })
}
```
Every interview session ends with a fixed score of 72, verdict `'HIRE'`, and identical pre-written feedback regardless of what the candidate said or coded. No call to `POST /ai/interview` or any other backend endpoint is made when the interview ends.  
**Action needed**: Replace `endInterview` with a call to `POST /ai/interview` that sends the full conversation history and the submitted code, asking the AI to return structured JSON feedback. Parse the response and pass it to `setFeedback`. The backend `POST /ai/interview` endpoint and Zod schema already accept `history` and `problem`, so no backend changes are required.

---

## Issue 7: Problem API — hidden test cases exposure

**Status**: ALREADY FIXED  
**Evidence**:
```js
// routes/problems.js

// GET /problems
const problems = await Problem.find().select("-hiddenTestCases");

// GET /problems/search
const problems = await Problem.find(filter).select("-hiddenTestCases").limit(100);

// GET /problems/:id
const problem = await Problem.findById(req.params.id).select("-hiddenTestCases");

// GET /daily-challenge (index.js)
const problem = await Problem.findOne().skip(index).select("-hiddenTestCases");
```
All four public read paths — list, search, single problem, and daily challenge — apply `.select("-hiddenTestCases")`. The admin `POST /problems` route returns the full document after creation, but that route is protected by `adminOnly` middleware, so only admins receive the hidden cases there.  
**Action needed**: None — issue is fully resolved.

---

## Additional finding: `.env` contains real credentials

**Status**: CONFIRMED — out of scope for the seven issues above, but critical  
**Evidence** (`backend/.env`):
```
MONGO_URI=mongodb+srv://muskan_db_user:muskanG7317@cluster0.rdacdtc.mongodb.net/...
GROQ_API_KEY=<REDACTED - rotate this key>
JWT_SECRET=codehub_super_secret_jwt_key_2024
```
The `.env` file holds a real Atlas connection string with username and password, a live Groq API key, and a weak JWT secret. If this file was ever committed to the repository, all three credentials are compromised.  
**Action needed**:  
1. Check git history: `git log --all --full-history -- backend/.env`. If the file appears, the credentials are in the history and must be rotated.  
2. Add `backend/.env` to `.gitignore` immediately if not already present.  
3. Rotate the MongoDB Atlas password, the Groq API key, and the JWT secret.

---

## Summary

| # | Issue | Status |
|---|-------|--------|
| 1 | POST /api/submit judges all test cases | ALREADY FIXED |
| 2 | POST /api/submission accepts client-controlled status | **CONFIRMED — needs fix** |
| 3 | POST /signup accepts role from client | ALREADY FIXED |
| 4 | JWT_SECRET not validated in production | **CONFIRMED — needs fix** |
| 5 | Leaderboard hardcoded fictional users | ALREADY FIXED |
| 6 | endInterview() uses hardcoded scores | **CONFIRMED — needs fix** |
| 7 | Problem API exposes hiddenTestCases | ALREADY FIXED |
| + | .env contains real credentials | **CONFIRMED — rotate immediately** |
