const mongoose = require('mongoose');
const { isValidTestCase } = require('./judging');

/**
 * Strip reference solutions, legacy hidden-test fields, and hidden test cases
 * before sending any problem document over a public or user-facing API response.
 */
function sanitizeProblem(p) {
  if (!p) return p;
  const obj = typeof p.toObject === 'function' ? p.toObject() : { ...p };

  // Remove all private / reference fields defensively
  delete obj.solution;
  delete obj.solutions;
  delete obj.hiddenTestCases;
  delete obj.referenceSolution;
  delete obj.referenceSolutions;
  delete obj.privateNotes;
  delete obj.internalNotes;

  if (Array.isArray(obj.testCases)) {
    const publicCases = obj.testCases
      .filter((tc) => tc && !tc.isHidden)
      .map((tc) => ({
        input: tc.input ?? '',
        expectedOutput: tc.expectedOutput ?? '',
        isHidden: false,
        ...(tc.comparisonMode ? { comparisonMode: tc.comparisonMode } : {}),
      }));
    const validPublicCount = obj.testCases.filter((tc) => isValidTestCase(tc) && !tc.isHidden).length;
    const validHiddenCount = obj.testCases.filter((tc) => isValidTestCase(tc) && Boolean(tc.isHidden)).length;

    obj.testCases = publicCases;
    obj.publicTestCount = validPublicCount;
    obj.hiddenTestCount = validHiddenCount;
    obj.hasHiddenTests = validHiddenCount > 0;
    obj.judgeAvailable = validPublicCount + validHiddenCount > 0;
  } else {
    obj.testCases = [];
    obj.publicTestCount = 0;
    obj.hiddenTestCount = 0;
    obj.hasHiddenTests = false;
    obj.judgeAvailable = false;
  }

  return obj;
}

/**
 * Escape user-provided search strings before passing to MongoDB $regex
 * to prevent ReDoS and regex syntax injection.
 */
function escapeRegex(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

module.exports = {
  sanitizeProblem,
  escapeRegex,
  isValidObjectId,
};
