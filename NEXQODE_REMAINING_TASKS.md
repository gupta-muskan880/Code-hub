# NexQode remaining tasks

Updated 2026-12-24. Base: `feature/learning-platform` @ `faf32c1`. Work branch: `fix/auth-sessions`.

## NEXT TASK
**Persist password-reset, email-verification and OAuth-state tokens in MongoDB.**
They are still in-memory `Map`s in `backend/routes/auth.js` (`resetTokens`,
`verifyTokens`, `oauthStates`), so a restart invalidates them and several
instances cannot share them. Store hashes only, with expiry and atomic
single use. Add the cases to `backend/tests/authSessions.mongo.test.js`.

## Done (2026-12-24)
- [x] Refresh sessions stored only in the database; atomic rotation, reuse
      detection, family revocation on logout, logout-all, session revoke,
      password change/reset and account deletion.
- [x] 15-minute access tokens (`ACCESS_TOKEN_TTL`), held in browser memory only.

Verified: backend 44/44, frontend 16/16, production build, Chrome run
(signup, reload, two tabs, expiry, logout), Mongo suite 8 passed + 1 skipped.
The Mongo suite ran on FerretDB, **not real MongoDB**. The concurrency case
needs real MongoDB: it is set up in CI (`mongo:7`) but has **not run yet**.

## Then, in order
1. [ ] Real SMTP transport (currently a placeholder) with verify/reset screens.
2. [ ] Google and GitHub OAuth token exchange (callback returns 501).
3. [ ] Secret scan of git history; recheck the other Phase 1 items (RBAC,
       ownership, validation, XSS/CSP, rate limits, hidden-test leakage).
4. [ ] Problem seeder and multi-language reference solutions (Phase 4; not rechecked).
5. [ ] Assessment expiry bug (Phase 11; not rechecked).

Phases 3 and 5 onward of the master prompt have not been rechecked.

## Owner actions
- [ ] Confirm the previously exposed MongoDB credential has been rotated.
- [ ] Push local checkpoint `916ac83` (not on GitHub) so it can be integrated.
- [ ] Approve any push or pull request.

## Notes
- Existing access tokens without a session id stay valid until they expire (up to 24h).
- After deploy, `JWT_EXPIRES_IN` is ignored.
