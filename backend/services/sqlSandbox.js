/**
 * Isolated SQL execution sandbox using Node 24's built-in `node:sqlite` inside
 * a disposable `worker_threads` worker with strict read-only guardrails:
 * - In-memory disposable database ONLY (never touches MongoDB or filesystem)
 * - Blocks write/DDL/ATTACH/PRAGMA/LOAD_EXTENSION statements
 * - Single SELECT / WITH read-only query enforcement
 * - Query length limit (5000 chars), result row cap (200 rows)
 * - Hard timeout termination via worker.terminate() (1500ms)
 */
const { Worker } = require('node:worker_threads');

const MAX_SQL_LENGTH = 5000;
const MAX_RESULT_ROWS = 200;
const SQL_TIMEOUT_MS = 1500;

const FORBIDDEN_SQL_REGEX = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|TRUNCATE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|LOAD_EXTENSION)\b/i;

function validateUserSql(query) {
  if (typeof query !== 'string' || !query.trim()) {
    return 'SQL query cannot be empty.';
  }
  if (query.length > MAX_SQL_LENGTH) {
    return `SQL query too large (max ${MAX_SQL_LENGTH} characters).`;
  }
  // Strip single-line and block comments before safety checks
  const stripped = query
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .trim();
  if (!stripped) return 'SQL query cannot be empty.';
  // Disallow multiple statements (ignore optional trailing semicolon)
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
  const rows = stmt.all();
  const truncated = rows.length > workerData.maxRows;
  const limitedRows = truncated ? rows.slice(0, workerData.maxRows) : rows;
  const columns = limitedRows.length > 0 ? Object.keys(limitedRows[0]) : [];
  db.close();
  parentPort.postMessage({ ok: true, columns, rows: limitedRows, truncated, rowCount: rows.length });
} catch (err) {
  parentPort.postMessage({ ok: false, error: err && err.message ? err.message : 'SQL execution error' });
}
`;

function executeSqlInSandbox(setupSql, query, timeoutMs = SQL_TIMEOUT_MS) {
  const validationError = validateUserSql(query);
  if (validationError) {
    return Promise.resolve({ ok: false, error: validationError, blocked: true });
  }

  return new Promise((resolve) => {
    const worker = new Worker(WORKER_CODE, {
      eval: true,
      workerData: {
        setupSql: String(setupSql || ''),
        query: query.trim().replace(/;\s*$/, ''),
        maxRows: MAX_RESULT_ROWS,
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
  SQL_TIMEOUT_MS,
  validateUserSql,
  executeSqlInSandbox,
  compareSqlResults,
};
