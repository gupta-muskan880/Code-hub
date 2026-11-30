# NexQode Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                        │
│  React 19 + Vite + Tailwind CSS + Monaco Editor + Recharts  │
└────────────────────────┬────────────────────────────────────┘
                         │  HTTP/REST (axios)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   EXPRESS 5 BACKEND (Node.js)               │
│                                                              │
│  Middleware:                                                 │
│  Helmet → CORS → body-parser → mongo-sanitize →             │
│  Rate Limiter → Routes → Global Error Handler               │
│                                                              │
│  Routes:                                                     │
│  /auth       → JWT auth (login, signup, me)                 │
│  /api        → problems, submissions, analytics, leaderboard│
│  /execute    → submit + judge against test cases            │
│  /ai         → AI tutor, mock interview                     │
│  /problems   → admin CRUD for problems                      │
│  /user       → profile, bookmarks, stats                    │
└──────┬──────────────┬───────────────────┬──────────────────┘
       │              │                   │
       ▼              ▼                   ▼
┌──────────┐  ┌──────────────┐  ┌────────────────────┐
│ MongoDB  │  │  Piston API  │  │  Gemini / Groq AI  │
│ Mongoose │  │  (or Judge0) │  │  (AI Tutor, Mock   │
│          │  │  Code Exec.  │  │   Interview)       │
└──────────┘  └──────────────┘  └────────────────────┘
```

## Database Models

### User
```
_id, username, email, password (hashed), role (user|admin),
totalSolved, easyCount, mediumCount, hardCount,
streak, lastActive, xp, level, badges[],
solvedProblems[], bookmarks[], createdAt
```

### Problem
```
_id, title, description, difficulty (Easy|Medium|Hard),
tags[], examples[{ input, output, explanation }],
constraints[], hints[], editorial, source,
testCases[{ input, expectedOutput, isHidden }],
createdAt
```

### Submission
```
_id, userId (ref: User), problemId (ref: Problem),
code, language, status (Accepted|Wrong Answer|TLE|MLE|...),
testsPassed, totalTests, executionTime, memoryUsed,
results[{ passed, actualOutput, error }], createdAt
```

## API Contracts

### Code Execution

**Run (no judging):**
```
POST /api/execute
Body: { code: string, language: "javascript"|"python"|"cpp"|"java", stdin?: string }
Response: { output, stdout, stderr, executionTime, memoryUsed }
```

**Submit (judged):**
```
POST /execute/submit
Auth: Bearer token
Body: { code, language, problemId }
Response: {
  status: "Accepted"|"Wrong Answer"|...,
  testsPassed, totalTests,
  results: [{ passed, actualOutput, error }],
  executionTime, memoryUsed
}
```

### AI Tutor
```
POST /api/ai/analyze
Auth: Bearer token (optional)
Body: {
  mode: "hint"|"review"|"complexity"|"debug"|"explain"|"general",
  code?: string,
  problem?: string,
  userCode?: string,
  language?: string
}
Response: { result: string, provider: "gemini"|"groq" }
```

### Leaderboard
```
GET /api/leaderboard
Response: [{ _id, username, totalSolved, streak, xp, badges[] }]  // top 20
```

## Frontend Routes

| Path | Component | Auth Required |
|---|---|---|
| `/` | Home | No |
| `/problems` | Problems | No |
| `/problems/:id` | ProblemDetail | No (submit requires auth) |
| `/dashboard` | Dashboard | Yes |
| `/analytics` | Analytics | Yes |
| `/leaderboard` | Leaderboard | No |
| `/interview` | Interview | Yes |
| `/badges` | Badges | Yes |
| `/bookmarks` | Bookmarks | Yes |
| `/login` | Login | No |
| `/signup` | Signup | No |

## Security Layers (in order)

1. **Network:** CORS allowlist → blocks unauthorized origins
2. **Transport:** HTTPS (production)
3. **Headers:** Helmet.js → 10+ security headers
4. **Rate Limiting:** Per-route limits → prevents abuse/DoS
5. **Input:** Zod validation + mongo-sanitize → prevents injection
6. **Auth:** JWT verify → protect middleware on sensitive routes
7. **Authorization:** adminOnly middleware → RBAC
8. **Execution:** Piston/Judge0 → code never runs on app server
9. **Output:** Global error handler → sanitizes sensitive errors
