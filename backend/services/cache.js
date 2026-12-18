/**
 * Minimal in-process TTL cache used to respect upstream provider rate limits.
 * Swap-in point for Redis (deferred by approval) — interface stays get/set/wrap.
 */

const store = new Map();

function get(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

function set(key, value, ttlMs = Number(process.env.PROFILE_CACHE_TTL_MS) || 600000) {
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

async function wrap(key, producer, ttlMs) {
  const hit = get(key);
  if (hit !== null) return hit;
  const value = await producer();
  if (value !== null && value !== undefined) set(key, value, ttlMs);
  return value;
}

function clear() {
  store.clear();
}

module.exports = { get, set, wrap, clear, _store: store };
