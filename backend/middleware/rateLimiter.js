const rateLimit = require('express-rate-limit');

// 10 requests per 15 minutes — for /login and /signup
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many auth attempts, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 30 requests per minute — for /ai routes
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many AI requests, please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 20 requests per minute — for /api/execute
const executeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many code executions, please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 200 requests per 15 minutes — global
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 10 requests per minute — for external provider sync endpoints (/api/coding-profiles/:id/sync)
const providerLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many synchronization requests, please try again shortly.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 10 requests per 15 minutes — for sensitive auth recovery / mutation endpoints
const authRecoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { success: false, message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 60 requests per 15 minutes — for /auth/refresh
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { success: false, message: 'Too many refresh requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { authLimiter, authRecoveryLimiter, refreshLimiter, aiLimiter, executeLimiter, generalLimiter, providerLimiter };
