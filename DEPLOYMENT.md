# NexQode — Deployment Guide

> **Status:** Docker & CI templates included. No production deployment has been performed without user approval.

## Required Environment Variables (`backend/.env`)

- `NODE_ENV=production`
- `PORT=5000`
- `MONGO_URI` — MongoDB connection URI (required in production; JSON fallback is disabled)
- `JWT_SECRET` — random string, **minimum 32 characters** (server fails fast in production if missing or weak)
- `ACCESS_TOKEN_TTL` — access token lifetime, default `15m` (replaces `JWT_EXPIRES_IN`)
- `ALLOWED_ORIGINS` — comma-separated HTTPS frontend origins
- `PISTON_URL` — **Important:** Public `emkc.org` Piston became **whitelist-only on Feb 15, 2026** (returns HTTP `401` without an approved token). Recommended: run `docker compose --profile judge up` and set `PISTON_URL=http://127.0.0.1:2000`, or set `PISTON_API_KEY` (if whitelisted), or configure `JUDGE0_API_KEY` + `JUDGE0_URL`
- `HIDDEN_TESTS_PATH` — optional absolute path to a restricted JSON file outside the public Git repo holding production hidden test cases
- Optional SMTP & OAuth: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `BACKEND_URL`
- Optional AI keys: `GEMINI_API_KEY`, `GROQ_API_KEY`
- Optional profile sync: `GITHUB_API_TOKEN`, `PROFILE_CACHE_TTL_MS`

## Local Development with Docker Compose

```bash
docker compose up --build
```

Services:
- MongoDB (`mongo:7`) on `localhost:27017`
- Backend API on `localhost:5000` (`/health`, `/ready`)
- Frontend SPA (Nginx) on `localhost:3000`

## Admin Bootstrap (No Default Password)

```bash
BOOTSTRAP_ADMIN_EMAIL=admin@yourdomain.com \
BOOTSTRAP_ADMIN_USERNAME=SiteAdmin \
BOOTSTRAP_ADMIN_PASSWORD='StrongRandomPassword123!' \
node backend/scripts/bootstrapAdmin.js
```

## Health & Readiness Endpoints

- `GET /health` — liveness probe
- `GET /ready` — readiness probe (`503` in production when MongoDB is unreachable)
