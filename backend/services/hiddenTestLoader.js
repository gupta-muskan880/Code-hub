/**
 * Optional restricted hidden test-case loader for public repositories.
 * Production deployments should point HIDDEN_TESTS_PATH to a restricted JSON file
 * outside the public Git repo (or store hidden tests strictly in MongoDB).
 *
 * File format: { "<problemId or canonicalProblemId>": [{ "input": "...", "expectedOutput": "...", "comparisonMode": "exact" }] }
 */
const fs = require('node:fs');
const path = require('node:path');

let cachedPath = null;
let cachedData = null;

function loadExternalHiddenTests(problem) {
  const filePath = process.env.HIDDEN_TESTS_PATH;
  if (!filePath || typeof filePath !== 'string') return [];
  const resolved = path.resolve(filePath);
  if (cachedPath !== resolved) {
    cachedPath = resolved;
    cachedData = null;
    if (fs.existsSync(resolved)) {
      try {
        cachedData = JSON.parse(fs.readFileSync(resolved, 'utf8'));
      } catch (err) {
        console.warn('Failed to parse HIDDEN_TESTS_PATH:', err.message);
        cachedData = null;
      }
    }
  }
  if (!cachedData || typeof cachedData !== 'object') return [];
  const keys = [String(problem?._id || ''), String(problem?.canonicalProblemId || '')].filter(Boolean);
  for (const k of keys) {
    if (Array.isArray(cachedData[k])) {
      return cachedData[k].map((tc) => ({ ...tc, isHidden: true }));
    }
  }
  return [];
}

function getAuthoritativeTestCases(problem) {
  const embedded = Array.isArray(problem?.testCases) ? problem.testCases : [];
  const externalHidden = loadExternalHiddenTests(problem);
  return [...embedded, ...externalHidden];
}

function resetHiddenTestsCache() {
  cachedPath = null;
  cachedData = null;
}

module.exports = { loadExternalHiddenTests, getAuthoritativeTestCases, resetHiddenTestsCache };
