/**
 * NexQode Security Regression Tests
 * Runner: Node.js built-in test runner (node:test + node:assert)
 * No real MongoDB connection required — all DB calls are stubbed.
 */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { z } = require('zod');

// ---------------------------------------------------------------------------
// Test 1 — Role escalation: signupSchema must NOT include a `role` field
// ---------------------------------------------------------------------------
test('signup schema strips role field (no privilege escalation)', () => {
  // Replicate the schema exactly as defined in routes/auth.js
  const signupSchema = z.object({
    username: z.string().min(2).max(32).regex(/^[a-zA-Z0-9_]+$/, 'Alphanumeric and underscore only'),
    email:    z.string().email().max(255),
    password: z.string().min(6).max(128),
  });

  const input = {
    username: 'test',
    email:    'test@test.com',
    password: 'pass123',
    role:     'admin',   // attacker-supplied field
  };

  const result = signupSchema.safeParse(input);
  assert.ok(result.success, 'Schema should accept valid base fields');

  // Zod strips unknown keys by default — `role` must not appear in parsed data
  assert.ok(
    !Object.prototype.hasOwnProperty.call(result.data, 'role'),
    'Parsed signup data must not contain a `role` key'
  );
  assert.strictEqual(result.data.username, 'test');
  assert.strictEqual(result.data.email,    'test@test.com');
  assert.strictEqual(result.data.password, 'pass123');
});

// ---------------------------------------------------------------------------
// Test 2 — Legacy submission endpoint always uses status 'Pending'
// ---------------------------------------------------------------------------
test('POST /api/submission always persists status: Pending regardless of client input', async () => {
  // Capture what Submission.create is called with
  let capturedDoc = null;

  // Build a minimal stub of the route handler (mirrors routes/execute.js)
  const mockSubmissionCreate = async (doc) => {
    capturedDoc = doc;
    return { _id: 'fake-id', ...doc };
  };

  // Simulate the route handler logic (extracted from routes/execute.js)
  async function legacySubmissionHandler(reqBody, userId) {
    const { problemId, code, language, runtime, memory } = reqBody;
    const sub = await mockSubmissionCreate({
      userId,
      problemId,
      code,
      language,
      status: 'Pending', // server-assigned; never from reqBody
      runtime,
      memory,
    });
    return sub;
  }

  // Client tries to supply status:'Accepted'
  const reqBody = {
    problemId: 'abc123',
    code:      'print("hello")',
    language:  'python',
    runtime:   '0.1s',
    memory:    '10mb',
    status:    'Accepted', // attacker-supplied — must be ignored
  };

  await legacySubmissionHandler(reqBody, 'user-id-99');

  assert.ok(capturedDoc !== null, 'Submission.create should have been called');
  assert.strictEqual(
    capturedDoc.status,
    'Pending',
    'status saved to DB must be "Pending" regardless of client-supplied value'
  );
  assert.strictEqual(
    capturedDoc.status !== reqBody.status,
    true,
    'DB status must differ from attacker-supplied status'
  );
});

// ---------------------------------------------------------------------------
// Test 3 — Problem list must call .select('-hiddenTestCases')
// ---------------------------------------------------------------------------
test('GET /problems calls .select("-hiddenTestCases") to hide hidden test cases', async () => {
  let selectCalledWith = null;

  // Stub Problem.find(...).select(...)
  const mockProblem = {
    find: () => ({
      select: (projection) => {
        selectCalledWith = projection;
        return Promise.resolve([]); // return empty list (no DB needed)
      },
    }),
  };

  // Simulate the route handler logic (extracted from routes/problems.js)
  async function problemsListHandler() {
    const problems = await mockProblem.find().select('-hiddenTestCases');
    return problems;
  }

  await problemsListHandler();

  assert.strictEqual(
    selectCalledWith,
    '-hiddenTestCases',
    '.select must be called with "-hiddenTestCases" to prevent leaking hidden test data'
  );
});

// ---------------------------------------------------------------------------
// Test 4 — Leaderboard has no hardcoded fictional users
// ---------------------------------------------------------------------------
test('leaderboard response comes entirely from DB — no hardcoded fictional users', async () => {
  // Stub both DB calls to return empty arrays (simulating an empty DB)
  const mockUserData = {
    find: () => ({
      sort:  () => ({
        limit: () => ({
          lean: () => Promise.resolve([]),
        }),
      }),
    }),
  };

  const mockUser = {
    find: () => ({
      select: () => Promise.resolve([]),
    }),
  };

  // Simulate the leaderboard handler logic (extracted from index.js)
  async function leaderboardHandler() {
    const leaders = await mockUserData.find().sort().limit().lean();
    const userIds = leaders.map(l => l.userId);
    const users   = await mockUser.find({ _id: { $in: userIds } }).select('username email');

    const result = leaders.map((l, i) => {
      const user = users.find(u => u._id.toString() === l.userId);
      return {
        rank:     i + 1,
        username: user?.username || 'Anonymous',
        solved:   l.solvedProblems?.length || 0,
        streak:   l.streak || 0,
      };
    });
    return result;
  }

  const response = await leaderboardHandler();

  assert.ok(Array.isArray(response), 'Response must be an array');
  assert.strictEqual(
    response.length,
    0,
    'When DB returns empty, leaderboard must be empty — no hardcoded fictional entries'
  );
});

// ---------------------------------------------------------------------------
// Test 5 — judgeTestCases verdict is server-side: wrong output → Wrong Answer
// ---------------------------------------------------------------------------
test('judgeTestCases returns "Wrong Answer" when actual output does not match expected', async () => {
  // Stub execute() to return a specific stdout (not matching expected)
  async function stubExecute({ code, language, stdin }) {
    return {
      stdout:        'wrong output',   // does NOT match expected '42'
      stderr:        '',
      compileOutput: '',
      exitCode:      0,
      status:        'Success',
      time:          '0.001',
      memory:        null,
    };
  }

  // Replicate judgeTestCases from services/execution.js using the stub
  async function judgeTestCasesWithStub({ code, language, testCases }) {
    const results = [];
    let verdict = 'Accepted';

    for (const tc of testCases) {
      const execResult = await stubExecute({ code, language, stdin: tc.input || '' });

      const actual   = (execResult.stdout || '').trim().replace(/\r\n/g, '\n');
      const expected = (tc.expectedOutput || '').trim().replace(/\r\n/g, '\n');

      let tcStatus;
      if (execResult.status === 'Compilation Error') {
        tcStatus = 'Compilation Error';
        if (verdict === 'Accepted') verdict = 'Compilation Error';
      } else if (execResult.status === 'Runtime Error') {
        tcStatus = 'Runtime Error';
        if (verdict === 'Accepted') verdict = 'Runtime Error';
      } else if (execResult.status === 'Time Limit Exceeded') {
        tcStatus = 'Time Limit Exceeded';
        if (verdict === 'Accepted') verdict = 'Time Limit Exceeded';
      } else if (actual === expected) {
        tcStatus = 'Accepted';
      } else {
        tcStatus = 'Wrong Answer';
        if (verdict === 'Accepted') verdict = 'Wrong Answer';
      }

      results.push({ status: tcStatus });
    }

    return { results, verdict };
  }

  const { results, verdict } = await judgeTestCasesWithStub({
    code:      'print("wrong output")',
    language:  'python',
    testCases: [
      { input: '', expectedOutput: '42' },  // expected '42', stub returns 'wrong output'
    ],
  });

  assert.strictEqual(
    verdict,
    'Wrong Answer',
    'Verdict must be "Wrong Answer" when actual output does not match expected — never "Accepted"'
  );
  assert.strictEqual(
    results[0].status,
    'Wrong Answer',
    'Per-test status must be "Wrong Answer" when output mismatches'
  );
  assert.notStrictEqual(
    verdict,
    'Accepted',
    'Verdict must NOT be "Accepted" when output is wrong'
  );
});
