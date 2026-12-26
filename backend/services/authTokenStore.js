/**
 * One-time authentication tokens (password reset, email verification, OAuth CSRF state).
 * Stored in MongoDB when connected (TTL-indexed, atomic findOneAndDelete single-use)
 * and in the dev-only JSON fallback store otherwise so tokens survive restarts and
 * work across multiple instances. Only SHA-256 hashes are ever persisted.
 */
const crypto = require('node:crypto');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { AuthToken } = require('../models/PlatformModels');
const { ensureArray, makeFallbackId } = require('../repositories/store');

const rows = () => ensureArray(getFallbackStore(), 'authTokens');

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function pruneFallback(store) {
  const now = Date.now();
  store.authTokens = ensureArray(store, 'authTokens').filter(
    (t) => new Date(t.expiresAt).getTime() > now
  );
}

/**
 * Persists a hashed one-time token for the specified purpose.
 * For per-user purposes ('reset' / 'verify'), prior active tokens for the same
 * user & purpose are invalidated first so only the newest link works.
 */
async function createToken({ rawToken, purpose, ttlMs, userId = '', email = '', provider = '' }) {
  if (!['reset', 'verify', 'oauth_state'].includes(purpose)) {
    throw new Error(`Invalid auth token purpose: ${purpose}`);
  }
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMs);
  const doc = {
    tokenHash,
    purpose,
    userId: String(userId || ''),
    email: String(email || '').toLowerCase(),
    provider: String(provider || ''),
    expiresAt,
  };

  if (isDBConnected()) {
    if (userId && (purpose === 'reset' || purpose === 'verify')) {
      await AuthToken.deleteMany({ userId: String(userId), purpose });
    }
    await AuthToken.create(doc);
    return { tokenHash, expiresAt };
  }

  const store = getFallbackStore();
  pruneFallback(store);
  if (userId && (purpose === 'reset' || purpose === 'verify')) {
    store.authTokens = store.authTokens.filter(
      (t) => !(t.userId === String(userId) && t.purpose === purpose)
    );
  }
  store.authTokens.push({
    _id: makeFallbackId('tok'),
    ...doc,
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString(),
  });
  saveFallbackStore();
  return { tokenHash, expiresAt };
}

/**
 * Atomically consumes and deletes a live token matching rawToken, purpose, and
 * optional provider. Returns null if missing, expired, wrong purpose, or already used.
 */
async function consumeToken({ rawToken, purpose, provider = '' }) {
  if (typeof rawToken !== 'string' || !rawToken.trim()) return null;
  const tokenHash = hashToken(rawToken.trim());
  const now = new Date();

  if (isDBConnected()) {
    const query = {
      tokenHash,
      purpose,
      expiresAt: { $gt: now },
    };
    if (provider) query.provider = String(provider);
    const consumed = await AuthToken.findOneAndDelete(query).lean();
    return consumed || null;
  }

  const store = getFallbackStore();
  pruneFallback(store);
  const idx = store.authTokens.findIndex(
    (t) =>
      t.tokenHash === tokenHash &&
      t.purpose === purpose &&
      (!provider || t.provider === String(provider)) &&
      new Date(t.expiresAt).getTime() > now.getTime()
  );
  if (idx === -1) {
    saveFallbackStore();
    return null;
  }
  const [consumed] = store.authTokens.splice(idx, 1);
  saveFallbackStore();
  return consumed;
}

module.exports = { hashToken, createToken, consumeToken };
