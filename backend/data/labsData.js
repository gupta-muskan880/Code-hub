/**
 * Aggregates full reviewed CS Fundamentals (120) and Aptitude (150) banks.
 * Answer keys and explanations are NEVER returned before server-side submission.
 */
const { CS_MODULES_EXTENDED, CS_QUESTIONS_120 } = require('./csBank');
const { APTITUDE_QUESTIONS_150 } = require('./aptitudeBank');

function stripAnswerKey(q) {
  const { correctIndex, explanation, formula, ...safe } = q;
  return safe;
}

module.exports = {
  CS_MODULES: CS_MODULES_EXTENDED,
  CS_QUESTIONS: CS_QUESTIONS_120,
  APTITUDE_QUESTIONS: APTITUDE_QUESTIONS_150,
  stripAnswerKey,
};
