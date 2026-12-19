# NexQode — Implementation Progress

Tasks are done one at a time, each on its own branch. Nothing is merged into `main` automatically.

---

## Task 01 — Fix signup privilege escalation ✅ (2026-12-19)

**Branch:** `fix/task-01-signup-privilege-escalation` (branched from `main` @ `2f60db7`)
**Status:** Implemented and tested. Not merged, not pushed.

### Vulnerability
`POST /signup` read `role` from the client body and stored it (`role: role || 'user'`) in both the
MongoDB path and the development fallback path, so anyone could register as `admin` and pass the
`adminOnly` middleware. The Zod validator only checked the request and never cleaned `req.body`, so
extra fields such as `role` reached the handler.

### Changes
| File | Change |
|---|---|
| `backend/routes/auth.js` | Signup reads only an allowlist (`username`, `email`, `password`, strings only). Role is always the server constant `DEFAULT_SIGNUP_ROLE = 'user'` in both Mongo and fallback branches. |
| `backend/middleware/validate.js` | After successful validation, `req.body` is replaced with the validated data (Zod strips unknown keys). |
| `backend/db.js` | `LOCAL_DB_PATH` env override for the fallback file (default unchanged). Used only so tests never touch the real `local_db.json`. |
| `backend/package.json` | `npm test` now runs `node --test` (the previous script was a placeholder that failed). No dependencies added. |
| `backend/tests/helpers.js`, `backend/tests/auth.signup.test.js` | New regression tests (Node built-in test runner), 10 tests × 2 modes (fallback, Mongo path with in-memory fake model). |

### Verified
- Before the fix: tests for `role:"admin"`, extra privilege fields and JWT role failed in both modes.
- After the fix: 20 / 20 pass. End-to-end smoke test on the real `index.js` (isolated store): signup with `role:"admin"` gives role `user`, `GET /admin/users` returns 403 with that token and 401 with none.
- No user records were deleted or modified. No role was changed on any existing account.

### Not changed (reported only)
- Pre-existing bug: `validate.js` uses `result.error.errors`, which does not exist in Zod 4 (`.issues`), so an *invalid* signup/login body returns 500 instead of 400.
- Fallback store seeds an admin `alex@codehub.dev` / `password123` (`db.js`).
- `protect` trusts the role inside the JWT until it expires (no re-check against the database).
- No profile/account update API exists at the moment (`PUT/PATCH` routes: none), so there is no other path to change a role. Re-check this whenever one is added.
- `/api/message` POST/DELETE are unauthenticated (separate task).
- Tests cover the Mongo code path with a fake `User` model; they were not run against a real MongoDB.

### Manual check for existing data (read-only, run it yourself)
```js
// mongosh
db.users.find({ role: 'admin' }, { username: 1, email: 1, createdAt: 1 })
```
For the fallback store, search `backend/local_db.json` for `"role": "admin"`. Review any admin you do not
recognise and decide yourself. Nothing here changes roles automatically.

---
