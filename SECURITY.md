# NexQode Security Guide

## Security Measures Implemented

### 1. HTTP Security Headers (Helmet.js)
All responses include hardened security headers:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security` (HSTS)
- `Content-Security-Policy`
- `X-XSS-Protection`

### 2. CORS
- Strict allowlist via `ALLOWED_ORIGINS` env variable
- Credentials allowed only from approved origins
- Pre-flight cache: 86400s

### 3. Rate Limiting (`express-rate-limit`)

| Endpoint Group | Limit |
|---|---|
| Auth (login/signup) | 10 requests / 15 min |
| AI (hints, review, interview) | 30 requests / 1 min |
| Code Execution | 20 requests / 1 min |
| General API | 200 requests / 15 min |

### 4. Input Validation (Zod)
- All auth endpoints validated with Zod schemas
- Min/max lengths enforced
- Email format validated

### 5. NoSQL Injection Prevention
- `express-mongo-sanitize` strips `$` and `.` from query/body/params

### 6. Code Execution Security
- **User code NEVER executes on the application server**
- All execution routed through external sandboxed services:
  - Piston API (primary) — isolated containers
  - Judge0 (optional) — containerized judge
- Code size capped at 50 KB
- Execution timeout enforced server-side

### 7. Authentication
- Passwords hashed with `bcryptjs` (salt rounds: 10+)
- Access tokens expire after 15 minutes (`ACCESS_TOKEN_TTL`), stay in browser memory, and are rejected once their refresh session is revoked
- `protect` middleware validates JWT on every protected route
- Role-based access: `adminOnly` middleware for admin routes

### 8. Environment Variables
- All secrets in `.env` (never committed)
- `.env.example` documents required variables without values
- API keys never sent to frontend

### 9. Error Handling
- Global error handler strips stack traces in production
- Sensitive errors (DB errors, internal failures) are sanitized
- Error response shape: `{ message, ...(dev: stack) }`

### 10. Body Limits
- JSON body limit: 50 KB (prevents memory exhaustion attacks)

---

## Remaining Security Recommendations (Future)

- [ ] Add CSRF tokens for cookie-based sessions
- [ ] Implement account email verification
- [ ] Add login brute-force account lockout
- [ ] Set up centralized logging (Winston + log rotation)
- [ ] Conduct a full OWASP Top 10 audit before public launch
- [ ] Add Dependabot / npm audit in CI/CD pipeline
