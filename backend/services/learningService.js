/**
 * Deterministic learning engine services:
 * - Spaced repetition scheduling (1, 3, 7, 15, 30 day UTC intervals)
 * - Deterministic mistake classification from verified failed submissions
 * - Deterministic study plan generation preserving completed/locked tasks
 * - Honest placement readiness scoring from verified activity only
 */

const REVISION_INTERVALS = Object.freeze([1, 3, 7, 15, 30]);
const DAY_MS = 86400000;

function addUtcDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() + days * DAY_MS);
}

/**
 * Compute next revision schedule from rating ('again' | 'hard' | 'good' | 'easy').
 */
function computeNextRevision(currentIndex = 0, rating = 'good', now = new Date()) {
  const maxIdx = REVISION_INTERVALS.length - 1;
  let nextIdx = Math.max(0, Math.min(maxIdx, Number(currentIndex) || 0));

  switch (rating) {
    case 'again':
      nextIdx = 0;
      break;
    case 'hard':
      nextIdx = Math.max(0, nextIdx);
      break;
    case 'easy':
      nextIdx = Math.min(maxIdx, nextIdx + 2);
      break;
    case 'good':
    default:
      nextIdx = Math.min(maxIdx, nextIdx + 1);
      break;
  }

  const intervalDays = REVISION_INTERVALS[nextIdx];
  const dueAt = addUtcDays(now, intervalDays);
  const mastery = Math.round(((nextIdx + 1) / REVISION_INTERVALS.length) * 100);
  return { intervalIndex: nextIdx, intervalDays, dueAt, mastery };
}

/**
 * Derive a deterministic, evidence-backed mistake record from a verified
 * non-accepted submission. Distinguishes confirmed execution verdicts from
 * heuristic suggestions.
 */
function classifySubmissionMistake(submission) {
  if (!submission || submission.status === 'Accepted') return null;
  const nonJudged = ['Pending', 'Running', 'Internal Judge Error', 'Judging Unavailable', 'Infrastructure Error', 'Submission Error'];
  if (nonJudged.includes(submission.status)) return null;

  const status = submission.status;
  let category = 'logic_error';
  let confidence = 'medium';
  let explanation = 'Output did not match expected results on one or more test cases.';
  let suggestedCorrection = 'Trace your logic on edge cases (empty input, single element, duplicates, boundary indices).';

  if (status === 'Compilation Error') {
    category = 'syntax_error';
    confidence = 'confirmed';
    explanation = 'Confirmed compilation error reported by the execution sandbox.';
    suggestedCorrection = 'Check syntax, missing imports/headers, type mismatches, and Java class name (Main).';
  } else if (status === 'Runtime Error') {
    category = 'runtime_error';
    confidence = 'confirmed';
    explanation = 'Confirmed runtime failure (e.g., null/index error, division by zero, or stack overflow).';
    suggestedCorrection = 'Guard array bounds, null references, recursion base cases, and input parsing.';
  } else if (status === 'Time Limit Exceeded') {
    category = 'complexity_issue';
    confidence = 'confirmed';
    explanation = 'Confirmed execution timeout; algorithm exceeded the time limit.';
    suggestedCorrection = 'Reduce asymptotic time complexity (e.g., hash map, two pointers, binary search, or DP) and use fast I/O.';
  } else if (status === 'Memory Limit Exceeded') {
    category = 'memory_limit';
    confidence = 'confirmed';
    explanation = 'Confirmed memory limit exceeded during execution.';
    suggestedCorrection = 'Avoid unnecessary array copies, optimize DP state dimensions, or prevent unbounded recursion.';
  }

  return {
    submissionId: String(submission._id || ''),
    problemId: String(submission.problemId || ''),
    problemTitle: submission.problemTitle || 'DSA Problem',
    category,
    language: submission.language || 'Unknown',
    evidence: `${status} (${submission.testsPassed ?? 0}/${submission.totalTests ?? 0} tests passed)`,
    confidence,
    explanation,
    suggestedCorrection,
    reviewStatus: 'open',
  };
}

/**
 * Deterministic study planner that respects dailyMinutes and preserves any
 * existing completed or manually locked tasks.
 */
function generateDeterministicPlan(config, existingTasks = []) {
  const dailyMinutes = Math.max(15, Math.min(480, Number(config.dailyMinutes) || 90));
  const weakTopics = Array.isArray(config.weakTopics) && config.weakTopics.length > 0
    ? config.weakTopics.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
    : ['Arrays', 'Strings', 'Hash Map', 'Two Pointers', 'Trees', 'Dynamic Programming'];

  const preserved = (Array.isArray(existingTasks) ? existingTasks : []).filter(
    (t) => t && (t.completed || t.locked)
  );
  const preservedIds = new Set(preserved.map((t) => t.id));

  const templateCatalog = [
    ...weakTopics.map((topic, idx) => ({
      id: `plan_dsa_${idx}_${topic.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      title: `Practice ${topic} core problems`,
      topic,
      category: 'DSA',
      estimatedMinutes: Math.min(dailyMinutes, 45),
      dayOffset: idx % 7,
    })),
    {
      id: 'plan_revision_daily',
      title: 'Complete due spaced-repetition revisions',
      topic: 'Revision',
      category: 'Revision',
      estimatedMinutes: Math.min(dailyMinutes, 25),
      dayOffset: 0,
    },
    {
      id: 'plan_sql_queries',
      title: 'Review SQL JOINs, GROUP BY & window functions',
      topic: 'SQL',
      category: 'SQL',
      estimatedMinutes: Math.min(dailyMinutes, 30),
      dayOffset: 2,
    },
    {
      id: 'plan_cs_fundamentals',
      title: 'Revise DBMS, OS & Computer Networks essentials',
      topic: 'CS Fundamentals',
      category: 'CS Fundamentals',
      estimatedMinutes: Math.min(dailyMinutes, 30),
      dayOffset: 4,
    },
    {
      id: 'plan_mock_interview',
      title: 'Run a timed practice mock interview',
      topic: 'Interview',
      category: 'Interview',
      estimatedMinutes: Math.min(dailyMinutes, 40),
      dayOffset: 6,
    },
  ];

  const generated = templateCatalog
    .filter((t) => !preservedIds.has(t.id))
    .map((t) => ({ ...t, completed: false, locked: false }));

  return [...preserved, ...generated];
}

/**
 * Compute transparent placement readiness from actual verified platform data.
 * Never fabricates activity or claims placement guarantees.
 */
function computeReadinessSummary({ solvedCount = 0, acceptedRate = null, dueRevisions = 0, completedTasks = 0, totalTasks = 0, streak = 0 }) {
  const practiceScore = Math.min(100, Math.round((solvedCount / 50) * 100));
  const consistencyScore = Math.min(100, Math.round((streak / 14) * 100));
  const planScore = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const accuracyScore = typeof acceptedRate === 'number' ? Math.max(0, Math.min(100, acceptedRate)) : 0;

  const overall = Math.round(
    practiceScore * 0.4 +
    accuracyScore * 0.25 +
    consistencyScore * 0.2 +
    planScore * 0.15
  );

  return {
    overallScore: overall,
    disclaimer: 'Practice indicator calculated from verified NexQode activity only — not a placement guarantee.',
    breakdown: {
      practice: { score: practiceScore, solvedCount, target: 50 },
      accuracy: { score: accuracyScore, ratePercent: acceptedRate },
      consistency: { score: consistencyScore, streakDays: streak, targetDays: 14 },
      studyPlan: { score: planScore, completedTasks, totalTasks },
    },
    pendingRevisions: dueRevisions,
  };
}

module.exports = {
  REVISION_INTERVALS,
  computeNextRevision,
  classifySubmissionMistake,
  generateDeterministicPlan,
  computeReadinessSummary,
};
