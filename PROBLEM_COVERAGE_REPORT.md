# NexQode — Problem Bank Coverage & Validation Report

> **Generated:** 2026-12-20  
> **Scope:** Full audit of legacy `backend/seedData.json` (871 records) + new 25-problem original verified pilot bank (`backend/data/pilotProblems.js`).

## 1. Legacy Seed Bank Audit (`backend/seedData.json`)

| Classification | Count | Notes |
|---|---|---|
| **Total legacy problems inspected** | **871** | Unique titles: `871` · Duplicates: `0` |
| Fully judgeable | **0** | None include `testCases` or stdin/stdout driver harnesses |
| Missing public tests | **871** | `0/871` contain public `testCases` |
| Missing hidden tests | **871** | `0/871` contain hidden `testCases` |
| Missing stdin/stdout execution harness | **871** | All starter codes use bare `function solve()` / `class Solution` stubs; Java omits `main` |
| Reference solutions present (unverified function stubs) | **871** | Non-executable without input/output wrappers |
| Invalid/incompatible I/O format | **871** | Cannot run directly against stdin/stdout judge |
| Duplicate problems | **0** | All 871 titles are unique (case-insensitive) |
| External-reference-only candidates | **849** | LeetCode (`695`), GFG (`70`), CSES (`59`), AtCoder (`25`), Codeforces (`7`) — retain provenance references rather than scraping/copying proprietary test suites |
| Original/interview-pattern entries | **15** | `source: "Interview Pattern"` |

### Legacy Breakdown by Source & Difficulty

- **Sources:** LeetCode `695`, GFG `70`, CSES `59`, AtCoder `25`, Interview Pattern `15`, Codeforces `7`.
- **Difficulty:** Easy `120`, Medium `513`, Hard `238`.
- **Action:** No legacy problems were deleted. All incomplete legacy problems continue to return HTTP `422 Judging Unavailable` on Submit and are recorded in `JudgeIssue` for admin review.

## 2. Original Verified Pilot Bank (`backend/data/pilotProblems.js`)

| Metric | Value |
|---|---|
| Total original pilot problems | **25** |
| Topic coverage | Arrays, Strings, Hashing, Binary Search, Linked Lists, Stack & Queue, Trees, Graphs, Greedy, Dynamic Programming |
| Languages with starter code & reference solutions | JavaScript, Python, C++17, Java 17 (`public class Main`) |
| Authoring-time execution verification | Executed via `node backend/scripts/verifyPilotProblems.js` against Node.js `v24.14.0`, Python `3.12.10`, and OpenJDK `17.0.21.1` *(see script output & `IMPLEMENTATION_PROGRESS.md`)* |
| C++ local execution | **Pending** — local `g++.exe` hit Windows sandbox DLL relocation error; standard C++17 reference code included and ready for CI/Linux or external Piston/Judge0 verification |
| Production hidden-test guidance | Because the GitHub repository is public, **production** hidden test suites must be stored in restricted database/secret storage (`MONGO_URI` or `HIDDEN_TESTS_PATH`) rather than committed as production secrets |
