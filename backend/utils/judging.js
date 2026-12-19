/**
 * Centralized Judge Verdicts, Test Validation, Metric Aggregation,
 * and Hidden-Test Sanitization Helpers.
 */

const VERDICTS = Object.freeze({
  PENDING: 'Pending',
  RUNNING: 'Running',
  ACCEPTED: 'Accepted',
  WRONG_ANSWER: 'Wrong Answer',
  COMPILATION_ERROR: 'Compilation Error',
  RUNTIME_ERROR: 'Runtime Error',
  TIME_LIMIT_EXCEEDED: 'Time Limit Exceeded',
  MEMORY_LIMIT_EXCEEDED: 'Memory Limit Exceeded',
  INTERNAL_JUDGE_ERROR: 'Internal Judge Error',
  JUDGING_UNAVAILABLE: 'Judging Unavailable',
});

const ALL_SUBMISSION_STATUSES = Object.freeze([
  ...Object.values(VERDICTS),
  // Retained for backward compatibility with legacy persisted records
  'Infrastructure Error',
  'Submission Error',
]);

const JUDGED_STATUSES = Object.freeze([
  VERDICTS.ACCEPTED,
  VERDICTS.WRONG_ANSWER,
  VERDICTS.TIME_LIMIT_EXCEEDED,
  VERDICTS.MEMORY_LIMIT_EXCEEDED,
  VERDICTS.RUNTIME_ERROR,
  VERDICTS.COMPILATION_ERROR,
]);

const UNAVAILABLE_METRIC = 'Unavailable';

/**
 * Determine whether a single test case is usable for automated judging.
 * Requires a non-empty string expectedOutput and string (or omitted) input.
 */
function isValidTestCase(tc) {
  if (!tc || typeof tc !== 'object') return false;
  if (typeof tc.expectedOutput !== 'string' || tc.expectedOutput.trim().length === 0) {
    return false;
  }
  if (tc.input !== undefined && tc.input !== null && typeof tc.input !== 'string') {
    return false;
  }
  return true;
}

/**
 * Return all valid test cases (public and hidden) with NO arbitrary truncation.
 */
function getValidTestCases(testCases) {
  if (!Array.isArray(testCases)) return [];
  return testCases.filter(isValidTestCase);
}

/**
 * Return true iff at least one valid judging test case exists.
 */
function hasValidTestCases(testCases) {
  return getValidTestCases(testCases).length > 0;
}

/**
 * Classify the authoritative final verdict from evaluated case results.
 * Never returns Accepted for empty suites, incomplete runs, or infra failures.
 */
function classifySubmissionVerdict(caseResults, hadInfraFailure = false, expectedTotalTests = null) {
  if (hadInfraFailure) return VERDICTS.INTERNAL_JUDGE_ERROR;
  if (!Array.isArray(caseResults) || caseResults.length === 0) {
    return VERDICTS.INTERNAL_JUDGE_ERROR;
  }

  // Priority order for non-accepted verdicts
  if (
    caseResults.some(
      (r) => r.status === VERDICTS.INTERNAL_JUDGE_ERROR || r.status === 'Infrastructure Error'
    )
  ) {
    return VERDICTS.INTERNAL_JUDGE_ERROR;
  }
  if (caseResults.some((r) => r.status === VERDICTS.COMPILATION_ERROR)) {
    return VERDICTS.COMPILATION_ERROR;
  }
  if (caseResults.some((r) => r.status === VERDICTS.MEMORY_LIMIT_EXCEEDED)) {
    return VERDICTS.MEMORY_LIMIT_EXCEEDED;
  }
  if (caseResults.some((r) => r.status === VERDICTS.TIME_LIMIT_EXCEEDED)) {
    return VERDICTS.TIME_LIMIT_EXCEEDED;
  }
  if (caseResults.some((r) => r.status === VERDICTS.RUNTIME_ERROR)) {
    return VERDICTS.RUNTIME_ERROR;
  }

  // Fail closed if fewer cases were evaluated than required
  if (typeof expectedTotalTests === 'number' && caseResults.length < expectedTotalTests) {
    return VERDICTS.INTERNAL_JUDGE_ERROR;
  }

  if (caseResults.every((r) => r.passed === true)) {
    return VERDICTS.ACCEPTED;
  }
  return VERDICTS.WRONG_ANSWER;
}

function parseSeconds(val) {
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) return val;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(ms|s)?$/i);
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num < 0) return null;
  return (match[2] || 's').toLowerCase() === 'ms' ? num / 1000 : num;
}

function parseMemoryKB(val) {
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) return val;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(kb|mb|b)?$/i);
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num < 0) return null;
  const unit = (match[2] || 'kb').toLowerCase();
  if (unit === 'mb') return num * 1024;
  if (unit === 'b') return num / 1024;
  return num;
}

/**
 * Aggregate runtime and memory honestly from measured per-test values only.
 * Returns 'Unavailable' whenever the execution provider did not report metrics.
 */
function aggregateMetrics(caseResults) {
  if (!Array.isArray(caseResults) || caseResults.length === 0) {
    return { runtime: UNAVAILABLE_METRIC, memory: UNAVAILABLE_METRIC };
  }

  const times = caseResults.map((r) => parseSeconds(r.time)).filter((v) => v !== null);
  const memories = caseResults.map((r) => parseMemoryKB(r.memory)).filter((v) => v !== null);

  let runtime = UNAVAILABLE_METRIC;
  if (times.length === caseResults.length && times.length > 0) {
    const maxSec = Math.max(...times);
    runtime = maxSec < 1 ? `${Math.round(maxSec * 1000)}ms` : `${maxSec.toFixed(3)}s`;
  }

  let memory = UNAVAILABLE_METRIC;
  if (memories.length === caseResults.length && memories.length > 0) {
    const maxKb = Math.max(...memories);
    memory = maxKb >= 1024 ? `${(maxKb / 1024).toFixed(1)} MB` : `${Math.round(maxKb)} KB`;
  }

  return { runtime, memory };
}

/**
 * Sanitize a single test-case result before sending it to the client.
 * Hidden test cases NEVER expose input, expected output, actual stdout, or stderr.
 */
function sanitizeCaseResultForClient(r) {
  const safeTime = r.time || UNAVAILABLE_METRIC;
  const safeMemory = r.memory || UNAVAILABLE_METRIC;
  if (r.isHidden) {
    return {
      isHidden: true,
      passed: Boolean(r.passed),
      status: r.status,
      time: safeTime,
      memory: safeMemory,
    };
  }
  return {
    isHidden: false,
    input: r.input ?? '',
    expected: r.expected ?? '',
    actual: r.actual ?? '',
    stderr: r.stderr ?? '',
    passed: Boolean(r.passed),
    status: r.status,
    time: safeTime,
    memory: safeMemory,
  };
}

/**
 * Pick a safe top-level error message without ever leaking hidden test stderr.
 * Compilation errors and infrastructure errors are test-input independent.
 */
function pickSafeTopLevelError(internalResults, finalStatus) {
  if (!Array.isArray(internalResults)) return '';
  if (finalStatus === VERDICTS.INTERNAL_JUDGE_ERROR) {
    const infraCase = internalResults.find((r) => r.status === VERDICTS.INTERNAL_JUDGE_ERROR);
    return infraCase?.stderr
      ? String(infraCase.stderr).slice(0, 1000)
      : 'Execution provider is temporarily unavailable. Please try again later.';
  }
  if (finalStatus === VERDICTS.COMPILATION_ERROR) {
    const ceCase = internalResults.find((r) => r.status === VERDICTS.COMPILATION_ERROR);
    return ceCase?.stderr ? String(ceCase.stderr).slice(0, 1000) : 'Compilation failed.';
  }
  // For runtime/timeout/memory errors, expose stderr ONLY from public test cases.
  const publicErrCase = internalResults.find(
    (r) => !r.isHidden && !r.passed && r.stderr && String(r.stderr).trim().length > 0
  );
  if (publicErrCase) {
    return String(publicErrCase.stderr).slice(0, 1000);
  }
  return '';
}

module.exports = {
  VERDICTS,
  ALL_SUBMISSION_STATUSES,
  JUDGED_STATUSES,
  UNAVAILABLE_METRIC,
  isValidTestCase,
  getValidTestCases,
  hasValidTestCases,
  classifySubmissionVerdict,
  aggregateMetrics,
  sanitizeCaseResultForClient,
  pickSafeTopLevelError,
};
