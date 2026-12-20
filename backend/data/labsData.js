/**
 * Structured learning labs data:
 * - CS Fundamentals: 165 verified questions across all 10 modules (120 core + 45 Web/REST/Cloud)
 * - Aptitude & Reasoning: 150 deterministically verified questions across 15 topics
 * Answer keys & explanations are stripped server-side before quiz submission.
 */
const { CS_MODULES_EXTENDED, CS_QUESTIONS_120 } = require('./csBank');
const { EXTRA_CS_MODULES, EXTRA_CS_QUESTIONS } = require('./csBankExtra');
const { APTITUDE_QUESTIONS_150 } = require('./aptitudeBank');

const CS_MODULES = [...CS_MODULES_EXTENDED, ...EXTRA_CS_MODULES];
const CS_QUESTIONS = [...CS_QUESTIONS_120, ...EXTRA_CS_QUESTIONS];
const APTITUDE_QUESTIONS = APTITUDE_QUESTIONS_150;

const APTITUDE_FORMULAS = [
  { topic: 'Percentage', formula: 'Change % = ((New - Old) / Old) × 100 | Successive: a + b + (ab / 100)' },
  { topic: 'Profit and Loss', formula: 'Profit % = ((SP - CP) / CP) × 100 | SP = CP × (1 ± r/100)' },
  { topic: 'Simple & Compound Interest', formula: 'SI = (P × R × T) / 100 | CI = P(1 + R/100)^T - P' },
  { topic: 'Ratio & Proportion', formula: 'If a:b = c:d, then a×d = b×c | Compound ratio = (a×c):(b×d)' },
  { topic: 'Average', formula: 'Average = Sum / Count | Weighted Avg = Σ(wᵢxᵢ) / Σwᵢ' },
  { topic: 'Time and Work', formula: 'Combined rate = 1/A + 1/B | Total work = LCM of individual times' },
  { topic: 'Speed and Distance', formula: 'Distance = Speed × Time | Avg Speed (equal dist) = 2xy / (x + y)' },
  { topic: 'Probability', formula: 'P(E) = Favorable / Total | P(A or B) = P(A) + P(B) - P(A and B)' },
  { topic: 'Permutation & Combination', formula: 'nPr = n! / (n - r)! | nCr = n! / (r!(n - r)!)' },
  { topic: 'Number System', formula: 'HCF × LCM = a × b | Sum of first n integers = n(n + 1)/2' },
];

function stripAnswerKey(q) {
  const { correctIndex, explanation, ...safe } = q;
  return safe;
}

module.exports = {
  CS_MODULES,
  CS_QUESTIONS,
  APTITUDE_QUESTIONS,
  APTITUDE_FORMULAS,
  stripAnswerKey,
};
