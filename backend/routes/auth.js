const express = require('express');
const router = express.Router();
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const UserData = require('../models/UserData');
const Submission = require('../models/Submission');
const {
  RefreshSession,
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
const { validateSignup, validateLogin, validateChangePassword } = require('../middleware/validate');
const { createEmptyUserData } = require('../utils/badges');
const { getEmailConfigStatus, sendAuthEmail, getOAuthProviderStatus } = require('../services/emailService');

const isProd = () => process.env.NODE_ENV === 'production';
const JWT_ALGORITHM = 'HS256';
const REFRESH_COOKIE_NAME = 'nq_refresh';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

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

// Track revoked access-token JTIs and active hashed refresh tokens in memory
// (persisted to fallback store outside prod so restarts/tests stay consistent).
const revokedJtis = new Map(); // jti -> expiryMs
const refreshSessions = new Map(); // sha256(token) -> { userId, email, role, username, expiresAt }

function pruneExpiredAuthState() {
  const now = Date.now();
  for (const [jti, exp] of revokedJtis.entries()) {
    if (exp <= now) revokedJtis.delete(jti);
  }
  for (const [hash, sess] of refreshSessions.entries()) {
    if (sess.expiresAt <= now) refreshSessions.delete(hash);
  }
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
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

function issueRefreshToken(user, { familyId = null, req = null } = {}) {
  pruneExpiredAuthState();
  const raw = crypto.randomBytes(40).toString('hex');
  const hashed = hashToken(raw);
  const fam = familyId || crypto.randomUUID();
  const expiresAt = Date.now() + REFRESH_TTL_MS;
  const userAgent = String(req?.headers?.['user-agent'] || '').slice(0, 240);
  const ipHash = req?.ip ? hashToken(req.ip).slice(0, 16) : '';
  const sess = {
    sessionId: crypto.randomUUID(),
    tokenHash: hashed,
    familyId: fam,
    userId: String(user._id || user.id),
    email: user.email,
    role: user.role,
    username: user.username,
    userAgent,
    ipHash,
    revokedAt: null,
    replacedByHash: null,
    lastUsedAt: Date.now(),
    expiresAt,
  };
  refreshSessions.set(hashed, sess);
  if (isDBConnected()) {
    RefreshSession.create({
      tokenHash: hashed,
      familyId: fam,
      userId: sess.userId,
      email: sess.email,
      username: sess.username,
      role: sess.role,
      userAgent,
      ipHash,
      expiresAt: new Date(expiresAt),
    }).catch(() => {});
  }
  return raw;
}

function verifyJwtToken(token) {
  const decoded = jwt.verify(token, JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
  if (decoded.jti && revokedJtis.has(decoded.jti)) {
    const err = new Error('Token has been revoked');
    err.name = 'TokenRevokedError';
    throw err;
  }
  return decoded;
}

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  if (!token) return res.status(401).json({ message: 'No token, unauthorized' });
  try {
    req.user = verifyJwtToken(token);
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const optionalProtect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  if (token) {
    try {
      req.user = verifyJwtToken(token);
    } catch (_) {}
  }
  next();
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
  next();
};

const VALID_EXPIRY_PATTERN = /^\d+[smhd]$|^\d+$/;

const generateToken = (user) => {
  const expiresIn = (process.env.JWT_EXPIRES_IN && VALID_EXPIRY_PATTERN.test(process.env.JWT_EXPIRES_IN))
    ? process.env.JWT_EXPIRES_IN
    : '24h';
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      role: user.role,
      username: user.username,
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
      const token = generateToken(user);
      const refreshToken = issueRefreshToken(user);
      setRefreshCookie(res, refreshToken);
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
    const token = generateToken(newUser);
    const refreshToken = issueRefreshToken(newUser);
    setRefreshCookie(res, refreshToken);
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
      if (!user) return res.status(401).json({ message: 'Invalid email or password' });
      const isMatch = await user.comparePassword(password);
      if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });
      const token = generateToken(user);
      const refreshToken = issueRefreshToken(user);
      setRefreshCookie(res, refreshToken);
      return res.json({
        token,
        user: { id: user._id, username: user.username, email: user.email, role: user.role }
      });
    }

    const store = getFallbackStore();
    const user = store.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });
    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });
    const token = generateToken(user);
    const refreshToken = issueRefreshToken(user);
    setRefreshCookie(res, refreshToken);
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
  pruneExpiredAuthState();
  // Lightweight CSRF origin validation for cookie-authenticated refresh
  const origin = req.headers.origin;
  if (origin && process.env.ALLOWED_ORIGINS) {
    const allowed = process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
    if (!allowed.includes(origin)) {
      return res.status(403).json({ message: 'Cross-origin refresh rejected' });
    }
  }
  const cookies = parseCookies(req.headers.cookie || '');
  const rawRefresh = cookies[REFRESH_COOKIE_NAME];
  if (!rawRefresh) {
    return res.status(401).json({ message: 'No refresh token' });
  }
  const hashed = hashToken(rawRefresh);
  let session = refreshSessions.get(hashed);
  if (!session && isDBConnected()) {
    const dbSess = await RefreshSession.findOne({ tokenHash: hashed }).lean();
    if (dbSess) {
      session = {
        ...dbSess,
        sessionId: String(dbSess._id),
        expiresAt: new Date(dbSess.expiresAt).getTime(),
      };
    }
  }
  // Reuse detection: if an already-revoked token is replayed, revoke the entire token family!
  if (session && session.revokedAt) {
    for (const [h, s] of refreshSessions.entries()) {
      if (s.familyId && s.familyId === session.familyId) refreshSessions.delete(h);
    }
    if (isDBConnected()) {
      await RefreshSession.updateMany({ familyId: session.familyId }, { $set: { revokedAt: new Date() } }).catch(() => {});
    }
    await logAuthAudit(req, 'refresh_reuse_detected', { userId: session.userId, email: session.email, success: false });
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Session invalidated for security. Please log in again.' });
  }
  if (!session || session.expiresAt <= Date.now()) {
    refreshSessions.delete(hashed);
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Refresh token expired or invalid' });
  }
  // Mark old token revoked & rotate to a new token in the same family
  const userObj = {
    _id: session.userId,
    email: session.email,
    role: session.role,
    username: session.username,
  };
  const newToken = generateToken(userObj);
  const newRefresh = issueRefreshToken(userObj, { familyId: session.familyId, req });
  const newHash = hashToken(newRefresh);
  session.revokedAt = Date.now();
  session.replacedByHash = newHash;
  if (isDBConnected()) {
    await RefreshSession.updateOne(
      { tokenHash: hashed },
      { $set: { revokedAt: new Date(), replacedByHash: newHash, lastUsedAt: new Date() } }
    ).catch(() => {});
  }
  setRefreshCookie(res, newRefresh);
  return res.json({
    token: newToken,
    user: { id: userObj._id, email: userObj.email, role: userObj.role, username: userObj.username },
  });
});

router.post('/logout', (req, res) => {
  // Revoke active access token JTI if supplied
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
      if (decoded.jti && decoded.exp) {
        revokedJtis.set(decoded.jti, decoded.exp * 1000);
      }
    } catch (_) {}
  }
  // Revoke refresh cookie if present
  const cookies = parseCookies(req.headers.cookie || '');
  if (cookies[REFRESH_COOKIE_NAME]) {
    refreshSessions.delete(hashToken(cookies[REFRESH_COOKIE_NAME]));
  }
  clearRefreshCookie(res);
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

    // Revoke existing refresh sessions for this user
    for (const [hash, sess] of refreshSessions.entries()) {
      if (String(sess.userId) === String(req.user.id)) refreshSessions.delete(hash);
    }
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

// In-memory hashed one-time tokens for email verification, password reset & OAuth CSRF state
const resetTokens = new Map();       // sha256(token) -> { userId, email, expiresAt }
const verifyTokens = new Map();      // sha256(token) -> { userId, email, expiresAt }
const oauthStates = new Map();       // state -> { provider, expiresAt }

const RESET_TTL_MS = 30 * 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

function pruneTokenMap(map) {
  const now = Date.now();
  for (const [k, v] of map.entries()) {
    if (v.expiresAt <= now) map.delete(k);
  }
}

router.post('/auth/request-verification', protect, async (req, res) => {
  pruneTokenMap(verifyTokens);
  const raw = crypto.randomBytes(32).toString('hex');
  verifyTokens.set(hashToken(raw), {
    userId: String(req.user.id),
    email: req.user.email,
    expiresAt: Date.now() + VERIFY_TTL_MS,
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
  pruneTokenMap(verifyTokens);
  const hash = hashToken(req.params.token);
  const entry = verifyTokens.get(hash);
  if (!entry || entry.expiresAt <= Date.now()) {
    verifyTokens.delete(hash);
    return res.status(400).json({ message: 'Verification token is invalid or expired' });
  }
  verifyTokens.delete(hash);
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
  // Always return generic success message to prevent account enumeration
  const genericMsg = 'If an account matches that email, password reset instructions have been prepared.';
  const rawEmail = req.body?.email;
  if (typeof rawEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail.trim())) {
    return res.status(400).json({ message: 'Valid email is required' });
  }
  const cleanEmail = rawEmail.trim().toLowerCase();
  pruneTokenMap(resetTokens);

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
    resetTokens.set(hashToken(raw), {
      userId: String(foundUser._id),
      email: cleanEmail,
      expiresAt: Date.now() + RESET_TTL_MS,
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
  res.json({
    message: genericMsg,
    emailConfigured: delivery.configured,
    ...(devToken ? { devToken } : {}),
  });
});

router.post('/auth/reset-password', async (req, res) => {
  const { token, newPassword } = req.body || {};
  if (typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({ message: 'Reset token is required' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || !/(?=.*[a-zA-Z])(?=.*[0-9])/.test(newPassword)) {
    return res.status(400).json({ message: 'New password must be at least 8 characters with letters and numbers' });
  }
  pruneTokenMap(resetTokens);
  const hash = hashToken(token.trim());
  const entry = resetTokens.get(hash);
  if (!entry || entry.expiresAt <= Date.now()) {
    resetTokens.delete(hash);
    return res.status(400).json({ message: 'Reset token is invalid or expired' });
  }
  resetTokens.delete(hash);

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

  // Revoke all refresh sessions for this user after password reset
  for (const [k, sess] of refreshSessions.entries()) {
    if (String(sess.userId) === entry.userId) refreshSessions.delete(k);
  }
  res.json({ message: 'Password reset successfully. Please log in with your new password.' });
});

router.get('/auth/providers', (req, res) => {
  res.json({
    email: getEmailConfigStatus(),
    oauth: getOAuthProviderStatus(),
  });
});

router.get('/auth/oauth/:provider', (req, res) => {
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
  pruneTokenMap(oauthStates);
  const state = crypto.randomBytes(24).toString('hex');
  oauthStates.set(state, { provider, expiresAt: Date.now() + OAUTH_STATE_TTL_MS });
  const redirectUri = encodeURIComponent(
    `${process.env.BACKEND_URL || 'http://localhost:5000'}/auth/oauth/${provider}/callback`
  );
  const authUrl =
    provider === 'google'
      ? `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(process.env.GOOGLE_CLIENT_ID)}&redirect_uri=${redirectUri}&response_type=code&scope=openid%20email%20profile&state=${state}`
      : `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(process.env.GITHUB_CLIENT_ID)}&redirect_uri=${redirectUri}&scope=read:user%20user:email&state=${state}`;
  res.json({ provider, configured: true, state, authUrl });
});

router.get('/auth/oauth/:provider/callback', (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  const { state } = req.query || {};
  pruneTokenMap(oauthStates);
  if (!state || !oauthStates.has(String(state)) || oauthStates.get(String(state)).provider !== provider) {
    return res.status(400).json({ message: 'Invalid or expired OAuth state parameter.' });
  }
  oauthStates.delete(String(state));
  return res.status(501).json({
    message: 'OAuth token exchange requires live provider credentials and callback verification.',
  });
});

// ── Active Session Management, Logout All, Export & Account Deletion ─────────
router.get('/auth/sessions', protect, async (req, res) => {
  pruneExpiredAuthState();
  const uid = String(req.user.id);
  const active = [];
  if (isDBConnected()) {
    const rows = await RefreshSession.find({
      userId: uid,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).sort({ lastUsedAt: -1 }).lean();
    for (const s of rows) {
      active.push({
        sessionId: String(s._id),
        userAgent: s.userAgent || 'Unknown device',
        lastUsedAt: s.lastUsedAt,
        expiresAt: s.expiresAt,
      });
    }
  } else {
    for (const s of refreshSessions.values()) {
      if (String(s.userId) === uid && !s.revokedAt && s.expiresAt > Date.now()) {
        active.push({
          sessionId: s.sessionId,
          userAgent: s.userAgent || 'Unknown device',
          lastUsedAt: new Date(s.lastUsedAt || Date.now()).toISOString(),
          expiresAt: new Date(s.expiresAt).toISOString(),
        });
      }
    }
  }
  res.json({ sessions: active });
});

router.delete('/auth/sessions/:sessionId', protect, async (req, res) => {
  const uid = String(req.user.id);
  const sid = String(req.params.sessionId);
  let revoked = false;
  if (isDBConnected()) {
    const r = await RefreshSession.findOneAndUpdate(
      { _id: sid, userId: uid },
      { $set: { revokedAt: new Date() } }
    );
    revoked = Boolean(r);
  } else {
    for (const [h, s] of refreshSessions.entries()) {
      if (String(s.userId) === uid && String(s.sessionId) === sid) {
        refreshSessions.delete(h);
        revoked = true;
      }
    }
  }
  if (!revoked) return res.status(404).json({ message: 'Session not found' });
  await logAuthAudit(req, 'session_revoked', { userId: uid, email: req.user.email, success: true });
  res.json({ revoked: true });
});

router.post('/auth/logout-all', protect, async (req, res) => {
  const uid = String(req.user.id);
  let count = 0;
  for (const [h, s] of refreshSessions.entries()) {
    if (String(s.userId) === uid) {
      refreshSessions.delete(h);
      count++;
    }
  }
  if (isDBConnected()) {
    const upd = await RefreshSession.updateMany(
      { userId: uid, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    count = Math.max(count, upd.modifiedCount || 0);
  }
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
        RefreshSession.deleteMany({ userId: uid }),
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
      for (const key of ['mistakeRecords', 'revisionItems', 'applications', 'interviewSessions', 'assessmentAttempts', 'roadmapProgress', 'notebooks', 'notifications']) {
        if (Array.isArray(store[key])) store[key] = store[key].filter((x) => String(x.userId) !== uid);
      }
      saveFallbackStore();
    }
    for (const [h, s] of refreshSessions.entries()) {
      if (String(s.userId) === uid) refreshSessions.delete(h);
    }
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
