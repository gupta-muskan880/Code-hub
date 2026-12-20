/**
 * Centralized environment validation (Phase 4 & 22).
 * Fails fast in production on missing critical secrets/URIs; warns honestly in dev.
 */
const { z } = require('zod');

const isProd = () => process.env.NODE_ENV === 'production';

function validateEnvironment() {
  const warnings = [];
  const errors = [];

  if (isProd()) {
    if (!process.env.MONGO_URI || !process.env.MONGO_URI.trim()) {
      errors.push('MONGO_URI is required in production (silent JSON fallback is disabled).');
    }
    const jwt = process.env.JWT_SECRET || '';
    if (!jwt || jwt.length < 32 || jwt.includes('your_very_long_random')) {
      errors.push('JWT_SECRET must be at least 32 random characters in production.');
    }
    if (!process.env.ALLOWED_ORIGINS || !process.env.ALLOWED_ORIGINS.trim()) {
      warnings.push('ALLOWED_ORIGINS is unset; configure explicit HTTPS frontend origins.');
    }
  } else {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('your_very_long_random')) {
      warnings.push('JWT_SECRET is missing or placeholder (using development-only secret).');
    }
  }

  const pistonIsPublic = !process.env.PISTON_URL || process.env.PISTON_URL.includes('emkc.org');
  if (pistonIsPublic && !process.env.PISTON_API_KEY && !process.env.JUDGE0_API_KEY) {
    warnings.push('No live code execution provider key configured (self-host Piston or set PISTON_API_KEY / JUDGE0_API_KEY).');
  }
  if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) {
    warnings.push('No AI provider keys configured (GEMINI_API_KEY / GROQ_API_KEY). AI endpoints will return 503.');
  }

  return {
    ok: errors.length === 0,
    environment: process.env.NODE_ENV || 'development',
    errors,
    warnings,
    configured: {
      mongodb: Boolean(process.env.MONGO_URI && process.env.MONGO_URI.trim()),
      jwt: Boolean(process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 32),
      gemini: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
      groq: Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()),
      pistonAuth: Boolean(process.env.PISTON_API_KEY && process.env.PISTON_API_KEY.trim()),
      pistonCustom: Boolean(process.env.PISTON_URL && !process.env.PISTON_URL.includes('emkc.org')),
      judge0: Boolean(process.env.JUDGE0_API_KEY && process.env.JUDGE0_API_KEY.trim()),
      smtp: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
      googleOAuth: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      githubOAuth: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    },
  };
}

module.exports = { validateEnvironment, isProd };
