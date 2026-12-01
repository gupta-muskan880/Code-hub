# NexQode — Phase 0 Report

> Exploration date: Phase 0 planning agent run.
> All findings are based on actual file reads — no assumptions made.

---

## 1. Feature Status Summary

| Feature | Sub-features Total | Implemented | Partial | Missing |
|---|---|---|---|---|
| Feature 1: Universal Coding Profile | 10 | 0 | 0 | 10 |
| Feature 2: SQL Playground | 9 | 0 | 0 | 9 |
| Feature 3: Interactive Code Visualizer | 9 | 0 | 0 | 9 |
| Feature 4: Adaptive AI Interview | 12 | 2 | 5 | 5 |
| Feature 5: AI Mistake Memory | 7 | 0 | 0 | 7 |
| Feature 6: Internship Hub + Application Tracker | 8 | 0 | 0 | 8 |
| **Total** | **55** | **2** | **5** | **48** |

**Notes on partial counts:**
- Feature 4 "Implemented" items: Monaco editor in interview, interview timer UI.
- Feature 4 "Partial" items: basic interview conversation loop exists; FeedbackDashboard parses AI JSON; voice uses Web Speech API in AIChatbot (not in Interview.jsx); category selection is single (DSA problem only); structured AI response has no zod validation.

---

## 2. Total API Endpoint Count

| Source | Count |
|---|---|
| Existing endpoints (read from code) | 35 |
| Phase 1 — Universal Coding Profile (new) | 7 |
| Phase 2 — Internship Hub (new) | 7 |
| Phase 3 — Code Visualizer (new) | 5 |
| Phase 4 — SQL Playground (new) | 7 |
| Phase 5 — AI Mistake Memory (new) | 5 |
| Phase 6 — Adaptive AI Interview (new) | 6 |
| **Total after all phases** | **72** |

---

## 3. Total Model Count

| Source | Count | Model Names |
|---|---|---|
| Existing models | 5 | User, Problem, UserData, Submission (inline), RevisionSchedule, Message |
| Phase 1 | 2 | ConnectedProfile, CodingStatsSnapshot |
| Phase 2 | 2 | InternshipListing, InternshipApplication |
| Phase 3 | 2 | VisualizerProgress, SavedVisualization |
| Phase 4 | 3 | SQLProblem, SQLTestCase, SQLSubmission |
| Phase 5 | 1 | MistakeRecord |
| Phase 6 | 3 | InterviewSession, InterviewMessage, InterviewEvaluation |
| **Total after all phases** | **18** | |

> Note: `Submission` is currently an inline Mongoose schema inside `backend/routes/execute.js`. It should be extracted to `backend/models/Submission.js` during Phase 7 cleanup for consistency with the other models.

---

## 4. Top 3 Risks and Mitigations

### Risk 1: SQL Sandbox Escape (Phase 4)
**Severity**: Critical
**Description**: `better-sqlite3` runs in the Node.js process. A malicious user could submit a query using `.load('malicious.so')`, `ATTACH DATABASE('/etc/passwd')`, or `PRAGMA writable_schema=ON` to escape the sandbox, read server files, or corrupt the database.
**Mitigation**:
1. Block all non-SELECT statements at the string level before execution (regex check for `DROP`, `CREATE`, `INSERT`, `UPDATE`, `DELETE`, `ATTACH`, `PRAGMA writable_schema`, `.load`).
2. Create the in-memory SQLite database with read-only WAL mode; never use a file path.
3. Wrap execution in a 5-second timeout using `setTimeout` + a kill signal to the SQLite query.
4. Limit result rows to 1000 at the query level (`LIMIT 1000`) appended server-side.
5. Add integration tests in Phase 7 that assert each blocked operation returns HTTP 400.

### Risk 2: SSRF via Platform Sync (Phase 1)
**Severity**: High
**Description**: If `platformSync.js` passed a user-supplied `profileUrl` to `axios.get()`, an attacker could make the server fetch internal metadata endpoints (AWS IMDS: `169.254.169.254`), internal services, or large files.
**Mitigation**:
1. `platformSync.js` only calls hardcoded domain URLs (`api.github.com` and `codeforces.com/api`). The `profileUrl` stored in `ConnectedProfile` is display-only — it is never passed to any server-side HTTP call.
2. Username is validated against `^[a-zA-Z0-9_.-]+$` before interpolation into API path.
3. Code review gate: verify no `fetch(req.body.url)` or `axios.get(profile.profileUrl)` pattern exists in the service.

### Risk 3: Analytics Page Leaking Mock Data as Real (Existing — Phase 7)
**Severity**: Medium
**Description**: `Analytics.jsx` currently renders entirely hardcoded mock data (read confirmed: `const dailyActivity = [...]`, `const difficultyData = [...]`, etc.). Users see fake statistics presented as their own, which is misleading and could erode trust.
**Mitigation**:
1. Phase 7 replaces all mock constants in `Analytics.jsx` with real API calls to `GET /api/analytics` (the endpoint already exists and returns real submission data).
2. Add a loading state and empty-state display when the user has no submissions yet.
3. Prioritize this in Phase 7 — it is a correctness issue affecting all existing users.

---

## 5. Recommendation for Phase 1 Starting Point

**Start with: `backend/models/ConnectedProfile.js`**

**Why**: Every subsequent Phase 1 task depends on this model existing. The route (`profile.js`), the sync service (`platformSync.js`), and the frontend page all reference `ConnectedProfile`. Creating the model first lets the implementer test the MongoDB schema (indexes, unique constraints) independently before wiring routes.

**Second file**: After the model, create `backend/services/platformSync.js` with the GitHub API fetch logic. This is the only net-new integration in Phase 1 that could surface unexpected issues (CORS from server, rate limit behavior, response schema changes) — flush those out early before building the full route layer.

**Third file**: `backend/routes/profile.js`, which depends on both the model and the sync service.

**Concrete first command after creating the model**:
```bash
cd "c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\backend"
node -e "
  require('dotenv').config();
  const mongoose = require('mongoose');
  const ConnectedProfile = require('./models/ConnectedProfile');
  mongoose.connect(process.env.MONGO_URI).then(async () => {
    const doc = await ConnectedProfile.create({
      userId: new mongoose.Types.ObjectId(),
      platform: 'github',
      username: 'testuser'
    });
    console.log('Model OK:', doc._id);
    await mongoose.disconnect();
  });
"
```

---

## 6. Confirmation

**NO application code was modified during Phase 0.**

The only files written during Phase 0 are the four planning documents:
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\requirements.md`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\design.md`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\tasks.md`
- `c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub\phase0-report.md`

No models, routes, components, pages, middleware, services, or configuration files in the application were created or modified.
