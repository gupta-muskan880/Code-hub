const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
require('dotenv').config();

const { initDB, isDBConnected, isProdFallbackBlocked, getFallbackStore } = require('./db');
const Problem = require('./models/Problem');
const { sanitizeProblem } = require('./utils/sanitize');
const errorHandler = require('./middleware/errorHandler');
const requestIdMiddleware = require('./middleware/requestId');
const { authLimiter, authRecoveryLimiter, refreshLimiter, aiLimiter, executeLimiter, generalLimiter } = require('./middleware/rateLimiter');

const app = express();
const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');
const frontendIndexPath = path.join(frontendDistPath, 'index.html');
const hasFrontendBuild = () => fs.existsSync(frontendIndexPath);

// Security headers with CSP compatible with bundled SPA and Monaco Editor
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https://api.github.com', 'https://codeforces.com', 'https://cdn.jsdelivr.net'],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// Request ID and structured access logging
app.use(requestIdMiddleware);

// Strict CORS
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
    : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5000'],
  credentials: true,
}));

// Serve built frontend static assets before API rate limiting
if (hasFrontendBuild()) {
  app.use(express.static(frontendDistPath));
}

// Body parsing with size limit to prevent huge payloads
app.use(express.json({ limit: '50kb' }));

// Mongo injection sanitization (Express 5 compatible: req.query is getter-only)
app.use((req, res, next) => {
  if (req.body) req.body = mongoSanitize.sanitize(req.body);
  if (req.params) mongoSanitize.sanitize(req.params);
  if (req.headers) mongoSanitize.sanitize(req.headers);
  if (req.query) {
    const sanitizedQuery = mongoSanitize.sanitize({ ...req.query });
    Object.defineProperty(req, 'query', {
      value: sanitizedQuery,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  next();
});

// Serve React SPA for browser page navigations (avoids collisions on routes like /problems, /login, /signup)
app.use((req, res, next) => {
  if (
    req.method === 'GET' &&
    !req.path.startsWith('/api') &&
    req.path !== '/health' &&
    (req.headers.accept || '').includes('text/html') &&
    hasFrontendBuild()
  ) {
    return res.sendFile(frontendIndexPath);
  }
  next();
});

// Global rate limiter (before routes)
app.use(generalLimiter);

// Resilient DB initialization with auto-seeding — bound to direct execution so
// the test runner can require the app without attempting Mongo connections.
if (require.main === module) {
  initDB();
}

// Mount Modular Routes — apply specific limiters before routers
const { router: authRouter } = require('./routes/auth');
const problemsRouter = require('./routes/problems');
const userRouter = require('./routes/user');
const apiRouter = require('./routes/api');
const aiRouter = require('./routes/ai');
const executeRouter = require('./routes/execute');
const codingProfilesRouter = require('./routes/codingProfiles');
const adminRouter = require('./routes/admin');
const learningRouter = require('./routes/learning');
const sqlRouter = require('./routes/sql');
const labsRouter = require('./routes/labs');
const careerRouter = require('./routes/career');
const contestsRouter = require('./routes/contests');
const assessmentsRouter = require('./routes/assessments');
const systemDesignRouter = require('./routes/systemDesign');
const roadmapsRouter = require('./routes/roadmaps');
const interviewsRouter = require('./routes/interviews');

// Auth-specific rate limiters applied to individual endpoints
app.use('/login', authLimiter);
app.use('/signup', authLimiter);
app.use('/auth/forgot-password', authRecoveryLimiter);
app.use('/auth/reset-password', authRecoveryLimiter);
app.use('/auth/request-verification', authRecoveryLimiter);
app.use('/auth/change-password', authRecoveryLimiter);
app.use('/auth/account', authRecoveryLimiter);
app.use('/auth/refresh', refreshLimiter);

// AI and execute specific limiters
app.use('/ai', aiLimiter);
app.use('/api/career/resume-analyze', aiLimiter);
app.use('/api/v1/career/resume-analyze', aiLimiter);
app.use('/api/execute', executeLimiter);
app.use('/execute', executeLimiter);
app.use('/api/v1/execute', executeLimiter);

app.use('/', authRouter);
app.use('/problems', problemsRouter);
app.use('/api/problems', problemsRouter);
app.use('/user', userRouter);
app.use('/api', apiRouter);
app.use('/ai', aiRouter);
app.use('/execute', executeRouter);
app.use('/api/coding-profiles', codingProfilesRouter);
app.use('/api/admin', adminRouter);
app.use('/api/learning', learningRouter);
app.use('/api/sql', sqlRouter);
app.use('/api/labs', labsRouter);
app.use('/api/career', careerRouter);
app.use('/api/contests', contestsRouter);
app.use('/api/assessments', assessmentsRouter);
app.use('/api/system-design', systemDesignRouter);
app.use('/api/roadmaps', roadmapsRouter);
app.use('/api/interviews', interviewsRouter);

// Versioned /api/v1 adapters (backward-compatible)
app.use('/api/v1/problems', problemsRouter);
app.use('/api/v1/execute', executeRouter);
app.use('/api/v1/user', userRouter);
app.use('/api/v1/coding-profiles', codingProfilesRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/learning', learningRouter);
app.use('/api/v1/sql', sqlRouter);
app.use('/api/v1/labs', labsRouter);
app.use('/api/v1/career', careerRouter);
app.use('/api/v1/contests', contestsRouter);
app.use('/api/v1/assessments', assessmentsRouter);
app.use('/api/v1/system-design', systemDesignRouter);
app.use('/api/v1/roadmaps', roadmapsRouter);
app.use('/api/v1/interviews', interviewsRouter);
app.use('/api/v1', apiRouter);

// Daily Challenge Route — sanitized so reference solutions and hidden tests never leak
app.get('/daily-challenge', async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ error: 'Database unavailable' });
    }
    let list = [];
    if (isDBConnected()) {
      list = await Problem.find({}, { solution: 0, solutions: 0, hiddenTestCases: 0, referenceSolution: 0 }).lean();
    } else {
      list = getFallbackStore().problems || [];
    }
    if (list.length === 0) return res.status(404).json({ message: 'No problems found' });
    const today = new Date();
    const seed = today.getUTCFullYear() * 10000 + (today.getUTCMonth() + 1) * 100 + today.getUTCDate();
    const index = seed % list.length;
    res.json(sanitizeProblem(list[index]));
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch daily challenge' });
  }
});

// Health endpoint (liveness)
app.get('/health', (req, res) => {
  const connected = isDBConnected();
  res.json({
    status: isProdFallbackBlocked() ? 'degraded' : 'ok',
    db: connected,
    mode: connected ? 'mongodb' : (process.env.NODE_ENV === 'production' ? 'unavailable' : 'dev_fallback'),
    timestamp: new Date(),
  });
});

// Readiness endpoint (fails 503 if production database is unreachable)
app.get('/ready', (req, res) => {
  const blocked = isProdFallbackBlocked();
  res.status(blocked ? 503 : 200).json({
    ready: !blocked,
    db: isDBConnected(),
    mode: isDBConnected() ? 'mongodb' : (process.env.NODE_ENV === 'production' ? 'unavailable' : 'dev_fallback'),
    timestamp: new Date().toISOString(),
  });
});

// Root Health Route
app.get('/', (req, res) => {
  res.json({
    message: 'CodeHub API running ✅',
    dbConnected: isDBConnected(),
    timestamp: new Date().toISOString()
  });
});

// Global error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Export the app for integration tests (supertest); bind the port only when
// executed directly (dev/prod), never when required by the test runner.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 CodeHub API running on port ${PORT}`);
  });
}

module.exports = { app };
