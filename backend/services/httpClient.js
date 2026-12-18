/**
 * Shared outbound HTTP client for external providers.
 * - AbortController timeouts (default 8s)
 * - Single retry on network errors / 5xx
 * - Response size cap (1 MB) and JSON-only parsing
 * - Deterministic error objects for provider isolation
 */

const MAX_RESPONSE_BYTES = 1024 * 1024;

class ProviderHttpError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ProviderHttpError';
    this.status = status;
  }
}

async function fetchText(url, { timeoutMs = 8000, headers = {} } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', ...headers },
      redirect: 'error', // providers are fixed https hosts; no redirect chains
    });
    if (!res.ok) throw new ProviderHttpError(`HTTP ${res.status} from provider`, res.status);
    const text = await res.text();
    if (text.length > MAX_RESPONSE_BYTES) {
      throw new ProviderHttpError('Provider response exceeds size limit', 413);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, opts = {}) {
  const attempts = opts.retries ?? 1;
  let lastErr;
  for (let i = 0; i <= attempts; i++) {
    try {
      const text = await fetchText(url, opts);
      try {
        return JSON.parse(text);
      } catch {
        throw new ProviderHttpError('Provider returned malformed JSON', 502);
      }
    } catch (err) {
      lastErr = err;
      // Retry only transient classes (abort/network/5xx), not 4xx answers.
      const status = err.status;
      const transient = !status || status >= 500;
      if (i === attempts || !transient) break;
    }
  }
  throw lastErr;
}

module.exports = { fetchJson, ProviderHttpError };
