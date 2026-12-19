# NexQode — Deployment Guide

> **Status:** Docker & CI templates included. No production deployment has been performed without user approval.

## Required Environment Variables (`backend/.env`)

- `NODE_ENV=production`
- `PORT=5000`
- `MONGO_URI` — MongoDB connection URI (required in production; JSON fallback is disabled)
- `JWT_SECRET` — random string, **minimum 32 characters** (server fails fast in production if missing or weak)
- `JWT_EXPIRES_IN` — e.g. `24h` or `15m`
- `ALLOWED_ORIGINS` — comma-separated HTTPS frontend origins
- `PISTON_URL` — self-hosted Piston URL (recommended; public `emkc.org` returned HTTP `401`) or configure `JUDGE0_API_KEY` + `JUDGE0_URL`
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
