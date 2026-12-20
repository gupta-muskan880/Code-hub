/**
 * Isolated SQL execution sandbox using Node's built-in `node:sqlite` inside
 * a disposable `worker_threads` worker with strict read-only guardrails:
 * - In-memory disposable database ONLY (never touches MongoDB or filesystem)
 * - Blocks write/DDL/ATTACH/PRAGMA/LOAD_EXTENSION statements
 * - Single SELECT / WITH read-only query enforcement
 * - Uses streaming cursor (`stmt.iterate()`) so unlimited result sets are NEVER loaded into RAM
 * - Hard caps: query length (5000 chars), result rows (200), result bytes (128 KB), concurrency (4)
 * - Hard timeout termination via worker.terminate() (1500ms)
 */
const { Worker } = require('node:worker_threads');

const MAX_SQL_LENGTH = 5000;
const MAX_RESULT_ROWS = 200;
const MAX_RESULT_BYTES = 131072; // 128 KB
const MAX_CONCURRENT_WORKERS = 4;
const SQL_TIMEOUT_MS = 1500;

let activeWorkers = 0;

const FORBIDDEN_SQL_REGEX = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|TRUNCATE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|LOAD_EXTENSION)\b/i;

function validateUserSql(query) {
  if (typeof query !== 'string' || !query.trim()) {
    return 'SQL query cannot be empty.';
  }
  if (query.length > MAX_SQL_LENGTH) {
    return `SQL query too large (max ${MAX_SQL_LENGTH} characters).`;
  }
  const stripped = query
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .trim();
  if (!stripped) return 'SQL query cannot be empty.';
  const withoutTrailing = stripped.replace(/;\s*$/, '');
  if (withoutTrailing.includes(';')) {
    return 'Only a single read-only SQL statement is allowed.';
  }
  if (!/^(SELECT|WITH)\b/i.test(withoutTrailing)) {
    return 'Only read-only SELECT or WITH queries are permitted in the SQL sandbox.';
  }
  if (FORBIDDEN_SQL_REGEX.test(withoutTrailing)) {
    return 'Query contains forbidden write or administrative SQL keywords.';
  }
  return null;
}

const WORKER_CODE = `
const { parentPort, workerData } = require('node:worker_threads');
try {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(':memory:');
  db.exec(workerData.setupSql);
  const stmt = db.prepare(workerData.query);
  const limitedRows = [];
  let truncated = false;
  let byteSize = 0;
  let rowCount = 0;
  // Stream row-by-row and break early at row OR byte cap (never loads unlimited result sets)
  for (const row of stmt.iterate()) {
    rowCount++;
    if (limitedRows.length >= workerData.maxRows) {
      truncated = true;
      break;
    }
    const serialized = JSON.stringify(row);
    const rowBytes = Buffer.byteLength(serialized, 'utf8');
    if (byteSize + rowBytes > workerData.maxBytes) {
      truncated = true;
      break;
    }
    byteSize += rowBytes;
    limitedRows.push(row);
  }
  const columns = limitedRows.length > 0 ? Object.keys(limitedRows[0]) : [];
  db.close();
  parentPort.postMessage({ ok: true, columns, rows: limitedRows, truncated, rowCount, byteSize });
} catch (err) {
  parentPort.postMessage({ ok: false, error: err && err.message ? err.message : 'SQL execution error' });
}
`;

function executeSqlInSandbox(setupSql, query, timeoutMs = SQL_TIMEOUT_MS) {
  const validationError = validateUserSql(query);
  if (validationError) {
    return Promise.resolve({ ok: false, error: validationError, blocked: true });
  }
  if (activeWorkers >= MAX_CONCURRENT_WORKERS) {
    return Promise.resolve({
      ok: false,
      error: 'SQL sandbox is temporarily busy. Please retry in a moment.',
      busy: true,
    });
  }

  activeWorkers += 1;
  return new Promise((resolve) => {
    const worker = new Worker(WORKER_CODE, {
      eval: true,
      workerData: {
        setupSql: String(setupSql || ''),
        query: query.trim().replace(/;\s*$/, ''),
        maxRows: MAX_RESULT_ROWS,
        maxBytes: MAX_RESULT_BYTES,
      },
      resourceLimits: {
        maxOldGenerationSizeMb: 64,
        maxYoungGenerationSizeMb: 16,
      },
    });

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      activeWorkers = Math.max(0, activeWorkers - 1);
      clearTimeout(timer);
      worker.terminate().catch(() => {});
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({ ok: false, error: `SQL execution timed out (${timeoutMs}ms limit).`, timedOut: true });
    }, timeoutMs);

    worker.once('message', (msg) => finish(msg));
    worker.once('error', (err) => finish({ ok: false, error: err.message || 'SQL worker error' }));
    worker.once('exit', (code) => {
      if (!settled && code !== 0) {
        finish({ ok: false, error: `SQL worker exited unexpectedly (code ${code}).` });
      }
    });
  });
}

function normalizeRows(rows, orderSensitive = false) {
  const canon = (rows || []).map((row) => {
    const vals = Object.values(row).map((v) => {
      if (v === null || v === undefined) return null;
      if (typeof v === 'number') return Number(v.toFixed(6));
      return String(v);
    });
    return JSON.stringify(vals);
  });
  return orderSensitive ? canon : canon.sort();
}

function compareSqlResults(actualRows, expectedRows, orderSensitive = false) {
  const a = normalizeRows(actualRows, orderSensitive);
  const e = normalizeRows(expectedRows, orderSensitive);
  if (a.length !== e.length) return false;
  return a.every((v, i) => v === e[i]);
}

module.exports = {
  MAX_SQL_LENGTH,
  MAX_RESULT_ROWS,
  MAX_RESULT_BYTES,
  MAX_CONCURRENT_WORKERS,
  SQL_TIMEOUT_MS,
  validateUserSql,
  executeSqlInSandbox,
  compareSqlResults,
};
