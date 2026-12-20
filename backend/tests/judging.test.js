/**
 * Comprehensive regression tests for Task 02: Hidden test case judging,
 * language registry, verdicts, hidden-test protection, progress integrity,
 * Run vs Submit separation, and Mongo/fallback parity helpers.
 *
 * Uses an isolated temp LOCAL_DB_PATH so backend/local_db.json is NEVER mutated.
 * Uses mocked execution providers for deterministic test execution.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

// Isolate fallback DB BEFORE requiring app/db
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexqode-judge-test-'));
const tempDbPath = path.join(tempDir, 'test_db.json');
process.env.LOCAL_DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_only_jwt_secret_key_for_judging_tests_2026';

// Seed a clean isolated fallback store containing mixed, hidden-only,
// empty-test, invalid-test, and >50-test problems.
const seedProblems = [
  {
    _id: 'prob_mixed',
    title: 'Mixed Tests Sum',
    difficulty: 'Easy',
    description: 'Add two integers.',
    tags: ['Math'],
    source: 'Original',
    solution: 'SECRET_REFERENCE_SOLUTION',
    solutions: { javascript: 'SECRET_JS_SOL', python: 'SECRET_PY_SOL', cpp: 'SECRET_CPP_SOL', java: 'SECRET_JAVA_SOL' },
    hiddenTestCases: [{ input: 'LEGACY_SECRET_IN', expectedOutput: 'LEGACY_SECRET_OUT' }],
    referenceSolution: 'SECRET_REF_SOL_2',
    testCases: [
      { input: '1 2', expectedOutput: '3', isHidden: false },
      { input: '10 20', expectedOutput: '30', isHidden: false },
      { input: 'SECRET_HIDDEN_INPUT_999', expectedOutput: 'SECRET_HIDDEN_OUTPUT_999', isHidden: true },
      { input: '7 8', expectedOutput: '15', isHidden: true },
    ],
  },
  {
    _id: 'prob_hidden_only',
    title: 'Hidden Only Double',
    difficulty: 'Medium',
    description: 'Double the input integer.',
    tags: ['Math'],
    source: 'Original',
    solution: 'SECRET_HIDDEN_ONLY_SOL',
    testCases: [
      { input: 'HIDDEN_ONLY_IN_1', expectedOutput: 'HIDDEN_ONLY_OUT_1', isHidden: true },
      { input: 'HIDDEN_ONLY_IN_2', expectedOutput: 'HIDDEN_ONLY_OUT_2', isHidden: true },
    ],
  },
  {
    _id: 'prob_empty',
    title: 'No Tests Problem',
    difficulty: 'Easy',
    description: 'Problem with zero test cases.',
    tags: ['Array'],
    source: 'Original',
    testCases: [],
  },
  {
    _id: 'prob_invalid_tests',
    title: 'Blank Expected Output Problem',
    difficulty: 'Easy',
    description: 'Problem with only blank expected outputs.',
    tags: ['Array'],
    source: 'Original',
    testCases: [
      { input: '1 2', expectedOutput: '   ', isHidden: false },
      { input: '3 4', expectedOutput: '', isHidden: true },
    ],
  },
  {
    _id: 'prob_large_55',
    title: 'Large Suite 55',
    difficulty: 'Hard',
    description: 'Problem with 55 required test cases.',
    tags: ['DP'],
    source: 'Original',
    testCases: Array.from({ length: 55 }, (_, i) => ({
      input: `in_${i}`,
      expectedOutput: `out_${i}`,
      isHidden: i >= 2,
    })),
  },
];

fs.writeFileSync(
  tempDbPath,
  JSON.stringify(
    {
      users: [],
      problems: seedProblems,
      userData: {},
      submissions: [],
      messages: [],
      codingProfiles: [],
      codingSnapshots: [],
      judgeIssues: [],
    },
    null,
    2
  )
);

const request = require('supertest');
const { app } = require('../index');
const db = require('../db');
const executionService = require('../services/executionService');
const { LANGUAGE_REGISTRY, getLanguageConfig, normalizeLanguage } = require('../utils/languages');
const {
  VERDICTS,
  UNAVAILABLE_METRIC,
  classifySubmissionVerdict,
  aggregateMetrics,
  sanitizeCaseResultForClient,
} = require('../utils/judging');
const { sanitizeProblem } = require('../utils/sanitize');

test.after(() => {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch (_) {}
});

let userSeq = 0;
async function signup(agent, tag) {
  userSeq++;
  const jwt = require('jsonwebtoken');
  const id = `test_user_${tag}_${userSeq}_${Date.now()}`;
  const username = `u${tag}${userSeq}`;
  const email = `${tag}_${userSeq}@nq.test`;
  const token = jwt.sign(
    { id, email, role: 'user', username },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  return { token, user: { id, username, email, role: 'user' } };
}

function getAdminToken() {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { id: 'test_admin_id', email: 'admin@nq.test', role: 'admin', username: 'TestAdmin' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

function withRunCodeMock(fn) {
  const orig = executionService.runCode;
  executionService.runCode = fn;
  return () => {
    executionService.runCode = orig;
  };
}

// ── 1. Language Registry & Provider Normalization ────────────────────────────

test('language registry maps c, cpp, python, java, javascript and rejects unsupported values', () => {
  assert.deepEqual(Object.keys(LANGUAGE_REGISTRY).sort(), ['c', 'cpp', 'java', 'javascript', 'python']);
  assert.equal(normalizeLanguage('gcc'), 'c');
  assert.equal(normalizeLanguage('C++'), 'cpp');
  assert.equal(normalizeLanguage('py'), 'python');
  assert.equal(normalizeLanguage('Java'), 'java');
  assert.equal(normalizeLanguage('js'), 'javascript');
  assert.equal(getLanguageConfig('java').fileName, 'Main.java');
  assert.equal(getLanguageConfig('c').judge0Id, 50);
  assert.equal(getLanguageConfig('cpp').judge0Id, 54);
  assert.equal(getLanguageConfig('python').judge0Id, 71);
  assert.equal(getLanguageConfig('javascript').judge0Id, 63);
  assert.equal(getLanguageConfig('java').judge0Id, 62);
  assert.equal(normalizeLanguage('ruby'), null);
  assert.equal(normalizeLanguage(''), null);
  assert.equal(normalizeLanguage(null), null);
  assert.equal(normalizeLanguage(undefined), null);
});

test('Piston normalization distinguishes CE, RE, TLE, MLE, and fails closed on incomplete responses', () => {
  assert.equal(executionService.normalizePistonResult(null).status, VERDICTS.INTERNAL_JUDGE_ERROR);
  assert.equal(executionService.normalizePistonResult({}).status, VERDICTS.INTERNAL_JUDGE_ERROR);
  assert.equal(
    executionService.normalizePistonResult({ run: { code: null, signal: null } }).status,
    VERDICTS.INTERNAL_JUDGE_ERROR
  );
  assert.equal(
    executionService.normalizePistonResult({ run: { status: 'XX' } }).status,
    VERDICTS.INTERNAL_JUDGE_ERROR
  );
  assert.equal(
    executionService.normalizePistonResult({ run: { status: 'TO', code: null } }).status,
    VERDICTS.TIME_LIMIT_EXCEEDED
  );
  assert.equal(
    executionService.normalizePistonResult({ run: { code: null, signal: 'SIGKILL' } }).status,
    VERDICTS.TIME_LIMIT_EXCEEDED
  );
  const ce = executionService.normalizePistonResult({
    compile: { code: 1, stderr: 'syntax error' },
  });
  assert.equal(ce.status, VERDICTS.COMPILATION_ERROR);
  assert.equal(ce.time, UNAVAILABLE_METRIC);
  assert.equal(ce.memory, UNAVAILABLE_METRIC);

  const mle = executionService.normalizePistonResult({
    run: { code: 1, stderr: 'java.lang.OutOfMemoryError: Java heap space' },
  });
  assert.equal(mle.status, VERDICTS.MEMORY_LIMIT_EXCEEDED);

  const ok = executionService.normalizePistonResult({
    run: { code: 0, stdout: '42\n', stderr: '' },
  });
  assert.equal(ok.status, 'Executed');
  assert.equal(ok.statusId, 3);
  assert.equal(ok.time, UNAVAILABLE_METRIC);
  assert.equal(ok.memory, UNAVAILABLE_METRIC);
});

test('Judge0 normalization fails closed on unknown/incomplete statuses and reports measured metrics', () => {
  assert.equal(executionService.normalizeJudge0Result(null).status, VERDICTS.INTERNAL_JUDGE_ERROR);
  assert.equal(executionService.normalizeJudge0Result({}).status, VERDICTS.INTERNAL_JUDGE_ERROR);
  assert.equal(
    executionService.normalizeJudge0Result({ status: { id: 1 } }).status,
    VERDICTS.INTERNAL_JUDGE_ERROR
  );
  assert.equal(
    executionService.normalizeJudge0Result({ status: { id: 2 } }).status,
    VERDICTS.INTERNAL_JUDGE_ERROR
  );
  assert.equal(
    executionService.normalizeJudge0Result({ status: { id: 13 } }).status,
    VERDICTS.INTERNAL_JUDGE_ERROR
  );
  assert.equal(
    executionService.normalizeJudge0Result({ status: { id: 999 } }).status,
    VERDICTS.INTERNAL_JUDGE_ERROR
  );
  const ok = executionService.normalizeJudge0Result({
    status: { id: 3 },
    stdout: '7\n',
    time: '0.025',
    memory: 14200,
  });
  assert.equal(ok.status, 'Executed');
  assert.equal(ok.time, '25ms');
  assert.equal(ok.memory, '14200 KB');
});

test('output comparison supports exact, tokens, float, and unordered_lines', () => {
  assert.equal(executionService.compareOutputs('3\r\n', '3', 'exact'), true);
  assert.equal(executionService.compareOutputs('1   2\n3', '1 2 3', 'tokens'), true);
  assert.equal(executionService.compareOutputs('3.1415926', '3.1415927', 'float'), true);
  assert.equal(executionService.compareOutputs('b\na', 'a\nb', 'unordered_lines'), true);
  assert.equal(executionService.compareOutputs('1 2', '2 1', 'exact'), false);
});

test('classifySubmissionVerdict fails closed on incomplete suites and infra failures', () => {
  assert.equal(classifySubmissionVerdict([], false), VERDICTS.INTERNAL_JUDGE_ERROR);
  assert.equal(
    classifySubmissionVerdict([{ passed: true, status: VERDICTS.ACCEPTED }], false, 2),
    VERDICTS.INTERNAL_JUDGE_ERROR
  );
  assert.equal(
    classifySubmissionVerdict([{ passed: true, status: VERDICTS.ACCEPTED }], true, 1),
    VERDICTS.INTERNAL_JUDGE_ERROR
  );
  assert.equal(
    aggregateMetrics([{ time: 'Unavailable', memory: 'Unavailable' }]).runtime,
    UNAVAILABLE_METRIC
  );
  assert.equal(
    aggregateMetrics([{ time: '20ms', memory: '1024 KB' }, { time: '45ms', memory: '2048 KB' }]).runtime,
    '45ms'
  );
});

// ── 2. Hidden Test Protection Across Public Endpoints ────────────────────────

test('hidden test cases and reference solutions are never exposed in public API responses', async () => {
  const agent = request(app);
  const { token } = await signup(agent, 'leak');

  // Bookmark mixed problem first
  const bmToggle = await agent
    .post('/user/bookmark/prob_mixed')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(bmToggle.status, 200);

  const endpoints = [
    await agent.get('/problems'),
    await agent.get('/problems/prob_mixed'),
    await agent.get('/problems/search?q=Mixed'),
    await agent.get('/daily-challenge'),
    await agent.get('/user/bookmarks').set('Authorization', `Bearer ${token}`),
  ];

  for (const res of endpoints) {
    assert.equal(res.status, 200);
    const bodyStr = JSON.stringify(res.body);
    assert.ok(!bodyStr.includes('SECRET_HIDDEN_INPUT_999'), 'hidden input leaked');
    assert.ok(!bodyStr.includes('SECRET_HIDDEN_OUTPUT_999'), 'hidden expected output leaked');
    assert.ok(!bodyStr.includes('SECRET_REFERENCE_SOLUTION'), 'solution leaked');
    assert.ok(!bodyStr.includes('SECRET_JS_SOL'), 'solutions.javascript leaked');
    assert.ok(!bodyStr.includes('LEGACY_SECRET_IN'), 'legacy hiddenTestCases leaked');
    assert.ok(!bodyStr.includes('SECRET_REF_SOL_2'), 'referenceSolution leaked');
  }

  const detail = await agent.get('/problems/prob_mixed');
  assert.equal(detail.body.publicTestCount, 2);
  assert.equal(detail.body.hiddenTestCount, 2);
  assert.equal(detail.body.hasHiddenTests, true);
  assert.equal(detail.body.judgeAvailable, true);
  assert.equal(detail.body.testCases.length, 2);

  const emptyDetail = await agent.get('/problems/prob_empty');
  assert.equal(emptyDetail.body.judgeAvailable, false);

  const invalidDetail = await agent.get('/problems/prob_invalid_tests');
  assert.equal(invalidDetail.body.judgeAvailable, false);

  // sanitizeProblem agrees with missing-test logic
  const sanitized = sanitizeProblem({ title: 'X', testCases: [{ input: '1', expectedOutput: '  ', isHidden: false }] });
  assert.equal(sanitized.judgeAvailable, false);
});

// ── 3. Submission Judging Integration Tests ──────────────────────────────────

test('correct solution passes all public + hidden tests and duplicate Accepted does not inflate solved count', async () => {
  const restore = withRunCodeMock(async (_code, _lang, stdin) => {
    const map = {
      '1 2': '3',
      '10 20': '30',
      SECRET_HIDDEN_INPUT_999: 'SECRET_HIDDEN_OUTPUT_999',
      '7 8': '15',
    };
    return {
      status: 'Executed',
      statusId: 3,
      stdout: map[stdin] ?? '',
      stderr: '',
      time: '15ms',
      memory: '12000 KB',
    };
  });
  try {
    const agent = request(app);
    const { token } = await signup(agent, 'acc');

    const res1 = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({
        code: 'console.log("ok")',
        language: 'javascript',
        problemId: 'prob_mixed',
        // Attempt to tamper with verdict and test cases from client
        status: 'Accepted',
        testCases: [],
      });

    assert.equal(res1.status, 200);
    assert.equal(res1.body.status, VERDICTS.ACCEPTED);
    assert.equal(res1.body.testsPassed, 4);
    assert.equal(res1.body.totalTests, 4);
    assert.equal(res1.body.publicTestsPassed, 2);
    assert.equal(res1.body.publicTestsTotal, 2);
    assert.equal(res1.body.hiddenTestsPassed, 2);
    assert.equal(res1.body.hiddenTestsTotal, 2);
    assert.equal(res1.body.runtime, '15ms');
    assert.equal(res1.body.memory, '11.7 MB');
    assert.ok(!JSON.stringify(res1.body).includes('SECRET_HIDDEN_INPUT_999'));
    assert.ok(!JSON.stringify(res1.body).includes('SECRET_HIDDEN_OUTPUT_999'));

    // Duplicate Accepted submission must NOT inflate solved count
    const res2 = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'console.log("ok2")', language: 'js', problemId: 'prob_mixed' });
    assert.equal(res2.status, 200);
    assert.equal(res2.body.status, VERDICTS.ACCEPTED);

    const stats = await agent.get('/user/stats').set('Authorization', `Bearer ${token}`);
    assert.equal(stats.status, 200);
    assert.equal(stats.body.solved, 1);
    assert.equal(stats.body.easyCount, 1);
  } finally {
    restore();
  }
});

test('passing public tests but failing hidden test returns Wrong Answer and never leaks hidden data or stderr', async () => {
  const restore = withRunCodeMock(async (_code, _lang, stdin) => {
    if (stdin === '1 2') return { status: 'Executed', statusId: 3, stdout: '3', stderr: '', time: 'Unavailable', memory: 'Unavailable' };
    if (stdin === '10 20') return { status: 'Executed', statusId: 3, stdout: '30', stderr: '', time: 'Unavailable', memory: 'Unavailable' };
    if (stdin === 'SECRET_HIDDEN_INPUT_999') {
      return {
        status: VERDICTS.RUNTIME_ERROR,
        statusId: 11,
        stdout: 'LEAKED_HIDDEN_STDOUT',
        stderr: 'ValueError on SECRET_HIDDEN_INPUT_999',
        time: 'Unavailable',
        memory: 'Unavailable',
      };
    }
    return { status: 'Executed', statusId: 3, stdout: '0', stderr: '', time: 'Unavailable', memory: 'Unavailable' };
  });
  try {
    const agent = request(app);
    const { token } = await signup(agent, 'hidfail');

    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'hardcoded', language: 'python', problemId: 'prob_mixed' });

    assert.equal(res.status, 200);
    assert.equal(res.body.status, VERDICTS.RUNTIME_ERROR);
    assert.equal(res.body.publicTestsPassed, 2);
    assert.equal(res.body.hiddenTestsPassed, 0);
    assert.equal(res.body.runtime, UNAVAILABLE_METRIC);
    assert.equal(res.body.memory, UNAVAILABLE_METRIC);

    const bodyStr = JSON.stringify(res.body);
    assert.ok(!bodyStr.includes('SECRET_HIDDEN_INPUT_999'), 'hidden stderr leaked');
    assert.ok(!bodyStr.includes('SECRET_HIDDEN_OUTPUT_999'), 'hidden expected leaked');
    assert.ok(!bodyStr.includes('LEAKED_HIDDEN_STDOUT'), 'hidden stdout leaked');

    const stats = await agent.get('/user/stats').set('Authorization', `Bearer ${token}`);
    assert.equal(stats.body.solved, 0);
  } finally {
    restore();
  }
});

test('passing public tests with wrong hidden stdout returns Wrong Answer', async () => {
  const restore = withRunCodeMock(async (_code, _lang, stdin) => {
    if (stdin === '1 2') return { status: 'Executed', statusId: 3, stdout: '3', stderr: '' };
    if (stdin === '10 20') return { status: 'Executed', statusId: 3, stdout: '30', stderr: '' };
    return { status: 'Executed', statusId: 3, stdout: 'wrong', stderr: '' };
  });
  try {
    const agent = request(app);
    const { token } = await signup(agent, 'hidwa');

    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'hardcoded', language: 'javascript', problemId: 'prob_mixed' });

    assert.equal(res.status, 200);
    assert.equal(res.body.status, VERDICTS.WRONG_ANSWER);
    assert.equal(res.body.publicTestsPassed, 2);
    assert.equal(res.body.hiddenTestsPassed, 0);
    assert.equal(res.body.testsPassed, 2);
    assert.equal(res.body.totalTests, 4);
  } finally {
    restore();
  }
});

test('hidden-only test suite is judged accurately without exposing hidden contents', async () => {
  const restore = withRunCodeMock(async (_code, _lang, stdin) => ({
    status: 'Executed',
    statusId: 3,
    stdout: stdin.replace('_IN_', '_OUT_'),
    stderr: '',
  }));
  try {
    const agent = request(app);
    const { token } = await signup(agent, 'hidonly');

    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'ok', language: 'cpp', problemId: 'prob_hidden_only' });

    assert.equal(res.status, 200);
    assert.equal(res.body.status, VERDICTS.ACCEPTED);
    assert.equal(res.body.publicTestsTotal, 0);
    assert.equal(res.body.hiddenTestsPassed, 2);
    assert.equal(res.body.hiddenTestsTotal, 2);
    assert.ok(!JSON.stringify(res.body).includes('HIDDEN_ONLY_IN_1'));
    assert.ok(!JSON.stringify(res.body).includes('HIDDEN_ONLY_OUT_1'));
  } finally {
    restore();
  }
});

test('all 55 test cases are evaluated without arbitrary slice truncation', async () => {
  let executedCount = 0;
  const restore = withRunCodeMock(async (_code, _lang, stdin) => {
    executedCount++;
    // Fail ONLY on the 55th test case (index 54)
    const out = stdin === 'in_54' ? 'WRONG_LAST' : stdin.replace('in_', 'out_');
    return { status: 'Executed', statusId: 3, stdout: out, stderr: '' };
  });
  try {
    const agent = request(app);
    const { token } = await signup(agent, 'large55');

    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'almost_right', language: 'python', problemId: 'prob_large_55' });

    assert.equal(executedCount, 55, 'must execute all 55 required test cases');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, VERDICTS.WRONG_ANSWER);
    assert.equal(res.body.testsPassed, 54);
    assert.equal(res.body.totalTests, 55);
  } finally {
    restore();
  }
});

test('problems without valid test cases return Judging Unavailable, never Accepted, and record admin review issue', async () => {
  let execCalled = false;
  const restore = withRunCodeMock(async () => {
    execCalled = true;
    return { status: 'Executed', statusId: 3, stdout: 'anything', stderr: '' };
  });
  try {
    const agent = request(app);
    const { token } = await signup(agent, 'notests');

    for (const pid of ['prob_empty', 'prob_invalid_tests']) {
      const res = await agent
        .post('/execute/submit')
        .set('Authorization', `Bearer ${token}`)
        .send({ code: 'print(1)', language: 'python', problemId: pid });

      assert.equal(res.status, 422);
      assert.equal(res.body.status, VERDICTS.JUDGING_UNAVAILABLE);
      assert.equal(res.body.judgeAvailable, false);
    }
    assert.equal(execCalled, false, 'should not execute code when no valid tests exist');

    const stats = await agent.get('/user/stats').set('Authorization', `Bearer ${token}`);
    assert.equal(stats.body.solved, 0);

    // Non-admin blocked from admin judge issues endpoint
    const userIssues = await agent.get('/execute/issues').set('Authorization', `Bearer ${token}`);
    assert.equal(userIssues.status, 403);

    // Admin can review recorded issues
    const adminIssues = await agent
      .get('/execute/issues')
      .set('Authorization', `Bearer ${getAdminToken()}`);
    assert.equal(adminIssues.status, 200);
    const ids = adminIssues.body.issues.map((i) => i.problemId);
    assert.ok(ids.includes('prob_empty'));
    assert.ok(ids.includes('prob_invalid_tests'));
  } finally {
    restore();
  }
});

test('compilation error, timeout, and provider failures produce exact verdicts and never Accepted', async () => {
  const agent = request(app);
  const { token } = await signup(agent, 'verdicts');

  // Compilation Error
  let restore = withRunCodeMock(async () => ({
    status: VERDICTS.COMPILATION_ERROR,
    statusId: 6,
    stdout: '',
    stderr: 'error: expected ;',
    time: UNAVAILABLE_METRIC,
    memory: UNAVAILABLE_METRIC,
  }));
  try {
    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'bad code', language: 'cpp', problemId: 'prob_mixed' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, VERDICTS.COMPILATION_ERROR);
    assert.match(res.body.stderr, /expected ;/);
  } finally {
    restore();
  }

  // Time Limit Exceeded
  restore = withRunCodeMock(async () => ({
    status: VERDICTS.TIME_LIMIT_EXCEEDED,
    statusId: 5,
    stdout: '',
    stderr: 'Time limit exceeded (5s limit)',
    time: UNAVAILABLE_METRIC,
    memory: UNAVAILABLE_METRIC,
  }));
  try {
    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'while(true){}', language: 'javascript', problemId: 'prob_mixed' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, VERDICTS.TIME_LIMIT_EXCEEDED);
  } finally {
    restore();
  }

  // Provider Down / Infrastructure Failure
  restore = withRunCodeMock(async () => {
    const err = new Error('Execution service temporarily unavailable');
    err.statusCode = 503;
    err.isInfrastructure = true;
    throw err;
  });
  try {
    const res = await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'console.log(1)', language: 'javascript', problemId: 'prob_mixed' });
    assert.equal(res.status, 503);
    assert.equal(res.body.status, VERDICTS.INTERNAL_JUDGE_ERROR);
  } finally {
    restore();
  }

  const stats = await agent.get('/user/stats').set('Authorization', `Bearer ${token}`);
  assert.equal(stats.body.solved, 0);
});

// ── 4. Run vs Submit Separation, Auth, Validation, Ownership & Task 01 ───────

test('Run Code (sample & custom) never touches hidden tests and never marks problem solved', async () => {
  const seenInputs = [];
  const restore = withRunCodeMock(async (_code, _lang, stdin) => {
    seenInputs.push(stdin);
    return {
      status: 'Executed',
      statusId: 3,
      stdout: stdin === '1 2' ? '3' : stdin === '10 20' ? '30' : 'custom_out',
      stderr: '',
      time: UNAVAILABLE_METRIC,
      memory: UNAVAILABLE_METRIC,
    };
  });
  try {
    const agent = request(app);
    const { token } = await signup(agent, 'runsep');

    const sampleRes = await agent
      .post('/execute/run')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: 'ok', language: 'javascript', mode: 'sample', problemId: 'prob_mixed' });

    assert.equal(sampleRes.status, 200);
    assert.equal(sampleRes.body.judged, false);
    assert.equal(sampleRes.body.totalTests, 2);
    assert.deepEqual(seenInputs, ['1 2', '10 20']);
    assert.ok(!JSON.stringify(sampleRes.body).includes('SECRET_HIDDEN_INPUT_999'));

    const customRes = await agent
      .post('/execute/run')
      .send({ code: 'ok', language: 'python', mode: 'custom', stdin: 'hello' });
    assert.equal(customRes.status, 200);
    assert.equal(customRes.body.judged, false);
    assert.equal(customRes.body.output, 'custom_out');

    const stats = await agent.get('/user/stats').set('Authorization', `Bearer ${token}`);
    assert.equal(stats.body.solved, 0);

    const subs = await agent
      .get('/api/submissions/problem/prob_mixed')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(subs.body.length, 0);
  } finally {
    restore();
  }
});
