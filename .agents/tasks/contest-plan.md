# Implementation Plan — NexQode Weekly Contest System

This plan is the authoritative implementation guide. All paths are relative to the repo root
`c:\Users\Muskan Gupta\OneDrive\Documents\Desktop\code hub`.

The work splits into three sequential features:
- **FEAT-001** — Backend models, routes, scheduler, seed script, and index.js wiring
- **FEAT-002** — Frontend pages (Contests, ContestDetail, ContestLeaderboard) and NotificationBell component
- **FEAT-003** — Frontend integration: wire new routes into App.jsx, replace Bell in Navbar.jsx, remove "Soon" badge from Contests nav link

---

## FEAT-001 — Backend Contest & Notification System

- [ ] 1. Create `backend/models/Contest.js`
      Define the Contest mongoose schema with all required fields:
      `title` (String required), `description` (String), `startTime`/`endTime` (Date required),
      `duration` (Number default 90), `problems` array of `{problemId: ObjectId ref Problem, points: Number, order: Number}`,
      `status` enum `['upcoming','live','ended']` default `'upcoming'`,
      `registrations` array of `{userId: String, registeredAt: Date}`,
      `leaderboard` array of `{userId, username, totalScore, totalTime (seconds), solvedProblems:[{problemId,points,solvedAt,attempts}], rank}`,
      `contestNumber` (Number, auto-incremented using a pre-save hook that queries `Contest.countDocuments()`).
      Add compound index on `{startTime:1, status:1}`.
      Files: `backend/models/Contest.js`
      Verify: `cd backend && node -e "require('./models/Contest')" && echo OK` — prints OK with no errors.

- [ ] 2. Create `backend/models/Notification.js`
      Define Notification schema: `userId` (String required), `type` enum
      `['contest_reminder','contest_started','contest_ended','rank_update','badge_earned','daily_challenge']` required,
      `title` (String required), `message` (String required), `link` (String), `read` (Boolean default false),
      `createdAt` (Date default `Date.now`).
      Add compound index on `{userId:1, read:1, createdAt:-1}` and single index on `userId`.
      Files: `backend/models/Notification.js`
      Verify: `cd backend && node -e "require('./models/Notification')" && echo OK` — prints OK.

- [ ] 3. Create `backend/routes/contest.js`
      Implement all 8 contest endpoints. Key implementation notes per endpoint:

      **GET /api/contests** — `Contest.find()` with `.select('title startTime endTime duration status registrations problems')`,
      paginate via `skip((page-1)*limit).limit(limit)`, compute `problemCount` from `problems.length`,
      `registrationCount` from `registrations.length`, `userRegistered` by checking if `req.user?.id` is in
      `registrations.map(r=>r.userId)`. Use `optionalAuth` inline (run `protect` without failing if no token).

      **GET /api/contests/upcoming** — find one contest where `status` is `'upcoming'` or `'live'`,
      sorted by `startTime` ascending; return full document minus problem descriptions/testcases.

      **GET /api/contests/:id** — populate problems with `Problem.findById` selecting
      `title difficulty points order` only (never description or testcases).
      If `status === 'upcoming'` omit problems array entirely.
      Only include problems if user is registered (check `registrations`).

      **POST /api/contests/:id/register** — `protect` middleware required. Reject if
      `contest.status !== 'upcoming'` with 400. Push `{userId: req.user.id, registeredAt: new Date()}` using
      `$push` only if not already registered (use `$addToSet`-style check or findOne guard).

      **GET /api/contests/:id/leaderboard** — sort `contest.leaderboard` by `totalScore` desc then `totalTime` asc.
      If `status === 'live'` return top 20 only. Format `totalTime` as `MM:SS` string in response.

      **POST /api/contests/:id/submit** — `protect` required. Validate:
      (a) contest is live (`startTime <= now <= endTime`),
      (b) user is registered,
      (c) rate limit: count existing submissions for this user+problem+contest; reject if >= 5.
      Call `judgeTestCases({code, language, testCases: problem.sampleTestCases})` from
      `../services/execution.js`. If `verdict === 'Accepted'` and user hasn't solved this problem yet:
      add points to their leaderboard entry atomically. Use `Contest.findOneAndUpdate` with
      `arrayFilters` to update the nested leaderboard subdocument. Return
      `{verdict, scoreEarned, totalScore, rank}`.
      Store each submission attempt in a local `ContestSubmission` sub-collection or embed in the
      contest document as `submissions` (use a separate approach: store in a simple in-memory Map
      keyed by `contestId:userId:problemId` for rate-limit counting, and persist to the leaderboard only).
      **Decision**: Store submission records in the Contest document under a `submissions` field
      (array of `{userId, problemId, verdict, language, submittedAt}`, not exported to clients) to
      keep the system self-contained without a new collection. Rate-limit by counting these records.

      **GET /api/contests/:id/my-submissions** — `protect`, filter `contest.submissions` where
      `userId === req.user.id`, return `{problemId, verdict, language, submittedAt}`.

      **POST /api/contests** — `protect + adminOnly`. Validate body with zod:
      `title`, `startTime`, `endTime`, `problems` (array of `{problemId, points, order}`).
      Create and save Contest. Return created document.

      Files: `backend/routes/contest.js`
      Verify: `cd backend && node -e "require('./routes/contest')" && echo OK` — prints OK.

- [ ] 4. Create `backend/routes/notifications.js`
      Implement 5 endpoints, all protected:

      **GET /api/notifications** — `Notification.find({userId: req.user.id}).sort({read:1, createdAt:-1}).limit(20)`

      **GET /api/notifications/unread-count** — `Notification.countDocuments({userId: req.user.id, read: false})`
      Returns `{count: N}`.

      **PUT /api/notifications/:id/read** — find by `{_id, userId: req.user.id}` and set `read: true`.
      Return 404 if not found.

      **PUT /api/notifications/read-all** — `Notification.updateMany({userId: req.user.id, read: false}, {$set:{read:true}})`.
      **Important**: this route must be registered BEFORE `/:id` routes in Express to avoid `:id` matching the literal string `"read-all"`.

      **DELETE /api/notifications/:id** — `Notification.findOneAndDelete({_id, userId: req.user.id})`.

      Files: `backend/routes/notifications.js`
      Verify: `cd backend && node -e "require('./routes/notifications')" && echo OK` — prints OK.

- [ ] 5. Create `backend/jobs/contestScheduler.js`
      Export a `start()` function that calls `setInterval` every 60,000ms.
      On each tick:
      1. Find all contests with `status: 'upcoming'` where `startTime <= new Date()` —
         update each to `status: 'live'`; for every userId in `registrations` create a Notification
         `{userId, type:'contest_started', title:'Contest Started!', message:\`${contest.title} is now live. Good luck!\`, link:\`/contests/${contest._id}/solve\`}`.
      2. Find all contests with `status: 'live'` where `endTime <= new Date()` —
         update each to `status: 'ended'`; sort `leaderboard` by `totalScore` desc then `totalTime` asc,
         assign `rank` (1-indexed), save; for each leaderboard entry create a Notification
         `{type:'rank_update', title:'Contest Ended — Your Rank', message:\`You ranked #${entry.rank} in ${contest.title} with ${entry.totalScore} points.\`, link:\`/contests/${contest._id}/leaderboard\`}`.
      Wrap each tick in try/catch to prevent crashing the server.
      Files: `backend/jobs/contestScheduler.js`
      Verify: `cd backend && node -e "require('./jobs/contestScheduler')" && echo OK` — prints OK.

- [ ] 6. Create `backend/seedContest.js`
      Standalone script (not a route). Connect to MongoDB via `process.env.MONGO_URI` (load dotenv).
      Compute next Sunday 10:00 AM IST:
      - Get current date, find the next Sunday (day 0).
      - Set hours to 10:00 AM IST = 04:30 UTC (IST is UTC+5:30, so subtract 5h30m: 10:00 - 5:30 = 04:30 UTC).
      - If today is Sunday and current time < 04:30 UTC, use today; else use next Sunday.
      Query: `Problem.find({difficulty:'Easy'}).limit(1)` (100pts),
             `Problem.find({difficulty:'Medium'}).limit(2)` (200pts each),
             `Problem.find({difficulty:'Hard'}).limit(1)` (300pts).
      If fewer than 4 problems exist, log a warning and exit.
      Create one Contest document: title `'NexQode Weekly Contest #1'`, status `'upcoming'`,
      startTime = computed Sunday, endTime = startTime + 90 minutes,
      problems array with `order` 1-4.
      Log the created contest's `_id` and `startTime` on success; disconnect and exit.
      Files: `backend/seedContest.js`
      Verify: `cd backend && node -e "require('dotenv').config(); require('./seedContest')"` — connects, seeds (or logs "already seeded" if re-run guard added), disconnects.

- [ ] 7. Mount new routes and start scheduler in `backend/index.js`
      Add three lines after the existing route mounts:
      ```js
      app.use('/api/contests', require('./routes/contest'));
      app.use('/api/notifications', require('./routes/notifications'));
      ```
      Add scheduler start after the mongoose connect `.then()` block:
      ```js
      mongoose.connect(process.env.MONGO_URI)
        .then(() => {
          console.log("MongoDB Connected");
          require('./jobs/contestScheduler').start();
        })
        .catch(err => console.log("MongoDB connection failed:", err.message));
      ```
      Keep ALL existing routes, middleware, and functionality completely unchanged.
      Files: `backend/index.js`
      Verify: `cd backend && node -e "const app=require('./index')" 2>&1 | Select-String -NotMatch "Cannot"` — server starts without import errors (Ctrl+C after a moment).

---

## FEAT-002 — Frontend Pages & NotificationBell

- [ ] 8. Create `frontend/src/components/NotificationBell.jsx`
      Bell icon button with red badge showing unread count. Clicking opens a fixed-position dropdown.

      **State**: `notifications` (array), `unreadCount` (number), `open` (bool), `loading` (bool).

      **Data fetching**:
      - On mount (when `user && token` truthy): fetch GET `/api/notifications` and
        GET `/api/notifications/unread-count`.
      - Poll unread count every 60s via `setInterval`; clear on unmount.
      - Re-fetch full list whenever dropdown opens.

      **Bell button**: `<Bell className="w-4 h-4" />` from lucide-react; show red badge `<span>` with
      `unreadCount` if > 0, positioned absolute top-right of the button.

      **Dropdown**: `position: fixed`, right-aligned under the bell (use `useRef` on the button +
      `getBoundingClientRect()` for positioning, or simpler: `absolute right-0` within a `relative` wrapper
      and `z-50`). Max-height with overflow-y-auto for 10 items.

      **Each notification row**: icon by type —
      `Trophy` for `rank_update`, `Zap` for `contest_started`/`contest_ended`, `Bell` for others.
      Show blue dot if unread. Title (font-semibold), message truncated to 60 chars, time-ago
      (compute from `createdAt` using a simple helper: "Xm ago", "Xh ago", "Xd ago").
      Click: call PUT `/api/notifications/:id/read`, close dropdown, `navigate(notification.link)`.

      **"Mark all read"** button at top of list; calls PUT `/api/notifications/read-all`,
      then re-fetches. Only show when unreadCount > 0.

      **Empty state**: centered text "No notifications yet" with a muted bell icon.

      **Outside click**: `useEffect` adds `document.addEventListener('mousedown', handler)`;
      handler checks if click is outside the wrapper ref; sets `open(false)`.

      **Animation**: use Tailwind `transition-all duration-200` with conditional `opacity-0 scale-95`
      vs `opacity-100 scale-100` on the dropdown div, controlled by `open`.

      Use design tokens: `bg-nx-card border-nx-border text-nx-text text-nx-muted`.

      Files: `frontend/src/components/NotificationBell.jsx`
      Verify: `cd frontend && npm run build` — builds without errors.

- [ ] 9. Create `frontend/src/pages/Contests.jsx`
      Full contests listing page. API base: `http://localhost:5000`.

      **Section 1 — Hero banner**: `<div className="pt-20 pb-10 text-center">` with
      `<h1 className="font-display font-bold text-4xl text-nx-text">NexQode Weekly Contests</h1>`
      and `<p className="text-nx-muted mt-2">Every Sunday 10:00 AM IST · 90 minutes · 4 problems</p>`.

      **Section 2 — Featured contest card**:
      Fetch GET `/api/contests/upcoming` on mount.
      Show a prominent card (`bg-nx-card border border-nx-border rounded-2xl p-6`).
      - Contest title (font-display text-2xl text-nx-text).
      - Start time formatted as "Sunday, Jan 12 · 10:00 AM IST".
      - Countdown timer: `useEffect` with `setInterval(1000)`. Compute
        `diff = startTime - Date.now()` if upcoming, else show "LIVE".
        Display `DD:HH:MM:SS` or just `HH:MM:SS` if < 1 day, font-mono text-2xl.
        When diff < 5 minutes (300000ms) change color to `text-red-400`.
      - LIVE badge: `<span className="animate-pulse bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded-full text-xs font-semibold">● LIVE</span>`
        shown only when `contest.status === 'live'`.
      - Duration and problem count in muted text.
      - **Register button**: if user not logged in → "Login to Register" navigates `/login`.
        If logged in and not registered → POST `/api/contests/:id/register`, on success set
        `registered = true`. If registered → show `<span className="text-green-400">✓ Registered</span>`.
        Disable button during request. Use `useAuth()` to get `token`.
      - **Enter Contest button**: shown only when `status === 'live'` and registered.
        Orange-red gradient bg, pulsing ring animation.
        `navigate(\`/contests/${contest._id}/solve\`)`.

      **Section 3 — Past contests table**:
      Fetch GET `/api/contests?status=ended&page=1&limit=20`. Render as a responsive table
      (`overflow-x-auto`). Columns: Contest Name, Date, Duration, Problems, Participants,
      Your Rank (show "—" if not participated), Leaderboard (Link button to `/contests/:id/leaderboard`).
      "Your Rank" column: check leaderboard array for `userId === user?.id`.

      **Loading skeleton**: while fetching, show 3 skeleton cards (`animate-pulse bg-nx-card rounded-xl h-20`).
      **Error state**: show an error card with "Failed to load contests. " + Retry button that re-runs the fetch.

      Files: `frontend/src/pages/Contests.jsx`
      Verify: `cd frontend && npm run build` — builds without errors.

- [ ] 10. Create `frontend/src/pages/ContestDetail.jsx`
       Route: `/contests/:id/solve`. Shows the live contest interface.

       **On mount**: fetch GET `/api/contests/:id`. If `contest.status !== 'live'` or user not registered,
       redirect to `/contests` using `useNavigate`.

       **Layout**: `pt-14 min-h-screen bg-nx-bg flex flex-col`.
       - **Header bar** (`h-12 bg-nx-card border-b border-nx-border flex items-center px-4 justify-between`):
         left: contest title (font-display text-sm); center: countdown timer
         (font-mono text-sm, red when < 10 minutes); right: score tracker
         `<span>Score: {score}/{maxScore}</span>`.
       - **Body** (`flex flex-1 overflow-hidden`): left panel (problem list + description), right panel (editor).

       **Left panel** (`w-full md:w-1/2 flex flex-col border-r border-nx-border`):
       - Tab row: one tab per problem, label `P{n}` with points badge. Active tab: `border-b-2 border-nx-cyan`.
       - Problem description area (`overflow-y-auto p-4 flex-1`): show selected problem's
         `title`, difficulty badge, points, and description (use `react-markdown` consistent with
         how ProblemDetail renders it — check that file for the pattern).

       **Right panel** (`w-full md:w-1/2 flex flex-col`):
       - Toolbar: language selector `<select>` (python/javascript/cpp/java), Submit button.
       - Monaco Editor: `import Editor from '@monaco-editor/react'`; `height="100%"`,
         `theme="vs-dark"`, `language={lang}`.
       - Result panel (bottom, collapsible): show verdict badge (Accepted=green, Wrong Answer=red,
         Compilation Error=orange), stdout/stderr in `<pre className="font-mono text-xs">`.

       **Submit**: POST `/api/contests/:id/submit` with `{problemId, code, language}`.
       Update score from response `scoreEarned`. Show result panel.

       **Score tracker**: start at 0, add `scoreEarned` from each accepted response.
       `maxScore` = sum of all problem `points`.

       Files: `frontend/src/pages/ContestDetail.jsx`
       Verify: `cd frontend && npm run build` — builds without errors.

- [ ] 11. Create `frontend/src/pages/ContestLeaderboard.jsx`
       Route: `/contests/:id/leaderboard`.

       Fetch GET `/api/contests/:id/leaderboard` on mount. Show title "Leaderboard — {contestTitle}".

       **Table** (`overflow-x-auto`): columns Rank, Username, Score, Solved, Time.
       - Rank 1: `text-yellow-400` with 🥇, Rank 2: `text-slate-300` with 🥈, Rank 3: `text-orange-400` with 🥉.
       - Highlight current user row: `bg-nx-cyan/5 border border-nx-cyan/20`.
       - Use `user?.username` from `useAuth()` to detect own row.

       **Loading skeleton**: 5 rows of `animate-pulse` placeholder divs.

       **"Back to Contests"** link: `<Link to="/contests">← Back to Contests</Link>` top-left,
       text-nx-cyan with hover underline.

       **Mobile responsive**: on small screens collapse Time column; show Rank/Username/Score only.

       Files: `frontend/src/pages/ContestLeaderboard.jsx`
       Verify: `cd frontend && npm run build` — builds without errors.

---

## FEAT-003 — Frontend Wiring (App.jsx + Navbar.jsx)

- [ ] 12. Update `frontend/src/components/Navbar.jsx`
       Import `NotificationBell` from `'./NotificationBell'`.
       Locate the existing Bell button block:
       ```jsx
       <button aria-label="Notifications" className="...">
         <Bell className="w-4 h-4" />
       </button>
       ```
       Replace it with `<NotificationBell />`. It sits inside the `{user && ...}` block already, so no
       conditional wrapping needed.
       Also update `NAV_LINKS`: change Contests entry to `{ label: 'Contests', to: '/contests', soon: false }`
       (remove `soon: true`).
       Keep ALL other Navbar code unchanged.
       Files: `frontend/src/components/Navbar.jsx`
       Verify: `cd frontend && npm run build` — builds without errors.

- [ ] 13. Update `frontend/src/App.jsx`
       Add imports at the top:
       ```jsx
       import Contests from './pages/Contests'
       import ContestDetail from './pages/ContestDetail'
       import ContestLeaderboard from './pages/ContestLeaderboard'
       ```
       Replace the existing contests route:
       ```jsx
       <Route path="/contests" element={<ComingSoon title="Contests" desc="Weekly contests and coding battles are coming soon!" />} />
       ```
       with:
       ```jsx
       <Route path="/contests" element={<Contests />} />
       <Route path="/contests/:id/solve" element={<ProtectedRoute><ContestDetail /></ProtectedRoute>} />
       <Route path="/contests/:id/leaderboard" element={<ContestLeaderboard />} />
       ```
       Keep ALL other routes, imports, and the `ComingSoon` component definition unchanged.
       Files: `frontend/src/App.jsx`
       Verify: `cd frontend && npm run build` — builds without errors; `npm run dev` shows Contests page at `/contests`.

---

## Implementation notes

- **API base URL**: all frontend files use the constant `const API = 'http://localhost:5000'` at the top,
  matching the pattern in `Problems.jsx`.
- **Auth header pattern**: use `axios` with `{headers: {Authorization: \`Bearer ${token}\`}}` matching
  `AuthContext.jsx` and existing pages.
- **No new npm packages**: all required packages (`@monaco-editor/react`, `lucide-react`, `axios`,
  `react-router-dom`, `react-markdown`) are already in `frontend/package.json`. Backend needs no new
  packages — all contest logic uses existing mongoose, express, and services.
- **Contest submission storage**: submissions are stored as an array field on the Contest document
  (not a separate collection) to avoid schema migration. This keeps the system self-contained.
- **Scheduler**: uses `setInterval` (no cron library needed) since the backend has no such dependency.
  The scheduler starts only after mongoose connects to avoid query-before-connect errors.
- **IST conversion**: 10:00 AM IST = 04:30 UTC. Store all times in UTC in MongoDB; display in IST by
  adding 5.5 hours for display only.
- **Rate limiting on submit**: 5 submissions per problem per user per contest, enforced by counting
  `contest.submissions` entries server-side (no Redis needed).
