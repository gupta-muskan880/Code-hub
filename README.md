# NexQode 🚀

**An AI-Powered DSA Practice & Interview Preparation Platform**

NexQode is a production-ready, full-stack coding platform featuring a secure online judge, AI tutoring, mock interviews, gamification, and deep analytics — built for serious developers preparing for technical interviews.

---

## ✨ Features

| Feature | Status |
|---|---|
| 🧑‍💻 Online Code Execution (Piston + Judge0) | ✅ Live |
| 🎯 Problem Library with Search & Filters | ✅ Live |
| 🤖 AI Tutor (Gemini + Groq) with hints, review, debug | ✅ Live |
| 🎙️ AI Mock Interviews (DSA, HR, OS, DBMS, OOP, CN) | ✅ Live |
| 📊 Analytics Dashboard with Recharts | ✅ Live |
| 🏆 Leaderboard | ✅ Live |
| 🔐 Secure JWT Authentication + bcrypt | ✅ Live |
| 🛡️ Security: Helmet, CORS, Rate Limiting, Sanitization | ✅ Live |
| 📝 Per-problem code auto-save (localStorage) | ✅ Live |
| 🔁 Submission History per problem | ✅ Live |

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Monaco Editor |
| Backend | Node.js, Express 5 |
| Database | MongoDB + Mongoose (falls back to `local_db.json`) |
| Auth | JWT + bcryptjs |
| AI | Google Gemini (primary) + Groq (fallback) |
| Code Execution | Piston API (primary) + Judge0 (optional) |
| Charts | Recharts |
| Notifications | react-hot-toast |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (optional — app works with file-based fallback)
- pnpm or npm

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd code-hub

# Install backend deps
cd backend && npm install

# Install frontend deps
cd ../frontend && npm install
```

### 2. Configure Environment

```bash
cd backend
cp .env.example .env
# Edit .env with your API keys (see .env.example for all variables)
```

**Required keys to get started:**
- `JWT_SECRET` — generate with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
- `GEMINI_API_KEY` — get from [Google AI Studio](https://aistudio.google.com)

**Optional (for enhanced features):**
- `GROQ_API_KEY` — AI fallback, free at [console.groq.com](https://console.groq.com)
- `MONGO_URI` — without this, app uses `local_db.json`
- `JUDGE0_API_KEY` — Judge0 via RapidAPI (Piston is free and works without any key)

### 3. Run Development Servers

```bash
# Terminal 1 — Backend
cd backend && npm run dev
# Runs on http://localhost:5000

# Terminal 2 — Frontend
cd frontend && npm run dev
# Runs on http://localhost:5173
```

### 4. Build for Production

```bash
cd frontend && npm run build
# Output: frontend/dist/
```

---

## 📁 Project Structure

```
code-hub/
├── backend/
│   ├── index.js              # Express app entry, security middleware
│   ├── routes/
│   │   ├── auth.js           # Login, signup, JWT, protect middleware
│   │   ├── api.js            # Problems, submissions, analytics, leaderboard
│   │   ├── execute.js        # Code submission + test-case judging
│   │   ├── ai.js             # AI tutor endpoints (hint/review/debug/chat)
│   │   ├── problems.js       # CRUD for problems (admin protected)
│   │   └── user.js           # User profile, stats, bookmarks
│   ├── middleware/
│   │   ├── errorHandler.js   # Global error handler
│   │   ├── rateLimiter.js    # Per-route rate limits
│   │   └── validate.js       # Zod validators
│   ├── models/               # Mongoose schemas
│   ├── services/
│   │   └── executionService.js  # Piston + Judge0 adapter
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── pages/            # Route-level page components
│   │   ├── components/       # Shared UI components
│   │   ├── context/          # AuthContext, ThemeContext
│   │   └── App.jsx           # Routes
│   └── vite.config.js
├── README.md
├── ARCHITECTURE.md
├── SECURITY.md
└── CHANGELOG.md
```

---

## 🔑 API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/signup` | Register user |
| POST | `/auth/login` | Login, returns JWT |
| GET | `/api/problems` | List problems (paginated) |
| GET | `/api/problems/:id` | Problem detail |
| POST | `/api/execute` | Run code (Piston) |
| POST | `/execute/submit` | Submit + judge against test cases |
| POST | `/api/ai/analyze` | AI tutor (hint/review/debug/explain) |
| POST | `/api/ai/interview` | AI mock interview |
| GET | `/api/analytics` | User analytics |
| GET | `/api/leaderboard` | Global leaderboard |
| GET | `/api/submissions/problem/:id` | Submission history |

---

## 📄 License

MIT — feel free to use, modify, and deploy.
