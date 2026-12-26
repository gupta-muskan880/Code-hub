const express = require('express');
const router = express.Router();
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const UserData = require('../models/UserData');
const Submission = require('../models/Submission');
const {
  AuthAuditLog,
  SQLSubmission,
  QuizAttempt,
  JobApplication,
  InterviewSession,
  AssessmentAttempt,
  RoadmapProgress,
  UserNotebook,
  Notification,
} = require('../models/PlatformModels');
const { MistakeRecord, RevisionItem, StudyPlan } = require('../models/Learning');
const { isDBConnected, isProdFallbackBlocked, getFallbackStore, saveFallbackStore } = require('../db');
const { ensureArray, makeFallbackId } = require('../repositories/store');
const sessions = require('../services/sessionStore');
const authTokens = require('../services/authTokenStore');
const { validateSignup, validateLogin, validateChangePassword } = require('../middleware/validate');
const { createEmptyUserData } = require('../utils/badges');
const { getEmailConfigStatus, sendAuthEmail, getOAuthProviderStatus } = require('../services/emailService');

const isProd = () => process.env.NODE_ENV === 'production';
const JWT_ALGORITHM = 'HS256';
const REFRESH_COOKIE_NAME = 'nq_refresh';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_DEV_ORIGINS = ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5000'];
// Precomputed per-process dummy hash so non-existent email logins take comparable bcrypt time.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 12);

// JWT_SECRET: fail fast in production if missing, placeholder, or too weak (< 32 chars)
let JWT_SECRET = process.env.JWT_SECRET;
const isWeakSecret = (s) =>
  !s ||
  typeof s !== 'string' ||
  s.includes('your_very_long_random') ||
  (isProd() && s.trim().length < 32);

if (isWeakSecret(JWT_SECRET)) {
  if (isProd()) {
    throw new Error(
      'CRITICAL SECURITY ERROR: JWT_SECRET must be set to a strong random secret (>= 32 chars) in production.'
    );
  }
  JWT_SECRET = 'codehub_super_secret_jwt_key_2026_dev';
  console.warn(
    '⚠️  WARNING: JWT_SECRET is not set in environment variables. ' +
    'Using a development-only secret. Set JWT_SECRET in your .env file before deploying!'
  );
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function getAllowedOrigins() {
  if (process.env.ALLOWED_ORIGINS && process.env.ALLOWED_ORIGINS.trim()) {
    return process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return isProd() ? [] : DEFAULT_DEV_ORIGINS;
}

function checkCsrfOrigin(req, res, actionLabel = 'request') {
  const origin = req.headers.origin;
  if (!origin) return true;
  const allowed = getAllowedOrigins();
  if (!allowed.includes(origin)) {
    logAuthAudit(req, 'csrf_origin_rejected', { success: false, details: `Blocked ${actionLabel} from disallowed origin` });
    res.status(403).json({ message: `Cross-origin ${actionLabel} rejected` });
    return false;
  }
  return true;
}

function parseCookies(header = '') {
  const cookies = {};
  if (!header || typeof header !== 'string') return cookies;
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function setRefreshCookie(res, refreshToken) {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'lax',
    path: '/',
    maxAge: REFRESH_TTL_MS,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd(),
    sameSite: 'lax',
    path: '/',
  });
}

async function logAuthAudit(req, action, { userId = '', email = '', success = true, details = '' } = {}) {
  try {
    const ipHash = req?.ip ? hashToken(req.ip).slice(0, 16) : '';
    const userAgent = String(req?.headers?.['user-agent'] || '').slice(0, 240);
    const doc = {
      userId: String(userId || ''),
      email: String(email || '').toLowerCase(),
      action,
      success: Boolean(success),
      ipHash,
      userAgent,
      details: String(details || '').slice(0, 300),
    };
    if (isDBConnected()) {
      await AuthAuditLog.create(doc);
      return;
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'authAuditLogs');
    list.unshift({ _id: makeFallbackId('aud'), ...doc, createdAt: new Date().toISOString() });
    if (list.length > 2000) list.length = 2000;
    saveFallbackStore();
  } catch (_) {}
}

async function issueRefreshToken(user, familyId, req) {
  const raw = crypto.randomBytes(40).toString('hex');
  await sessions.create({
    tokenHash: hashToken(raw),
    familyId,
    userId: String(user._id || user.id),
    email: user.email,
    username: user.username,
    role: user.role,
    userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 240),
    ipHash: req?.ip ? hashToken(req.ip).slice(0, 16) : '',
    lastUsedAt: new Date(),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  return raw;
}

/** Starts a new session family: sets the refresh cookie, returns the access token. */
async function startSession(req, res, user) {
  const familyId = crypto.randomUUID();
  setRefreshCookie(res, await issueRefreshToken(user, familyId, req));
  return generateToken(user, familyId);
}

// An access token is only good while the session it came from is still active.
async function verifyAccessToken(token) {
  const decoded = jwt.verify(token, JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
  if (decoded.sid && !(await sessions.isFamilyActive(decoded.sid))) {
    throw new Error('Session has been revoked');
  }
  return decoded;
}

function bearerToken(req) {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.split(' ')[1] : null;
}

const protect = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ message: 'No token, unauthorized' });
  try {
    req.user = await verifyAccessToken(token);
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
  next();
};

const optionalProtect = async (req, res, next) => {
  const token = bearerToken(req);
  if (token) {
    try {
      req.user = await verifyAccessToken(token);
    } catch (_) {}
  }
  next();
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    logAuthAudit(req, 'admin_access_denied', {
      userId: req.user?.id || '',
      email: req.user?.email || '',
      success: false,
      details: `${req.method} ${req.originalUrl || req.path}`,
    });
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

const VALID_EXPIRY_PATTERN = /^\d+[smh]$/;

const generateToken = (user, familyId) => {
  // Deliberately not JWT_EXPIRES_IN: older .env files set that to days.
  const ttl = process.env.ACCESS_TOKEN_TTL;
  const expiresIn = ttl && VALID_EXPIRY_PATTERN.test(ttl) ? ttl : '15m';
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      role: user.role,
      username: user.username,
      sid: familyId,
      jti: crypto.randomUUID(),
    },
    JWT_SECRET,
    { expiresIn, algorithm: JWT_ALGORITHM }
  );
};

router.post('/signup', validateSignup, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    // SECURITY: Never accept role from request body — self-registered users are always 'user'.
    const { username, email, password } = req.body;
    const cleanEmail = email.toLowerCase().trim();

    if (isDBConnected()) {
      const exists = await User.findOne({ email: cleanEmail });
      if (exists) return res.status(400).json({ message: 'Email already registered' });
      const user = new User({ username: username.trim(), email: cleanEmail, password, role: 'user' });
      await user.save();
      const token = await startSession(req, res, user);
      await logAuthAudit(req, 'signup_success', { userId: user._id, email: cleanEmail, success: true });
      return res.status(201).json({
        token,
        user: { id: user._id, username: user.username, email: user.email, role: user.role }
      });
    }

    const store = getFallbackStore();
    if (store.users.some(u => u.email.toLowerCase() === cleanEmail)) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const newUser = {
      _id: 'user_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      username: username.trim(),
      email: cleanEmail,
      passwordHash: bcrypt.hashSync(password, 12),
      role: 'user',
      createdAt: new Date().toISOString()
    };
    store.users.push(newUser);
    store.userData[newUser._id] = createEmptyUserData(newUser._id);
    saveFallbackStore();
    const token = await startSession(req, res, newUser);
    await logAuthAudit(req, 'signup_success', { userId: newUser._id, email: cleanEmail, success: true });
    res.status(201).json({
      token,
      user: { id: newUser._id, username: newUser.username, email: newUser.email, role: newUser.role }
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: isProd() ? 'Signup failed' : err.message });
  }
});

router.post('/login', validateLogin, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    const { email, password } = req.body;
    const cleanEmail = email.toLowerCase().trim();

    if (isDBConnected()) {
      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
        await logAuthAudit(req, 'login_failed', { email: cleanEmail, success: false, details: 'invalid_credentials' });
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        await logAuthAudit(req, 'login_failed', { userId: user._id, email: cleanEmail, success: false, details: 'invalid_credentials' });
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      const token = await startSession(req, res, user);
      await logAuthAudit(req, 'login_success', { userId: user._id, email: cleanEmail, success: true });
      return res.json({
        token,
        user: { id: user._id, username: user.username, email: user.email, role: user.role }
      });
    }

    const store = getFallbackStore();
    const user = store.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      bcrypt.compareSync(password, DUMMY_PASSWORD_HASH);
      await logAuthAudit(req, 'login_failed', { email: cleanEmail, success: false, details: 'invalid_credentials' });
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      await logAuthAudit(req, 'login_failed', { userId: user._id, email: cleanEmail, success: false, details: 'invalid_credentials' });
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const token = await startSession(req, res, user);
    await logAuthAudit(req, 'login_success', { userId: user._id, email: cleanEmail, success: true });
    res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: isProd() ? 'Login failed' : err.message });
  }
});

// Rotating refresh token endpoint (cookie-based) with origin CSRF guard & reuse detection
router.post('/auth/refresh', async (req, res) => {
  if (isProdFallbackBlocked()) {
    return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
  }
  if (!checkCsrfOrigin(req, res, 'refresh')) return;
  const rawRefresh = parseCookies(req.headers.cookie || '')[REFRESH_COOKIE_NAME];
  if (!rawRefresh) {
    return res.status(401).json({ message: 'No refresh token' });
  }
  const hashed = hashToken(rawRefresh);
  const session = await sessions.findByHash(hashed);

  const reject = (message) => {
    clearRefreshCookie(res);
    return res.status(401).json({ message });
  };
  // A rotated token presented again means it was copied: end the whole family.
  const rejectReuse = async () => {
    await sessions.revokeFamily(session.familyId);
    await logAuthAudit(req, 'refresh_reuse_detected', { userId: session.userId, email: session.email, success: false });
    return reject('Session invalidated for security. Please log in again.');
  };

  if (session?.replacedByHash) return rejectReuse();
  if (!session || session.revokedAt || new Date(session.expiresAt).getTime() <= Date.now()) {
    return reject('Refresh token expired or invalid');
  }

  // Read the account again so deletions and role changes apply immediately.
  const user = isDBConnected()
    ? await User.findById(session.userId).select('-password').lean()
    : (getFallbackStore().users || []).find((u) => String(u._id) === session.userId);
  if (!user) {
    await sessions.revokeFamily(session.familyId);
    return reject('Refresh token expired or invalid');
  }

  // Store the successor first, then claim the old token. A concurrent request
  // that loses the claim revokes the family, successor included.
  const newRefresh = await issueRefreshToken(user, session.familyId, req);
  if (!(await sessions.claimForRotation(hashed, hashToken(newRefresh)))) return rejectReuse();

  setRefreshCookie(res, newRefresh);
  return res.json({
    token: generateToken(user, session.familyId),
    user: { id: String(user._id), email: user.email, role: user.role, username: user.username },
  });
});

router.post('/logout', async (req, res) => {
  if (!checkCsrfOrigin(req, res, 'logout')) return;
  const families = new Set();
  let actorId = '';
  let actorEmail = '';
  const token = bearerToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
      families.add(decoded.sid);
      actorId = decoded.id || '';
      actorEmail = decoded.email || '';
    } catch (_) {}
  }
  const rawRefresh = parseCookies(req.headers.cookie || '')[REFRESH_COOKIE_NAME];
  if (rawRefresh) {
    const row = await sessions.findByHash(hashToken(rawRefresh));
    families.add(row?.familyId);
    if (!actorId && row?.userId) actorId = row.userId;
    if (!actorEmail && row?.email) actorEmail = row.email;
  }
  for (const familyId of families) await sessions.revokeFamily(familyId);
  clearRefreshCookie(res);
  if (actorId || actorEmail) {
    await logAuthAudit(req, 'logout', { userId: actorId, email: actorEmail, success: true });
  }
  res.json({ message: 'Logged out successfully' });
});

router.post('/auth/change-password', protect, validateChangePassword, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    const { currentPassword, newPassword } = req.body;
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must differ from current password' });
    }

    if (isDBConnected()) {
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      const ok = await user.comparePassword(currentPassword);
      if (!ok) return res.status(401).json({ message: 'Current password is incorrect' });
      user.password = newPassword;
      await user.save();
    } else {
      const store = getFallbackStore();
      const user = store.users.find(u => String(u._id) === String(req.user.id));
      if (!user) return res.status(404).json({ message: 'User not found' });
      const ok = bcrypt.compareSync(currentPassword, user.passwordHash);
      if (!ok) return res.status(401).json({ message: 'Current password is incorrect' });
      user.passwordHash = bcrypt.hashSync(newPassword, 12);
      saveFallbackStore();
    }

    await sessions.revokeAllForUser(req.user.id);
    clearRefreshCookie(res);
    await logAuthAudit(req, 'password_changed', { userId: req.user.id, email: req.user.email, success: true });
    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ message: isProd() ? 'Password update failed' : err.message });
  }
});

router.get('/me', protect, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    if (isDBConnected()) {
      const user = await User.findById(req.user.id).select('-password');
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json(user);
    }
    const store = getFallbackStore();
    const user = store.users.find(u => u._id === req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const { passwordHash, ...safeUser } = user;
    res.json(safeUser);
  } catch (err) {
    res.status(500).json({ message: isProd() ? 'Error fetching user' : err.message });
  }
});

// Persisted hashed one-time tokens (MongoDB TTL + atomic findOneAndDelete, dev JSON fallback)
const RESET_TTL_MS = 30 * 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

router.post('/auth/request-verification', protect, async (req, res) => {
  if (isProdFallbackBlocked()) {
    return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
  }
  const raw = crypto.randomBytes(32).toString('hex');
  await authTokens.createToken({
    rawToken: raw,
    purpose: 'verify',
    ttlMs: VERIFY_TTL_MS,
    userId: String(req.user.id),
    email: req.user.email,
  });
  const delivery = await sendAuthEmail({
    to: req.user.email,
    subject: 'Verify your NexQode email',
    text: `Verification token: ${raw}`,
  });
  res.json({
    message: delivery.sent
      ? 'Verification email sent.'
      : 'Verification token generated, but SMTP is not configured in this environment.',
    emailConfigured: delivery.configured,
    sent: delivery.sent,
    ...(process.env.NODE_ENV !== 'production' && !delivery.sent ? { devToken: raw } : {}),
  });
});

router.get('/auth/verify-email/:token', async (req, res) => {
  if (isProdFallbackBlocked()) {
    return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
  }
  const entry = await authTokens.consumeToken({ rawToken: req.params.token, purpose: 'verify' });
  if (!entry) {
    return res.status(400).json({ message: 'Verification token is invalid or expired' });
  }
  if (isDBConnected()) {
    await User.findByIdAndUpdate(entry.userId, { emailVerified: true }).catch(() => {});
  } else {
    const store = getFallbackStore();
    const user = (store.users || []).find((u) => String(u._id) === entry.userId);
    if (user) {
      user.emailVerified = true;
      saveFallbackStore();
    }
  }
  await logAuthAudit(req, 'email_verified', { userId: entry.userId, email: entry.email, success: true });
  res.json({ verified: true, message: 'Email verified successfully.' });
});

router.post('/auth/forgot-password', async (req, res) => {
  if (isProdFallbackBlocked()) {
    return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
  }
  // Always return generic success message to prevent account enumeration
  const genericMsg = 'If an account matches that email, password reset instructions have been prepared.';
  const rawEmail = req.body?.email;
  if (typeof rawEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail.trim())) {
    return res.status(400).json({ message: 'Valid email is required' });
  }
  const cleanEmail = rawEmail.trim().toLowerCase();

  let foundUser = null;
  if (isDBConnected()) {
    foundUser = await User.findOne({ email: cleanEmail }).select('_id email').lean();
  } else {
    foundUser = (getFallbackStore().users || []).find((u) => u.email.toLowerCase() === cleanEmail);
  }

  let delivery = { sent: false, configured: getEmailConfigStatus().configured };
  let devToken = undefined;
  if (foundUser) {
    const raw = crypto.randomBytes(32).toString('hex');
    await authTokens.createToken({
      rawToken: raw,
      purpose: 'reset',
      ttlMs: RESET_TTL_MS,
      userId: String(foundUser._id),
      email: cleanEmail,
    });
    delivery = await sendAuthEmail({
      to: cleanEmail,
      subject: 'Reset your NexQode password',
      text: `Reset token: ${raw}`,
    });
    if (process.env.NODE_ENV !== 'production' && !delivery.sent) {
      devToken = raw;
    }
  }
  await logAuthAudit(req, 'password_reset_requested', { email: cleanEmail, success: true });
  res.json({
    message: genericMsg,
    emailConfigured: delivery.configured,
    ...(devToken ? { devToken } : {}),
  });
});

router.post('/auth/reset-password', async (req, res) => {
  if (isProdFallbackBlocked()) {
    return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
  }
  const { token, newPassword } = req.body || {};
  if (typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({ message: 'Reset token is required' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || !/(?=.*[a-zA-Z])(?=.*[0-9])/.test(newPassword)) {
    return res.status(400).json({ message: 'New password must be at least 8 characters with letters and numbers' });
  }
  const entry = await authTokens.consumeToken({ rawToken: token, purpose: 'reset' });
  if (!entry) {
    await logAuthAudit(req, 'password_reset_failed', { success: false, details: 'invalid_or_expired_token' });
    return res.status(400).json({ message: 'Reset token is invalid or expired' });
  }

  if (isDBConnected()) {
    const user = await User.findById(entry.userId);
    if (!user) return res.status(404).json({ message: 'Account not found' });
    user.password = newPassword;
    await user.save();
  } else {
    const store = getFallbackStore();
    const user = (store.users || []).find((u) => String(u._id) === entry.userId);
    if (!user) return res.status(404).json({ message: 'Account not found' });
    user.passwordHash = bcrypt.hashSync(newPassword, 12);
    saveFallbackStore();
  }

  await sessions.revokeAllForUser(entry.userId);
  await logAuthAudit(req, 'password_reset', { userId: entry.userId, email: entry.email, success: true });
  res.json({ message: 'Password reset successfully. Please log in with your new password.' });
});

router.get('/auth/providers', (req, res) => {
  res.json({
    email: getEmailConfigStatus(),
    oauth: getOAuthProviderStatus(),
  });
});

router.get('/auth/oauth/:provider', async (req, res) => {
  if (isProdFallbackBlocked()) {
    return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
  }
  const provider = String(req.params.provider || '').toLowerCase();
  if (!['google', 'github'].includes(provider)) {
    return res.status(404).json({ message: 'Unsupported OAuth provider' });
  }
  const status = getOAuthProviderStatus()[provider];
  if (!status.configured) {
    return res.status(503).json({
      provider,
      configured: false,
      message: `${provider} OAuth credentials are not configured in this environment.`,
    });
  }
  const state = crypto.randomBytes(24).toString('hex');
  await authTokens.createToken({
    rawToken: state,
    purpose: 'oauth_state',
    ttlMs: OAUTH_STATE_TTL_MS,
    provider,
  });
  const redirectUri = encodeURIComponent(
    `${process.env.BACKEND_URL || 'http://localhost:5000'}/auth/oauth/${provider}/callback`
  );
  const authUrl =
    provider === 'google'
      ? `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(process.env.GOOGLE_CLIENT_ID)}&redirect_uri=${redirectUri}&response_type=code&scope=openid%20email%20profile&state=${state}`
      : `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(process.env.GITHUB_CLIENT_ID)}&redirect_uri=${redirectUri}&scope=read:user%20user:email&state=${state}`;
  res.json({ provider, configured: true, state, authUrl });
});

router.get('/auth/oauth/:provider/callback', async (req, res) => {
  if (isProdFallbackBlocked()) {
    return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
  }
  const provider = String(req.params.provider || '').toLowerCase();
  if (!['google', 'github'].includes(provider)) {
    return res.status(404).json({ message: 'Unsupported OAuth provider' });
  }
  const { state } = req.query || {};
  const consumed = await authTokens.consumeToken({
    rawToken: typeof state === 'string' ? state : '',
    purpose: 'oauth_state',
    provider,
  });
  if (!consumed) {
    return res.status(400).json({ message: 'Invalid or expired OAuth state parameter.' });
  }
  return res.status(501).json({
    message: 'OAuth token exchange requires live provider credentials and callback verification.',
  });
});

// ── Active Session Management, Logout All, Export & Account Deletion ─────────
router.get('/auth/sessions', protect, async (req, res) => {
  res.json({ sessions: await sessions.listActive(req.user.id) });
});

router.delete('/auth/sessions/:sessionId', protect, async (req, res) => {
  const uid = String(req.user.id);
  if (!(await sessions.revokeOwned(uid, String(req.params.sessionId)))) {
    return res.status(404).json({ message: 'Session not found' });
  }
  await logAuthAudit(req, 'session_revoked', { userId: uid, email: req.user.email, success: true });
  res.json({ revoked: true });
});

router.post('/auth/logout-all', protect, async (req, res) => {
  const uid = String(req.user.id);
  const count = await sessions.revokeAllForUser(uid);
  clearRefreshCookie(res);
  await logAuthAudit(req, 'logout_all', { userId: uid, email: req.user.email, success: true });
  res.json({ message: 'All sessions revoked.', revokedCount: count });
});

router.get('/auth/export', protect, async (req, res) => {
  if (isProdFallbackBlocked()) return res.status(503).json({ message: 'Database unavailable' });
  const uid = String(req.user.id);
  try {
    if (isDBConnected()) {
      const [user, userData, submissions, sqlSubmissions, quizAttempts, applications, mistakes, revisions, studyPlan, interviews, assessments, roadmaps, notebooks, notifications] = await Promise.all([
        User.findById(uid).select('-password').lean(),
        UserData.findOne({ userId: uid }).lean(),
        Submission.find({ userId: uid }).select('-__v').limit(500).lean(),
        SQLSubmission.find({ userId: uid }).limit(500).lean(),
        QuizAttempt.find({ userId: uid }).limit(500).lean(),
        JobApplication.find({ userId: uid }).limit(500).lean(),
        MistakeRecord.find({ userId: uid }).limit(500).lean(),
        RevisionItem.find({ userId: uid }).limit(500).lean(),
        StudyPlan.findOne({ userId: uid }).lean(),
        InterviewSession.find({ userId: uid }).limit(200).lean(),
        AssessmentAttempt.find({ userId: uid }).limit(200).lean(),
        RoadmapProgress.find({ userId: uid }).lean(),
        UserNotebook.find({ userId: uid }).lean(),
        Notification.find({ userId: uid }).limit(200).lean(),
      ]);
      return res.json({
        exportedAt: new Date().toISOString(),
        user,
        userData,
        submissions,
        sqlSubmissions,
        quizAttempts,
        applications,
        mistakes,
        revisions,
        studyPlan,
        interviews,
        assessments,
        roadmaps,
        notebooks,
        notifications,
      });
    }
    const store = getFallbackStore();
    const u = (store.users || []).find((x) => String(x._id) === uid);
    const { passwordHash, password, ...safeUser } = u || {};
    return res.json({
      exportedAt: new Date().toISOString(),
      user: safeUser,
      userData: store.userData?.[uid] || null,
      submissions: (store.submissions || []).filter((s) => String(s.userId) === uid),
      sqlSubmissions: (store.sqlSubmissions || []).filter((s) => String(s.userId) === uid),
      quizAttempts: (store.quizAttempts || []).filter((s) => String(s.userId) === uid),
      applications: (store.applications || []).filter((s) => String(s.userId) === uid),
      mistakes: (store.mistakeRecords || []).filter((s) => String(s.userId) === uid),
      revisions: (store.revisionItems || []).filter((s) => String(s.userId) === uid),
      studyPlan: (store.studyPlans || {})[uid] || null,
      interviews: (store.interviewSessions || []).filter((s) => String(s.userId) === uid),
      assessments: (store.assessmentAttempts || []).filter((s) => String(s.userId) === uid),
      roadmaps: (store.roadmapProgress || []).filter((s) => String(s.userId) === uid),
      notebooks: (store.notebooks || []).filter((s) => String(s.userId) === uid),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to export user data' });
  }
});

router.delete('/auth/account', protect, async (req, res) => {
  if (isProdFallbackBlocked()) return res.status(503).json({ message: 'Database unavailable' });
  const { password } = req.body || {};
  if (!password || typeof password !== 'string') {
    return res.status(400).json({ message: 'Password confirmation is required to delete your account.' });
  }
  const uid = String(req.user.id);
  try {
    if (isDBConnected()) {
      const user = await User.findById(uid);
      if (!user) return res.status(404).json({ message: 'Account not found' });
      const ok = await user.comparePassword(password);
      if (!ok) return res.status(401).json({ message: 'Incorrect password' });
      await Promise.all([
        User.findByIdAndDelete(uid),
        UserData.deleteMany({ userId: uid }),
        Submission.deleteMany({ userId: uid }),
        SQLSubmission.deleteMany({ userId: uid }),
        QuizAttempt.deleteMany({ userId: uid }),
        InterviewSession.deleteMany({ userId: uid }),
        AssessmentAttempt.deleteMany({ userId: uid }),
        MistakeRecord.deleteMany({ userId: uid }),
        RevisionItem.deleteMany({ userId: uid }),
        StudyPlan.deleteMany({ userId: uid }),
        JobApplication.deleteMany({ userId: uid }),
        UserNotebook.deleteMany({ userId: uid }),
        Notification.deleteMany({ userId: uid }),
        RoadmapProgress.deleteMany({ userId: uid }),
      ]);
    } else {
      const store = getFallbackStore();
      const user = (store.users || []).find((u) => String(u._id) === uid);
      if (!user) return res.status(404).json({ message: 'Account not found' });
      const ok = bcrypt.compareSync(password, user.passwordHash);
      if (!ok) return res.status(401).json({ message: 'Incorrect password' });
      store.users = store.users.filter((u) => String(u._id) !== uid);
      if (store.userData) delete store.userData[uid];
      for (const key of ['submissions', 'sqlSubmissions', 'quizAttempts', 'mistakeRecords', 'revisionItems', 'applications', 'interviewSessions', 'assessmentAttempts', 'roadmapProgress', 'notebooks', 'notifications', 'authTokens']) {
        if (Array.isArray(store[key])) store[key] = store[key].filter((x) => String(x.userId) !== uid);
      }
      saveFallbackStore();
    }
    await sessions.deleteAllForUser(uid);
    clearRefreshCookie(res);
    await logAuthAudit(req, 'account_deleted', { userId: uid, email: req.user.email, success: true });
    return res.json({ deleted: true, message: 'Account deleted permanently.' });
  } catch (err) {
    return res.status(500).json({ message: 'Account deletion failed' });
  }
});

router.get('/admin/users', protect, adminOnly, async (req, res) => {
  try {
    if (isProdFallbackBlocked()) {
      return res.status(503).json({ message: 'Database unavailable. Please try again later.' });
    }
    if (isDBConnected()) {
      const users = await User.find().select('-password');
      return res.json(users);
    }
    const store = getFallbackStore();
    res.json(store.users.map(({ passwordHash, ...u }) => u));
  } catch (err) {
    res.status(500).json({ message: isProd() ? 'Error fetching users' : err.message });
  }
});

module.exports = { router, protect, optionalProtect, adminOnly, JWT_SECRET, JWT_ALGORITHM };
