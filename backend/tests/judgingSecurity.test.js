/**
 * Security & validation regression tests for Task 02 execution endpoints
 * (runs in its own process so executeLimiter stays at production settings).
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexqode-judge-sec-'));
const tempDbPath = path.join(tempDir, 'test_db.json');
process.env.LOCAL_DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_only_jwt_secret_key_for_judging_sec_2026';

fs.writeFileSync(
  tempDbPath,
  JSON.stringify(
    {
      users: [],
      problems: [
        {
          _id: 'prob_mixed',
          title: 'Mixed Tests Sum',
          difficulty: 'Easy',
          description: 'Add two integers.',
          tags: ['Math'],
          source: 'Original',
          testCases: [
            { input: '1 2', expectedOutput: '3', isHidden: false },
            { input: '7 8', expectedOutput: '15', isHidden: true },
          ],
        },
      ],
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
const jwt = require('jsonwebtoken');
const { app } = require('../index');
const db = require('../db');
const executionService = require('../services/executionService');
const { VERDICTS, sanitizeCaseResultForClient } = require('../utils/judging');

test.after(() => {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch (_) {}
});

function makeToken(id, username, role = 'user') {
  return jwt.sign({ id, email: `${username}@nq.test`, role, username }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
}

test('security: unsupported/missing language, unauth submit, oversized input, ownership, legacy endpoints, Task 01 guard', async () => {
  const agent = request(app);
  const tokenA = makeToken('user_sec_a', 'secA');
  const tokenB = makeToken('user_sec_b', 'secB');

  // Unauthenticated submit rejected
  assert.equal(
    (await agent.post('/execute/submit').send({ code: '1', language: 'js', problemId: 'prob_mixed' })).status,
    401
  );

  // Missing or unsupported languages rejected explicitly across all execution endpoints
  for (const ep of ['/execute/run', '/execute/submit', '/api/execute']) {
    const rMissing = await agent
      .post(ep)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ code: 'print(1)', problemId: 'prob_mixed' });
    assert.equal(rMissing.status, 400, `${ep} should reject missing language`);
    const rBad = await agent
      .post(ep)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ code: 'print(1)', language: 'brainfuck', problemId: 'prob_mixed' });
    assert.equal(rBad.status, 400, `${ep} should reject unsupported language`);
  }

  // Oversized code and stdin rejected
  const bigCode = 'a'.repeat(55000);
  assert.equal(
    (
      await agent
        .post('/execute/submit')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ code: bigCode, language: 'js', problemId: 'prob_mixed' })
    ).status,
    413
  );
  const bigStdin = 'x'.repeat(40000);
  assert.equal(
    (
      await agent
        .post('/api/execute')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ code: 'console.log(1)', language: 'js', stdin: bigStdin })
    ).status,
    413
  );

  // Legacy client-controlled submission/solve endpoints remain disabled
  assert.equal(
    (
      await agent
        .post('/api/submission')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ problemId: 'prob_mixed', status: 'Accepted' })
    ).status,
    403
  );
  assert.equal(
    (await agent.post('/user/solve/prob_mixed').set('Authorization', `Bearer ${tokenA}`)).status,
    403
  );

  // Submission ownership isolation
  const orig = executionService.runCode;
  executionService.runCode = async () => ({ status: 'Executed', statusId: 3, stdout: '0', stderr: '' });
  try {
    await agent
      .post('/execute/submit')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ code: 'userA_secret_code', language: 'js', problemId: 'prob_mixed' });
  } finally {
    executionService.runCode = orig;
  }
  const bSubs = await agent
    .get('/api/submissions/problem/prob_mixed')
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(bSubs.status, 200);
  assert.ok(!JSON.stringify(bSubs.body).includes('userA_secret_code'));

  // Hidden test case sanitization helper unit check
  const hiddenClient = sanitizeCaseResultForClient({
    isHidden: true,
    input: 'IN',
    expected: 'EXP',
    actual: 'ACT',
    stderr: 'ERR',
    passed: false,
    status: VERDICTS.WRONG_ANSWER,
  });
  assert.deepEqual(Object.keys(hiddenClient).sort(), ['isHidden', 'memory', 'passed', 'status', 'time']);

  // Task 01 preserved: valid signup creates role='user', signup with role='admin' is rejected
  const validSignup = await agent.post('/signup').send({
    username: `ok_${Date.now() % 100000}`,
    email: `ok_${Date.now()}@nq.test`,
    password: 'Password123',
  });
  assert.equal(validSignup.status, 201);
  assert.equal(validSignup.body.user.role, 'user');

  const esc = await agent.post('/signup').send({
    username: `esc_${Date.now() % 100000}`,
    email: `esc_${Date.now()}@nq.test`,
    password: 'Password123',
    role: 'admin',
  });
  assert.equal(esc.status, 400);

  // Verify temp DB used (not backend/local_db.json)
  assert.equal(db.isDBConnected(), false);
});
