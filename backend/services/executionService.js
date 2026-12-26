const {
  LANGUAGE_REGISTRY,
  normalizeLanguage,
  getLanguageConfig,
} = require('../utils/languages');
const { VERDICTS, UNAVAILABLE_METRIC } = require('../utils/judging');
const { defaultQueue } = require('./submissionQueue');

const PISTON_URL = process.env.PISTON_URL || 'https://emkc.org';

const BLOCKED_METADATA_HOSTS = new Set([
  '169.254.169.254',
  'metadata.google.internal',
  'metadata.goog',
  '100.100.100.200',
]);
const ALLOWED_LOCAL_HTTP_HOSTS = new Set(['localhost', '127.0.0.1', '::1', 'piston', 'judge0']);

/**
 * Validates configured execution provider URLs to guard against SSRF and
 * unintended cleartext transport to arbitrary external hosts.
 */
function validateProviderUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || ''));
  } catch {
    const err = new Error('Invalid execution provider URL configuration');
    err.isInfrastructure = true;
    throw err;
  }
  const hostname = parsed.hostname.toLowerCase();
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    const err = new Error('Execution provider URL must use https:// or http://');
    err.isInfrastructure = true;
    throw err;
  }
  if (BLOCKED_METADATA_HOSTS.has(hostname) || hostname.endsWith('.internal')) {
    const err = new Error('Blocked execution provider host');
    err.isInfrastructure = true;
    throw err;
  }
  const extraAllowed = new Set(
    (process.env.ALLOWED_EXEC_HOSTS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  if (parsed.protocol === 'http:' && !ALLOWED_LOCAL_HTTP_HOSTS.has(hostname) && !extraAllowed.has(hostname)) {
    const err = new Error('Cleartext http:// execution provider host is not allowlisted');
    err.isInfrastructure = true;
    throw err;
  }
  if (extraAllowed.size > 0 && !extraAllowed.has(hostname) && !ALLOWED_LOCAL_HTTP_HOSTS.has(hostname) && hostname !== 'emkc.org' && !hostname.endsWith('rapidapi.com')) {
    const err = new Error('Execution provider host is not in ALLOWED_EXEC_HOSTS');
    err.isInfrastructure = true;
    throw err;
  }
  return parsed.origin + parsed.pathname.replace(/\/+$/, '');
}

const MAX_CODE_BYTES = 50000;
const MAX_STDIN_BYTES = 32768;
const MAX_OUTPUT_BYTES = 65536; // 64 KB stdout/stderr cap
const PISTON_RUN_TIMEOUT_MS = 5000;
const PISTON_COMPILE_TIMEOUT_MS = 10000;
const PISTON_MEMORY_LIMIT_BYTES = 128000000; // 128 MB
const PISTON_HTTP_TIMEOUT_MS = 12000;
const JUDGE0_CPU_TIME_LIMIT_S = 5;
const JUDGE0_WALL_TIME_LIMIT_S = 10;
const JUDGE0_MEMORY_LIMIT_KB = 128000; // 128 MB
const JUDGE0_HTTP_TIMEOUT_MS = 15000;

function capOutput(text, maxBytes = MAX_OUTPUT_BYTES) {
  if (typeof text !== 'string') return '';
  if (Buffer.byteLength(text, 'utf8') <= maxBytes) return text;
  const buf = Buffer.from(text, 'utf8').subarray(0, maxBytes);
  return `${buf.toString('utf8')}\n...[output truncated at ${Math.round(maxBytes / 1024)}KB]`;
}

function isConfiguredJudge0Key(key) {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (!trimmed) return false;
  if (/^your_rapidapi_key/i.test(trimmed)) return false;
  return true;
}

function getPistonLanguageMap() {
  const map = {};
  for (const [id, entry] of Object.entries(LANGUAGE_REGISTRY)) {
    map[id] = entry;
    map[entry.label] = entry;
  }
  return map;
}

const LANGUAGE_MAP = getPistonLanguageMap();

function detectMemoryLimitError(stderr = '', signal = '') {
  const lower = String(stderr || '').toLowerCase();
  if (
    lower.includes('out of memory') ||
    lower.includes('memoryerror') ||
    lower.includes('java.lang.outofmemoryerror') ||
    lower.includes('std::bad_alloc') ||
    lower.includes('cannot allocate memory') ||
    lower.includes('heap out of memory') ||
    lower.includes('memory limit exceeded') ||
    (signal === 'SIGABRT' && lower.includes('alloc'))
  ) {
    return true;
  }
  return false;
}

function sanitizeProviderError(message, fallback = 'Execution provider error') {
  if (!message || typeof message !== 'string') return fallback;
  let safe = message;
  for (const secret of [process.env.JUDGE0_API_KEY, process.env.PISTON_API_KEY]) {
    if (secret && secret.trim().length >= 4) {
      safe = safe.split(secret.trim()).join('[REDACTED]');
    }
  }
  return safe.slice(0, 500);
}

function formatMeasuredTime(rawTime) {
  if (rawTime === null || rawTime === undefined || rawTime === '') return UNAVAILABLE_METRIC;
  const num = Number(rawTime);
  if (!Number.isFinite(num) || num < 0) return UNAVAILABLE_METRIC;
  return num < 1 ? `${Math.round(num * 1000)}ms` : `${num.toFixed(3)}s`;
}

function formatMeasuredMemory(rawMemoryKB) {
  if (rawMemoryKB === null || rawMemoryKB === undefined || rawMemoryKB === '') return UNAVAILABLE_METRIC;
  const num = Number(rawMemoryKB);
  if (!Number.isFinite(num) || num < 0) return UNAVAILABLE_METRIC;
  return `${Math.round(num)} KB`;
}

async function executeViaPiston(code, language, stdin = '', timeoutMs = PISTON_HTTP_TIMEOUT_MS) {
  const langConfig = getLanguageConfig(language);
  if (!langConfig) {
    const err = new Error(`Unsupported language: ${language}`);
    err.statusCode = 400;
    throw err;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.PISTON_API_KEY && process.env.PISTON_API_KEY.trim()) {
    headers['Authorization'] = process.env.PISTON_API_KEY.trim();
  }
  try {
    const baseUrl = validateProviderUrl(process.env.PISTON_URL || PISTON_URL);
    const response = await fetch(`${baseUrl}/api/v2/piston/execute`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        language: langConfig.pistonLang,
        version: langConfig.pistonVersion,
        files: [{ name: langConfig.fileName, content: code }],
        stdin,
        run_timeout: PISTON_RUN_TIMEOUT_MS,
        compile_timeout: PISTON_COMPILE_TIMEOUT_MS,
        run_memory_limit: PISTON_MEMORY_LIMIT_BYTES,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) {
      const err = new Error(`Piston API error: ${response.status}`);
      err.isInfrastructure = true;
      throw err;
    }
    const data = await response.json();
    return normalizePistonResult(data);
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      return {
        status: VERDICTS.TIME_LIMIT_EXCEEDED,
        statusId: 5,
        stdout: '',
        stderr: `Execution timed out (${Math.round(timeoutMs / 1000)}s limit)`,
        time: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
      };
    }
    err.isInfrastructure = true;
    throw err;
  }
}

function normalizePistonResult(data) {
  // Fail closed on empty, malformed, or incomplete provider responses
  if (!data || typeof data !== 'object') {
    return {
      status: VERDICTS.INTERNAL_JUDGE_ERROR,
      statusId: 13,
      stdout: '',
      stderr: 'Incomplete response from execution provider.',
      time: UNAVAILABLE_METRIC,
      memory: UNAVAILABLE_METRIC,
    };
  }

  const compile = data.compile && typeof data.compile === 'object' ? data.compile : null;
  const run = data.run && typeof data.run === 'object' ? data.run : null;

  if (compile) {
    if (compile.status === 'XX') {
      return {
        status: VERDICTS.INTERNAL_JUDGE_ERROR,
        statusId: 13,
        stdout: '',
        stderr: sanitizeProviderError(compile.stderr || compile.output, 'Internal compiler error'),
        time: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
      };
    }
    if (compile.status === 'TO') {
      return {
        status: VERDICTS.TIME_LIMIT_EXCEEDED,
        statusId: 5,
        stdout: '',
        stderr: 'Compilation timed out.',
        time: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
      };
    }
    if (compile.code !== undefined && compile.code !== 0) {
      return {
        status: VERDICTS.COMPILATION_ERROR,
        statusId: 6,
        stdout: '',
        stderr: compile.stderr || compile.output || 'Compilation failed',
        time: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
      };
    }
  }

  if (!run) {
    return {
      status: VERDICTS.INTERNAL_JUDGE_ERROR,
      statusId: 13,
      stdout: '',
      stderr: 'Execution provider returned no run result.',
      time: UNAVAILABLE_METRIC,
      memory: UNAVAILABLE_METRIC,
    };
  }

  if (run.status === 'XX') {
    return {
      status: VERDICTS.INTERNAL_JUDGE_ERROR,
      statusId: 13,
      stdout: '',
      stderr: sanitizeProviderError(run.stderr || run.message, 'Execution provider internal error'),
      time: UNAVAILABLE_METRIC,
      memory: UNAVAILABLE_METRIC,
    };
  }

  if (detectMemoryLimitError(run.stderr || run.output || '', run.signal || '')) {
    return {
      status: VERDICTS.MEMORY_LIMIT_EXCEEDED,
      statusId: 15,
      stdout: '',
      stderr: run.stderr || 'Memory limit exceeded (128 MB limit)',
      time: UNAVAILABLE_METRIC,
      memory: UNAVAILABLE_METRIC,
    };
  }

  if (run.status === 'TO' || (run.code === null && run.signal === 'SIGKILL')) {
    return {
      status: VERDICTS.TIME_LIMIT_EXCEEDED,
      statusId: 5,
      stdout: '',
      stderr: 'Time limit exceeded (5s limit)',
      time: UNAVAILABLE_METRIC,
      memory: UNAVAILABLE_METRIC,
    };
  }

  // Fail closed when neither numeric exit code nor recognized signal is returned
  if (typeof run.code !== 'number') {
    return {
      status: VERDICTS.INTERNAL_JUDGE_ERROR,
      statusId: 13,
      stdout: '',
      stderr: 'Execution provider returned an incomplete exit status.',
      time: UNAVAILABLE_METRIC,
      memory: UNAVAILABLE_METRIC,
    };
  }

  const succeeded = run.code === 0;
  // Piston public tier does not report measured runtime/memory; never fabricate them.
  const measuredTime =
    run.cpu_time !== undefined
      ? formatMeasuredTime(run.cpu_time / 1000)
      : UNAVAILABLE_METRIC;
  const measuredMemory =
    run.memory !== undefined
      ? formatMeasuredMemory(run.memory / 1024)
      : UNAVAILABLE_METRIC;

  return {
    status: succeeded ? 'Executed' : VERDICTS.RUNTIME_ERROR,
    statusId: succeeded ? 3 : 11,
    stdout: capOutput(typeof run.stdout === 'string' ? run.stdout : ''),
    stderr: capOutput(typeof run.stderr === 'string' ? run.stderr : ''),
    time: measuredTime,
    memory: measuredMemory,
  };
}

async function executeViaJudge0(code, languageId, stdin = '', timeoutMs = JUDGE0_HTTP_TIMEOUT_MS) {
  const JUDGE0_KEY = process.env.JUDGE0_API_KEY;
  const JUDGE0_URL = (process.env.JUDGE0_URL || 'https://judge0-ce.p.rapidapi.com').replace(/\/+$/, '');
  if (!isConfiguredJudge0Key(JUDGE0_KEY)) {
    const err = new Error('Judge0 not configured');
    err.isInfrastructure = true;
    throw err;
  }

  const headers = { 'Content-Type': 'application/json' };
  let parsedHost = '';
  try {
    parsedHost = new URL(JUDGE0_URL).host;
  } catch (_) {}

  if (parsedHost.endsWith('rapidapi.com')) {
    headers['X-RapidAPI-Key'] = JUDGE0_KEY;
    headers['X-RapidAPI-Host'] = parsedHost;
  } else {
    headers['X-Auth-Token'] = JUDGE0_KEY;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const baseUrl = validateProviderUrl(JUDGE0_URL);
    const response = await fetch(`${baseUrl}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        source_code: code,
        language_id: languageId,
        stdin,
        cpu_time_limit: JUDGE0_CPU_TIME_LIMIT_S,
        wall_time_limit: JUDGE0_WALL_TIME_LIMIT_S,
        memory_limit: JUDGE0_MEMORY_LIMIT_KB,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) {
      const err = new Error(`Judge0 error: ${response.status}`);
      err.isInfrastructure = true;
      throw err;
    }
    const result = await response.json();
    return normalizeJudge0Result(result);
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      return {
        status: VERDICTS.TIME_LIMIT_EXCEEDED,
        statusId: 5,
        stdout: '',
        stderr: `Execution timed out (${Math.round(timeoutMs / 1000)}s limit)`,
        time: UNAVAILABLE_METRIC,
        memory: UNAVAILABLE_METRIC,
      };
    }
    const wrapped = new Error(sanitizeProviderError(err.message, 'Judge0 execution error'));
    wrapped.isInfrastructure = true;
    throw wrapped;
  }
}

function normalizeJudge0Result(result) {
  if (!result || typeof result !== 'object') {
    return {
      status: VERDICTS.INTERNAL_JUDGE_ERROR,
      statusId: 13,
      stdout: '',
      stderr: 'Incomplete response from Judge0.',
      time: UNAVAILABLE_METRIC,
      memory: UNAVAILABLE_METRIC,
    };
  }

  const statusId = result?.status?.id;
  const statusMap = {
    // 1 (In Queue) and 2 (Processing) on wait=true represent incomplete responses -> fail closed
    1: VERDICTS.INTERNAL_JUDGE_ERROR,
    2: VERDICTS.INTERNAL_JUDGE_ERROR,
    3: 'Executed',
    4: VERDICTS.WRONG_ANSWER,
    5: VERDICTS.TIME_LIMIT_EXCEEDED,
    6: VERDICTS.COMPILATION_ERROR,
    7: VERDICTS.RUNTIME_ERROR,
    8: VERDICTS.RUNTIME_ERROR,
    9: VERDICTS.RUNTIME_ERROR,
    10: VERDICTS.RUNTIME_ERROR,
    11: VERDICTS.RUNTIME_ERROR,
    12: VERDICTS.RUNTIME_ERROR,
    13: VERDICTS.INTERNAL_JUDGE_ERROR,
    14: VERDICTS.COMPILATION_ERROR,
  };

  // Fail closed: unknown or missing status IDs must NEVER default to Accepted.
  let mappedStatus = statusMap[statusId] || VERDICTS.INTERNAL_JUDGE_ERROR;
  let mappedId = typeof statusId === 'number' && statusMap[statusId] ? statusId : 13;

  if (mappedStatus === VERDICTS.INTERNAL_JUDGE_ERROR && (statusId === 1 || statusId === 2)) {
    mappedId = 13;
  }

  if (detectMemoryLimitError(result?.stderr || result?.message || '')) {
    mappedStatus = VERDICTS.MEMORY_LIMIT_EXCEEDED;
    mappedId = 15;
  }

  return {
    status: mappedStatus,
    statusId: mappedId,
    stdout: capOutput(typeof result.stdout === 'string' ? result.stdout : ''),
    stderr: capOutput(result.stderr || result.compile_output || result.message || ''),
    time: formatMeasuredTime(result.time),
    memory: formatMeasuredMemory(result.memory),
  };
}

/**
 * Output comparison supporting exact, whitespace-tokenized, numeric float tolerance,
 * and unordered line comparison.
 */
function compareOutputs(actualRaw, expectedRaw, mode = 'exact') {
  const actual = String(actualRaw ?? '').replace(/\r\n/g, '\n').trim();
  const expected = String(expectedRaw ?? '').replace(/\r\n/g, '\n').trim();

  if (mode === 'tokens') {
    const a = actual ? actual.split(/\s+/) : [];
    const e = expected ? expected.split(/\s+/) : [];
    if (a.length !== e.length) return false;
    return a.every((tok, idx) => tok === e[idx]);
  }

  if (mode === 'float') {
    const a = actual ? actual.split(/\s+/).map(Number) : [];
    const e = expected ? expected.split(/\s+/).map(Number) : [];
    if (a.length !== e.length) return false;
    return a.every(
      (num, idx) => Number.isFinite(num) && Number.isFinite(e[idx]) && Math.abs(num - e[idx]) <= 1e-6
    );
  }

  if (mode === 'unordered_lines') {
    const a = actual ? actual.split('\n').map((l) => l.trim()).sort() : [];
    const e = expected ? expected.split('\n').map((l) => l.trim()).sort() : [];
    if (a.length !== e.length) return false;
    return a.every((line, idx) => line === e[idx]);
  }

  return actual === expected;
}

async function runCode(code, language, stdin = '') {
  if (typeof language !== 'string' || !language.trim()) {
    const err = new Error('Programming language is required');
    err.statusCode = 400;
    throw err;
  }
  const langConfig = getLanguageConfig(language);
  if (!langConfig) {
    const err = new Error(`Unsupported language: ${language}`);
    err.statusCode = 400;
    throw err;
  }
  if (typeof code !== 'string' || !code.trim()) {
    const err = new Error('Code cannot be empty');
    err.statusCode = 400;
    throw err;
  }
  if (Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) {
    const err = new Error(`Code too large (max ${MAX_CODE_BYTES / 1000}KB)`);
    err.statusCode = 413;
    throw err;
  }
  if (typeof stdin !== 'string') {
    const err = new Error('Input (stdin) must be a string');
    err.statusCode = 400;
    throw err;
  }
  if (Buffer.byteLength(stdin, 'utf8') > MAX_STDIN_BYTES) {
    const err = new Error(`Input too large (max ${Math.round(MAX_STDIN_BYTES / 1024)}KB)`);
    err.statusCode = 413;
    throw err;
  }

  // Route execution through the bounded submission queue (concurrency cap + retry)
  return defaultQueue.enqueue(async () => {
    // Try Piston first (primary sandbox), then Judge0 if configured.
    let primaryError = null;
    try {
      return await executeViaPiston(code, langConfig.id, stdin);
    } catch (err) {
      primaryError = err;
      console.warn('Piston failed:', sanitizeProviderError(err.message));
    }

    if (isConfiguredJudge0Key(process.env.JUDGE0_API_KEY)) {
      try {
        return await executeViaJudge0(code, langConfig.judge0Id, stdin);
      } catch (err) {
        console.warn('Judge0 fallback also failed:', sanitizeProviderError(err.message));
      }
    }

    const infraErr = new Error(
      `Execution service temporarily unavailable${primaryError ? `: ${sanitizeProviderError(primaryError.message)}` : ''}`
    );
    infraErr.statusCode = 503;
    infraErr.isInfrastructure = true;
    throw infraErr;
  }, { label: `exec:${langConfig.id}` });
}

function getProviderStatus() {
  const pistonUrl = process.env.PISTON_URL || 'https://emkc.org';
  const judge0Url = (process.env.JUDGE0_URL || 'https://judge0-ce.p.rapidapi.com').replace(/\/+$/, '');
  const judge0Configured = isConfiguredJudge0Key(process.env.JUDGE0_API_KEY);
  return {
    piston: {
      configured: Boolean(pistonUrl),
      urlHost: (() => { try { return new URL(pistonUrl).host; } catch { return 'invalid'; } })(),
      isCustomInstance: Boolean(process.env.PISTON_URL && !process.env.PISTON_URL.includes('emkc.org')),
      hasAuthToken: Boolean(process.env.PISTON_API_KEY && process.env.PISTON_API_KEY.trim()),
      note: 'Public emkc.org Piston became whitelist-only on Feb 15, 2026; self-host via Docker or configure a provider auth token.',
    },
    judge0: {
      configured: judge0Configured,
      urlHost: (() => { try { return new URL(judge0Url).host; } catch { return 'invalid'; } })(),
    },
    queue: defaultQueue.getStatus(),
    limits: {
      maxCodeBytes: MAX_CODE_BYTES,
      maxStdinBytes: MAX_STDIN_BYTES,
      maxOutputBytes: MAX_OUTPUT_BYTES,
      runTimeoutMs: PISTON_RUN_TIMEOUT_MS,
      compileTimeoutMs: PISTON_COMPILE_TIMEOUT_MS,
      memoryLimitBytes: PISTON_MEMORY_LIMIT_BYTES,
    },
    isolationMode: 'external_sandbox_only',
  };
}

async function checkProviderHealth(timeoutMs = 4000) {
  const status = getProviderStatus();
  const pistonUrl = process.env.PISTON_URL || 'https://emkc.org';
  let pistonReachable = false;
  let pistonHttpStatus = null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const baseUrl = validateProviderUrl(pistonUrl);
    const r = await fetch(`${baseUrl}/api/v2/runtimes`, { signal: controller.signal });
    pistonHttpStatus = r.status;
    pistonReachable = r.ok;
  } catch (_) {
    pistonReachable = false;
  } finally {
    clearTimeout(timer);
  }
  return {
    ...status,
    piston: { ...status.piston, reachable: pistonReachable, httpStatus: pistonHttpStatus },
    judgeAvailable: pistonReachable || status.judge0.configured,
    checkedAt: new Date().toISOString(),
  };
}

module.exports = {
  runCode,
  executeViaPiston,
  executeViaJudge0,
  getProviderStatus,
  checkProviderHealth,
  LANGUAGE_MAP,
  normalizeLanguage,
  normalizePistonResult,
  normalizeJudge0Result,
  compareOutputs,
  capOutput,
  isConfiguredJudge0Key,
  validateProviderUrl,
  getQueueStatus: () => defaultQueue.getStatus(),
  MAX_CODE_BYTES,
  MAX_STDIN_BYTES,
  MAX_OUTPUT_BYTES,
};
