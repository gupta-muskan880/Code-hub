# Implementation Plan — Phase 1 Universal Coding Profile

> Grounded in codebase read on this run. Backend: Express 5 / Mongoose 9 / Zod 4 / CommonJS.
> Frontend: React 19 / Vite 8 / React Router v7 / Tailwind 3 / axios already installed.
> No new npm packages needed in frontend. Backend has no `axios` yet — Step 3 notes the
> `node-fetch`-style pattern in `services/execution.js`; we use the Node 18+ built-in `fetch`
> with `AbortController` so no new backend npm install is required.
> Test runner: `node --test` (already in backend/package.json scripts as `test:phase1`).

---

- [ ] 1. Create `backend/models/ConnectedProfile.js`
      Define Mongoose schema with fields: `userId` (ObjectId ref 'User', required, indexed),
      `platform` (String enum ['github','codeforces','leetcode','gfg','hackerrank','codechef'], required),
      `username` (String, required, trim, maxlength 100), `profileUrl` (String — display only, never
      passed to HTTP calls), `isPublic` (Boolean, default true), `syncEnabled` (Boolean, default true),
      `lastSyncedAt` (Date), timestamps: true. Add compound unique index `{ userId: 1, platform: 1 }`.
      Follow the same module.exports pattern as `backend/models/User.js`.
      Files: `backend/models/ConnectedProfile.js`
      Verify: `cd backend && node -e "const m = require('./models/ConnectedProfile'); console.log(m.modelName)"` — prints `ConnectedProfile` with no errors.

- [ ] 2. Create `backend/models/CodingStatsSnapshot.js`
      Define Mongoose schema with fields: `userId` (ObjectId ref 'User', required, indexed),
      `platform` (String enum same 6 values, required), `snapshotDate` (Date, default Date.now,
      required), `totalSolved` (Number, default 0), `easySolved` (Number, default 0),
      `mediumSolved` (Number, default 0), `hardSolved` (Number, default 0),
      `contestRating` (Number, default null), `contestRank` (Number, default null),
      `globalRank` (Number, default null), `contributions` (Number, default null),
      `publicRepos` (Number, default null), `followers` (Number, default null),
      `rawData` (Schema.Types.Mixed). Add index `{ userId: 1, platform: 1, snapshotDate: -1 }`.
      Timestamps: true.
      Files: `backend/models/CodingStatsSnapshot.js`
      Verify: `cd backend && node -e "const m = require('./models/CodingStatsSnapshot'); console.log(m.modelName)"` — prints `CodingStatsSnapshot` with no errors.

- [ ] 3. Create `backend/services/platformSync.js`
      Uses Node 18+ built-in `fetch` with `AbortController` (no new npm package).
      Implement three exported functions:

      **`syncGitHub(userId, username)`**
      - Validate `username` with `/^[a-zA-Z0-9_.-]+$/`; throw `Error('Invalid username')` if fails.
      - Set `AbortController` + `setTimeout(8000)` before every fetch call.
      - `GET https://api.github.com/users/${username}` with headers
        `{ 'User-Agent': 'NexQode-App', 'Accept': 'application/vnd.github.v3+json' }`.
        If `process.env.GITHUB_TOKEN` exists, add `Authorization: Bearer ${process.env.GITHUB_TOKEN}`.
      - On 404 throw `Error('GitHub user not found')`. On 429 throw `Error('GitHub rate limit exceeded')`.
      - Also `GET https://api.github.com/users/${username}/repos?per_page=100&sort=updated` (same timeout/headers).
      - Create a `CodingStatsSnapshot` document with `publicRepos`, `followers` from API response.
      - Return `{ publicRepos, followers, name, avatarUrl, profileUrl }`.

      **`syncCodeforces(userId, username)`**
      - Validate `username` with same regex; throw if invalid.
      - `GET https://codeforces.com/api/user.info?handles=${username}` with 8000ms timeout.
      - On non-OK or `status !== 'OK'` throw descriptive error.
      - Extract `maxRating`, `rank`, `contribution` from `response.result[0]`.
      - Create a `CodingStatsSnapshot` with `contestRating: maxRating`, `contributions: contribution`.
      - Return `{ rating: maxRating, rank, contribution }`.

      **`syncPlatform(userId, platform, username)`**
      - Validate `platform` is in the allowed enum; throw if not.
      - Dispatch to `syncGitHub` or `syncCodeforces` for those two platforms.
      - For `leetcode`, `gfg`, `hackerrank`, `codechef`: return
        `{ manual: true, message: 'Manual sync only — no official public API available' }`.
      - Catch all errors; return `{ error: err.message }` without crashing the process.

      SECURITY: No user-supplied URL is ever passed to `fetch`. `profileUrl` field from the DB is
      never used as a fetch target. Only the two hardcoded domain prefixes are reachable.
      Files: `backend/services/platformSync.js`
      Verify: `cd backend && node -e "const s = require('./services/platformSync'); s.syncPlatform('id','leetcode','user').then(r => console.log(r.manual))"` — prints `true`.

- [ ] 4. Create `backend/routes/profile.js` and mount it in `backend/index.js`

      **Routes to implement** (all protected with `const { protect } = require('../middleware/auth')`):

      Apply `express-rate-limit` inline: 20 req/min for sync routes, 60 req/min for read routes.
      Use `zod` for body/param validation — schema: connect body
      `{ platform: z.enum([...6 values...]), username: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_.-]+$/) }`.

      - `GET /api/profile/platforms` — find all `ConnectedProfile` docs where `userId === req.user.id`.
      - `POST /api/profile/connect` — validate body; upsert `ConnectedProfile` with
        `{ userId: req.user.id, platform, username }` using `{ upsert: true, new: true, setDefaultsOnInsert: true }`.
      - `DELETE /api/profile/disconnect/:platform` — validate platform param against enum;
        delete `ConnectedProfile` for `{ userId: req.user.id, platform }`.
      - `POST /api/profile/sync/:platform` — validate platform param; call `syncPlatform`;
        on success update `ConnectedProfile.lastSyncedAt = new Date()`; return result.
      - `GET /api/profile/stats` — find latest `CodingStatsSnapshot` per platform for `req.user.id`
        using aggregation `$sort snapshotDate -1, $group by platform, $first`.
      - `GET /api/profile/public/:userId` — no `protect`; find `ConnectedProfile` where
        `{ userId, isPublic: true }`; also return latest snapshots for those platforms.
      - `GET /api/profile/github/repos` — `protect`; look up stored GitHub username for `req.user.id`;
        validate it with regex; call `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`
        with same headers/token as `platformSync.js`; return repo array.

      **Mount in `backend/index.js`**: Add this single line after the last existing `app.use(...)` route
      mount (after `app.use('/api/placement', ...)`), before the daily-challenge and analytics inline routes:
      ```js
      app.use('/api/profile', require('./routes/profile'));
      ```
      Do NOT modify any existing route or middleware.

      Files: `backend/routes/profile.js`, `backend/index.js`
      Verify: `cd backend && node -e "require('./routes/profile'); console.log('profile route loaded')"` — prints without error.

- [ ] 5. Create `frontend/src/pages/UniversalProfile.jsx`

      Import `useAuth` from `'../context/AuthContext'` — provides `{ user, token }`.
      Import `axios` from `'axios'` (already in frontend/package.json).
      Import `Github` from `'lucide-react'`.
      API base: `http://localhost:5000`. All axios calls use header
      `{ Authorization: \`Bearer ${token}\` }`.

      **Layout**: `className="pt-16 bg-nx-bg min-h-screen"`.

      **Section 1 — Platform Connections** (title: "Connected Platforms"):
      Grid: `grid-cols-2 md:grid-cols-3 lg:grid-cols-6`. Six platform cards (GitHub, Codeforces,
      LeetCode, GeeksforGeeks, HackerRank, CodeChef):
      - GitHub icon: `<Github />` from lucide-react; others: styled `<div>` with colored text
        abbreviations (CF = blue, LC = orange, GFG = green, HR = teal, CC = red).
      - Status badge: "Connected" (green) or "Not Connected" (gray).
      - If connected: show username and `lastSyncedAt` formatted as relative time.
      - Connect form: inline `<input>` for username + "Connect" button (calls POST /api/profile/connect).
      - Disconnect button (calls DELETE /api/profile/disconnect/:platform).
      - `github` and `codeforces` only: "Sync Now" button when connected (calls POST /api/profile/sync/:platform);
        show spinner during sync.
      - `leetcode`, `gfg`, `hackerrank`, `codechef`: "Manual Stats" badge (no sync button).
      - Use only `bg-nx-bg`, `bg-nx-card`, `text-nx-cyan`, `border-nx-border`, `text-nx-text`,
        `text-nx-muted`, `font-display` Tailwind classes. No hardcoded hex colors.

      **Section 2 — Stats Overview**:
      Cards per connected platform showing latest snapshot from GET /api/profile/stats:
      - GitHub: Public Repos, Followers.
      - Codeforces: Rating, Rank, Contribution.
      - Others: Total Solved (editable input), Contest Rating (editable input) with
        "Save" button calling a PATCH-like upsert (POST /api/profile/connect updates the profile;
        for stats use POST a manual snapshot — implemented as a plain POST to /api/profile/connect
        with extra fields stored in rawData, or simply show the current snapshot value editably
        and POST to /api/profile/connect on save). **Decision**: Since no manual-stats endpoint
        exists in this phase's route spec, store edited values in `rawData` via a new snapshot
        created by calling `POST /api/profile/sync/:platform` — but that returns `manual: true`.
        Instead, the editable fields call `POST /api/profile/connect` which upserts and doesn't
        store stats. **Resolution**: Render editable fields but POST to
        `POST /api/profile/stats-manual` is out of scope. Show current snapshot values as
        read-only for other platforms; note "Sync not available — stats shown when manually updated."
        This keeps the page complete without an out-of-spec endpoint.

      **Section 3 — GitHub Details** (only when GitHub is connected):
      `GET http://localhost:5000/api/profile/github/repos` with Authorization header.
      Show top 6 repos: name, description, language, stars (`stargazers_count`), forks
      (`forks_count`), external link to `html_url`. Loading skeleton: 6 `animate-pulse`
      `bg-nx-card` divs while fetching.

      **Section 4 — Public Profile Toggle**:
      Per-platform toggle for `isPublic` (calls POST /api/profile/connect with updated `isPublic`
      flag using upsert). Show shareable URL:
      `${window.location.origin}/profile/public/${user?._id || user?.id}`.
      Copy-to-clipboard button using `navigator.clipboard.writeText(url)`.

      Error handling: simple `<div className="text-red-400">` messages, no npm toast library.
      Loading states on every fetch. Empty state text when nothing connected.

      Files: `frontend/src/pages/UniversalProfile.jsx`
      Verify: `cd frontend && npx vite build 2>&1` — exits 0 (after App.jsx and Navbar are also updated in steps 7–8).

- [ ] 6. Create `frontend/src/pages/PublicProfile.jsx`

      Route `/profile/public/:userId` — no auth required.
      Read `userId` from `useParams()`.
      On mount: `GET http://localhost:5000/api/profile/public/${userId}` (no auth header).
      Render read-only view: list of connected platforms (only `isPublic: true`) with their latest
      stats snapshots. Same `bg-nx-bg`, `bg-nx-card`, `text-nx-cyan`, `border-nx-border` classes.
      Footer: `<p className="text-nx-muted text-sm text-center mt-8">Powered by NexQode</p>`.
      If fetch returns 404 or empty profiles array: show
      `"Profile not found or set to private"` with `<Link to="/">Go Home</Link>`.

      Files: `frontend/src/pages/PublicProfile.jsx`
      Verify: component file exists and imports compile — checked by the Vite build in Step 7.

- [ ] 7. Add routes to `frontend/src/App.jsx`

      READ `App.jsx` before editing. Add exactly two import lines at the top (after existing imports):
      ```jsx
      import UniversalProfile from './pages/UniversalProfile'
      import PublicProfile from './pages/PublicProfile'
      ```
      Inside `<Routes>`, add exactly two new `<Route>` entries after the last existing route
      (`/revision`):
      ```jsx
      <Route path="/profile" element={<ProtectedRoute><UniversalProfile /></ProtectedRoute>} />
      <Route path="/profile/public/:userId" element={<PublicProfile />} />
      ```
      Do NOT remove or modify any existing route, import, or component.

      Files: `frontend/src/App.jsx`
      Verify: `cd frontend && npx vite build` — exits 0.

- [ ] 8. Add "My Profile" link to `frontend/src/components/Navbar.jsx`

      READ `Navbar.jsx` before editing. The authenticated dropdown is the `{profileOpen && (...)}` block.
      Inside that block, the structure is: Dashboard link → Revision link → separator `<div>` → Logout button.
      Insert the following `<Link>` **before** the separator `<div className="h-px bg-nx-border my-1" />`:
      ```jsx
      <Link to="/profile" onClick={() => setProfileOpen(false)} className="block px-4 py-2 text-sm text-nx-muted hover:text-nx-text hover:bg-white/5 transition-colors">My Profile</Link>
      ```
      Do NOT change any nav link for logged-out users. Do NOT change `NAV_LINKS`. Do NOT change
      any existing link or button.

      Files: `frontend/src/components/Navbar.jsx`
      Verify: `cd frontend && npx vite build` — exits 0.

- [ ] 9. Create `backend/tests/phase1-profile.test.js`

      Use the same style as `backend/tests/security.test.js`: `'use strict'`, `node:test`,
      `node:assert/strict`, no real MongoDB connection, all DB-dependent assertions stub the
      Mongoose model or test only pure logic.

      **Test 1** — Username regex rejects path traversal:
      Assert `/^[a-zA-Z0-9_.-]+$/.test('../../etc/passwd')` is `false`.

      **Test 2** — Username regex rejects SQL injection:
      Assert `/^[a-zA-Z0-9_.-]+$/.test('user;DROP TABLE users')` is `false`.

      **Test 3** — Username regex accepts valid username:
      Assert `/^[a-zA-Z0-9_.-]+$/.test('john_doe-123')` is `true`.

      **Test 4** — `protect` returns 401 without token on GET /api/profile/platforms:
      Instantiate `protect` from `'../middleware/auth'`, pass `req = { headers: {} }`,
      capture statusCode, assert `=== 401`.

      **Test 5** — `protect` returns 401 without token on POST /api/profile/connect:
      Same pattern, assert `=== 401`.

      **Test 6** — `protect` returns 401 without token on POST /api/profile/sync/:platform:
      Same pattern, assert `=== 401`.

      **Test 7** — Public profile returns 404 for non-existent userId:
      Stub `ConnectedProfile.find` to return `[]`. Simulate the
      `GET /api/profile/public/:userId` handler logic: when `profiles.length === 0`, the
      handler returns status 404. Assert stubbed handler returns 404.

      **Test 8** — `ConnectedProfile` compound unique index exists:
      `require('../models/ConnectedProfile')` and inspect `schema.indexes()`. Assert that at
      least one index entry has keys `{ userId: 1, platform: 1 }` and `unique: true`.

      Files: `backend/tests/phase1-profile.test.js`
      Verify: `cd backend && node --test tests/phase1-profile.test.js` — all 8 tests pass, printed
      as `✔ <test name>` with `pass: 8, fail: 0` in summary.

- [ ] 10. Final build, commit, and push

      Run steps in order — stop and fix any errors before proceeding to the next:

      **Step A — Frontend production build**:
      ```
      cd frontend && npx vite build
      ```
      Must exit 0. If it fails, fix the TypeScript/JSX errors reported, then re-run.

      **Step B — Backend smoke check**:
      ```
      cd backend && node --test tests/phase1-profile.test.js
      ```
      Must show `pass: 8, fail: 0`. Fix any failures before committing.

      **Step C — Existing security tests must still pass**:
      ```
      cd backend && node --test tests/security.test.js
      ```
      Must still pass (no regressions).

      **Step D — Stage all changes**:
      ```
      git -C "c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub" add -A
      ```

      **Step E — Commit**:
      ```
      git -C "c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub" commit -m "feat(phase1): Universal Coding Profile — platform linking, GitHub/Codeforces sync, public profile"
      ```

      **Step F — Push**:
      ```
      git -C "c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub" push origin main
      ```

      Files touched in this step: none (build + git only).
      Verify: `git log --oneline -1` shows the commit message above on `origin/main`.

---

## Dependency order

Steps 1 and 2 (models) have no dependencies — they can be written independently but must exist
before Step 3 (service imports them) and Step 4 (route imports service and models).
Step 5 (UniversalProfile page) depends only on Step 4 existing at the API level but can be
written before Step 4 is mounted, as long as Step 7 (App.jsx) and Step 8 (Navbar) are done
before the Vite build in Step 10A.
Step 6 (PublicProfile) depends on Step 4's public endpoint.
Steps 7 and 8 depend on Steps 5 and 6 existing as importable files.
Step 9 (tests) depends on Steps 1, 3, and 4 existing as `require`-able modules.
Step 10 depends on all prior steps.

## Key decisions recorded

- **No new npm packages**: Node 18+ `fetch` + `AbortController` replaces `axios` for server-side
  calls, keeping the backend dependency footprint unchanged. `zod` (already installed at ^4.6.7) handles
  all input validation.
- **`phase1-profile.test.js` as a new file**: The existing `backend/tests/phase1.test.js` already
  contains SM-2 and placement tests unrelated to the profile feature; a separate named file keeps
  Phase 1 profile tests isolated and matches the step prompt's filename.
- **Manual-stats platforms (LeetCode/GFG/HackerRank/CodeChef)**: The route returns
  `{ manual: true, message: '...' }` with HTTP 200 (not 400). The step prompt says
  "return { manual: true, message: '...' }" without specifying a 4xx; a 400 would break
  the frontend's ability to show the "Manual Stats" badge state cleanly.
- **`isPublic` default `true`** (step prompt) vs `false` (design.md): Step prompt wins per
  the closing rule — it is the authoritative implementation specification.
- **Public profile route path**: Step 5/6/7 use `/profile/public/:userId` (step prompt) rather
  than `/profile/:userId` (design.md). Step prompt wins.
