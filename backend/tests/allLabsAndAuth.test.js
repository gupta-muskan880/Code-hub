/**
 * Integration tests for:
 * - Isolated SQLite worker sandbox (all 8 SQL problems pass public+hidden; writes/DDL blocked)
 * - CS Fundamentals & Aptitude Labs (answer keys never leaked pre-submit; accurate server scoring)
 * - Career Hub (admin-only HTTPS internships; 8-stage Kanban ownership + history)
 * - Contests gating (rated contests & battles honestly disabled until provider live)
 * - Extended Auth (email verify, anti-enum forgot/reset password, OAuth 503 + state check)
 * - Execution provider status endpoint (no leaked keys)
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexqode-labs-'));
const tempDbPath = path.join(tempDir, 'test_db.json');
process.env.LOCAL_DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'labs_test_jwt_secret_key_at_least_32_characters_long_2026';

fs.writeFileSync(
  tempDbPath,
  JSON.stringify(
    {
      users: [],
      problems: [],
      userData: {},
      submissions: [],
      messages: [],
      messageReports: [],
      codingProfiles: [],
      codingSnapshots: [],
      judgeIssues: [],
      mistakeRecords: [],
      analysisJobs: [],
      revisionItems: [],
      revisionAttempts: [],
      studyPlans: [],
      studyTasks: [],
      sqlSubmissions: [],
      quizAttempts: [],
      internships: [],
      applications: [],
      contests: [],
    },
    null,
    2
  )
);

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { app } = require('../index');
const { SQL_PROBLEMS } = require('../data/sqlProblems');
const { CS_QUESTIONS, APTITUDE_QUESTIONS } = require('../data/labsData');
const { validateUserSql, executeSqlInSandbox } = require('../services/sqlSandbox');
const { getAuthoritativeTestCases, resetHiddenTestsCache } = require('../services/hiddenTestLoader');

test.after(() => {
  try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
});

function makeToken(id, username, role = 'user') {
  return jwt.sign({ id, email: `${username}@nq.test`, role, username }, process.env.JWT_SECRET, {
    expiresIn: '1h',
    algorithm: 'HS256',
  });
}

test('SQL sandbox blocks writes, DDL, ATTACH, PRAGMA, and multi-statements', async () => {
  for (const bad of [
    'DROP TABLE employees',
    'DELETE FROM employees',
    'INSERT INTO employees VALUES (1, "x", "y", 1)',
    'ATTACH DATABASE "/etc/passwd" AS p',
    'PRAGMA table_info(employees)',
    'SELECT 1; SELECT 2',
  ]) {
    assert.ok(validateUserSql(bad), `expected block for: ${bad}`);
    const res = await executeSqlInSandbox('CREATE TABLE employees(id INT);', bad);
    assert.equal(res.ok, false);
    assert.equal(res.blocked, true);
  }
});

test('all 50 SQL problems pass public and hidden datasets via isolated worker', async () => {
  const agent = request(app);
  const token = makeToken('sql_user_1', 'sqluser');

  const list = await agent.get('/api/sql/problems');
  assert.equal(list.status, 200);
  assert.equal(list.body.total, 50);
  assert.equal(list.body.total, SQL_PROBLEMS.length);
  assert.ok(!JSON.stringify(list.body).includes('referenceSql'), 'referenceSql must never leak');
  assert.ok(!JSON.stringify(list.body).includes('setupSql'), 'setupSql must never leak');

  for (const p of SQL_PROBLEMS) {
    const sub = await agent
      .post('/api/sql/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ problemId: p.id, query: p.referenceSql });
    assert.equal(sub.status, 200, `${p.id} submit HTTP failed`);
    assert.equal(sub.body.status, 'Accepted', `${p.id} reference query should be Accepted, got ${JSON.stringify(sub.body)}`);
    assert.equal(sub.body.testsPassed, p.datasets.length);
  }

  const wrong = await agent
    .post('/api/sql/submit')
    .set('Authorization', `Bearer ${token}`)
    .send({ problemId: 'sql-001', query: 'SELECT name, salary FROM employees LIMIT 0' });
  assert.equal(wrong.body.status, 'Wrong Answer');
});

test('CS Fundamentals (165, 10 modules) and Aptitude Labs (150) hide answer keys and score server-side', async () => {
  const agent = request(app);
  const token = makeToken('lab_user_1', 'labuser');

  const cs = await agent.get('/api/labs/cs/questions');
  assert.equal(cs.status, 200);
  assert.equal(cs.body.total, 165);
  assert.ok(!JSON.stringify(cs.body).includes('correctIndex'), 'CS answer key leaked');
  assert.ok(!JSON.stringify(cs.body).includes('explanation'), 'CS explanation leaked');

  const apt = await agent.get('/api/labs/aptitude/questions');
  assert.equal(apt.status, 200);
  assert.equal(apt.body.total, 150);
  assert.ok(!JSON.stringify(apt.body).includes('correctIndex'), 'Aptitude answer key leaked');

  const cs0 = CS_QUESTIONS[0];
  const cs1 = CS_QUESTIONS[1];
  const csRes = await agent
    .post('/api/labs/cs/submit')
    .set('Authorization', `Bearer ${token}`)
    .send({ answers: { [cs0.id]: cs0.correctIndex, [cs1.id]: (cs1.correctIndex + 1) % 4 } });
  assert.equal(csRes.status, 200);
  assert.equal(csRes.body.score, 1);
  assert.equal(csRes.body.total, 2);

  const a0 = APTITUDE_QUESTIONS[0];
  const a1 = APTITUDE_QUESTIONS[1];
  const a2 = APTITUDE_QUESTIONS[2];
  const aptRes = await agent
    .post('/api/labs/aptitude/submit')
    .set('Authorization', `Bearer ${token}`)
    .send({ answers: { [a0.id]: a0.correctIndex, [a1.id]: a1.correctIndex, [a2.id]: a2.correctIndex } });
  assert.equal(aptRes.status, 200);
  assert.equal(aptRes.body.score, 3);

  // Verify restricted external hidden test loader merges hidden tests safely
  const extPath = path.join(tempDir, 'hidden_ext.json');
  fs.writeFileSync(extPath, JSON.stringify({ 'nq-ext': [{ input: '9', expectedOutput: '81' }] }));
  process.env.HIDDEN_TESTS_PATH = extPath;
  resetHiddenTestsCache();
  const merged = getAuthoritativeTestCases({ canonicalProblemId: 'nq-ext', testCases: [{ input: '2', expectedOutput: '4', isHidden: false }] });
  assert.equal(merged.length, 2);
  assert.equal(merged[1].isHidden, true);
  delete process.env.HIDDEN_TESTS_PATH;
  resetHiddenTestsCache();
});

test('Career Hub enforces admin HTTPS internships and Kanban per-user ownership', async () => {
  const agent = request(app);
  const adminTok = makeToken('adm_1', 'admin', 'admin');
  const userA = makeToken('usr_a', 'userA');
  const userB = makeToken('usr_b', 'userB');

  assert.equal(
    (await agent.post('/api/career/internships').set('Authorization', `Bearer ${userA}`).send({ company: 'X', role: 'SWE', applyUrl: 'https://example.com' })).status,
    403
  );
  assert.equal(
    (await agent.post('/api/career/internships').set('Authorization', `Bearer ${adminTok}`).send({ company: 'X', role: 'SWE', applyUrl: 'http://insecure.example.com' })).status,
    400
  );
  const createdInt = await agent
    .post('/api/career/internships')
    .set('Authorization', `Bearer ${adminTok}`)
    .send({ company: 'Acme Labs', role: 'SWE Intern', applyUrl: 'https://careers.acme.example/intern' });
  assert.equal(createdInt.status, 201);

  const appA = await agent
    .post('/api/career/applications')
    .set('Authorization', `Bearer ${userA}`)
    .send({ company: 'Acme Labs', role: 'SWE Intern', stage: 'Saved' });
  assert.equal(appA.status, 201);
  const appId = appA.body.application._id;

  const moved = await agent
    .patch(`/api/career/applications/${appId}`)
    .set('Authorization', `Bearer ${userA}`)
    .send({ stage: 'Interview' });
  assert.equal(moved.status, 200);
  assert.equal(moved.body.application.history.length, 2);

  // User B cannot see or mutate User A's application
  assert.equal(
    (await agent.patch(`/api/career/applications/${appId}`).set('Authorization', `Bearer ${userB}`).send({ stage: 'Offer' })).status,
    404
  );
  const bList = await agent.get('/api/career/applications').set('Authorization', `Bearer ${userB}`);
  assert.equal(bList.body.applications.length, 0);
});

test('Contests gating, execution provider status, and extended auth (verify/reset/OAuth)', async () => {
  const agent = request(app);

  const contests = await agent.get('/api/contests');
  assert.equal(contests.status, 200);
  assert.equal(contests.body.ratedContestsEnabled, false);
  assert.equal(contests.body.battlesEnabled, false);

  const providers = await agent.get('/execute/providers');
  assert.equal(providers.status, 200);
  assert.equal(providers.body.isolationMode, 'external_sandbox_only');
  assert.ok(!JSON.stringify(providers.body).includes('JUDGE0_API_KEY'));

  const oauthStatus = await agent.get('/auth/providers');
  assert.equal(oauthStatus.status, 200);
  assert.equal(typeof oauthStatus.body.email.configured, 'boolean');

  const gOauth = await agent.get('/auth/oauth/google');
  assert.equal(gOauth.status, 503); // honest when credentials unset

  const badCallback = await agent.get('/auth/oauth/google/callback?state=invalid');
  assert.equal(badCallback.status, 400);

  // Account-enumeration safe forgot-password + hashed one-time reset flow
  const signup = await agent.post('/signup').send({ username: 'resetu', email: 'resetu@nq.test', password: 'Password123' });
  assert.equal(signup.status, 201);

  const verReq = await agent.post('/auth/request-verification').set('Authorization', `Bearer ${signup.body.token}`);
  assert.equal(verReq.status, 200);
  assert.ok(verReq.body.devToken);
  const verDone = await agent.get(`/auth/verify-email/${verReq.body.devToken}`);
  assert.equal(verDone.status, 200);
  assert.equal(verDone.body.verified, true);

  const forgotMissing = await agent.post('/auth/forgot-password').send({ email: 'nobody@nq.test' });
  const forgotReal = await agent.post('/auth/forgot-password').send({ email: 'resetu@nq.test' });
  assert.equal(forgotMissing.status, 200);
  assert.equal(forgotReal.status, 200);
  assert.equal(forgotMissing.body.message, forgotReal.body.message);

  const resetRes = await agent.post('/auth/reset-password').send({
    token: forgotReal.body.devToken,
    newPassword: 'NewPassword789',
  });
  assert.equal(resetRes.status, 200);

  // Token cannot be reused
  const reuse = await agent.post('/auth/reset-password').send({
    token: forgotReal.body.devToken,
    newPassword: 'OtherPassword789',
  });
  assert.equal(reuse.status, 400);

  const loginNew = await agent.post('/login').send({ email: 'resetu@nq.test', password: 'NewPassword789' });
  assert.equal(loginNew.status, 200);
});
