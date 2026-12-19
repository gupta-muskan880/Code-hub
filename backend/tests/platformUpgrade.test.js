/**
 * Regression & integration tests for NexQode platform upgrade:
 * - Auth lifecycle: Zod v4 validation, rotating refresh cookie, JTI logout revocation, change password
 * - Security headers (CSP, X-Request-Id), /health, /ready, /api/v1 adapters
 * - Discussions: edit ownership & abuse reporting
 * - Admin routes: authz, overview, prevent self-role modification
 * - Learning Hub: Mistake Intelligence, Smart Revision (1/3/7/15/30d), Study Planner (locked/done preservation), Readiness
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexqode-upgrade-'));
const tempDbPath = path.join(tempDir, 'test_db.json');
process.env.LOCAL_DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'upgrade_test_jwt_secret_key_at_least_32_chars_long_2026';

fs.writeFileSync(
  tempDbPath,
  JSON.stringify(
    {
      users: [],
      problems: [
        {
          _id: 'prob_1',
          title: 'Two Sum',
          difficulty: 'Easy',
          description: 'Find two numbers.',
          tags: ['Array'],
          testCases: [
            { input: '2 7 11 15\n9', expectedOutput: '0 1', isHidden: false },
            { input: '3 3\n6', expectedOutput: '0 1', isHidden: true },
          ],
        },
      ],
      userData: {
        user_learn_a: {
          userId: 'user_learn_a',
          bookmarks: [],
          notes: [],
          solvedProblems: ['prob_1'],
          easyCount: 1,
          mediumCount: 0,
          hardCount: 0,
          badges: [],
          streak: 3,
          lastSolvedDate: new Date().toISOString(),
        },
      },
      submissions: [
        {
          _id: 'sub_fail_1',
          userId: 'user_learn_a',
          problemId: 'prob_1',
          problemTitle: 'Two Sum',
          code: 'print(1)',
          language: 'Python',
          status: 'Time Limit Exceeded',
          testsPassed: 1,
          totalTests: 2,
          createdAt: new Date().toISOString(),
        },
      ],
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
    },
    null,
    2
  )
);

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { app } = require('../index');
const { computeNextRevision, REVISION_INTERVALS } = require('../services/learningService');

test.after(() => {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch (_) {}
});

function makeToken(id, username, role = 'user') {
  return jwt.sign({ id, email: `${username}@nq.test`, role, username }, process.env.JWT_SECRET, {
    expiresIn: '1h',
    algorithm: 'HS256',
  });
}

test('health, readiness, X-Request-Id, CSP header, and /api/v1 adapter work properly', async () => {
  const agent = request(app);
  const h = await agent.get('/health');
  assert.equal(h.status, 200);
  assert.ok(h.headers['x-request-id'], 'X-Request-Id header must be set');
  assert.ok(h.headers['content-security-policy'], 'CSP header must be enabled');

  const ready = await agent.get('/ready');
  assert.equal(ready.status, 200);
  assert.equal(ready.body.ready, true);

  const v1Prob = await agent.get('/api/v1/problems/prob_1');
  assert.equal(v1Prob.status, 200);
  assert.equal(v1Prob.body.title, 'Two Sum');
  assert.equal(v1Prob.body.testCases.length, 1); // hidden stripped
});

test('Zod v4 validation rejects invalid signup/login cleanly with 400 (never 500)', async () => {
  const agent = request(app);
  const badEmail = await agent.post('/signup').send({ username: 'validuser', email: 'not-an-email', password: 'Password123' });
  assert.equal(badEmail.status, 400);
  assert.equal(badEmail.body.success, false);
  assert.ok(Array.isArray(badEmail.body.errors) && badEmail.body.errors.length > 0);

  const badPass = await agent.post('/signup').send({ username: 'validuser', email: 'v@nq.test', password: 'short' });
  assert.equal(badPass.status, 400);

  const extraRole = await agent.post('/signup').send({ username: 'validuser', email: 'v@nq.test', password: 'Password123', role: 'admin' });
  assert.equal(extraRole.status, 400);

  const emptyLogin = await agent.post('/login').send({});
  assert.equal(emptyLogin.status, 400);
});

test('auth cookie refresh rotation, logout JTI revocation, and password change', async () => {
  const agent = request.agent(app);
  const signup = await agent.post('/signup').send({
    username: 'authcycle',
    email: 'authcycle@nq.test',
    password: 'Password123',
  });
  assert.equal(signup.status, 201);
  assert.equal(signup.body.user.role, 'user');
  const token1 = signup.body.token;
  assert.ok(signup.headers['set-cookie'], 'refresh cookie should be issued');

  // Refresh rotates cookie and returns a new access token
  const refresh = await agent.post('/auth/refresh');
  assert.equal(refresh.status, 200);
  assert.ok(refresh.body.token && refresh.body.token !== token1);
  const token2 = refresh.body.token;

  // Change password works and invalidates refresh session
  const chg = await agent
    .post('/auth/change-password')
    .set('Authorization', `Bearer ${token2}`)
    .send({ currentPassword: 'Password123', newPassword: 'NewPassword456' });
  assert.equal(chg.status, 200);

  const refreshAfterPwd = await agent.post('/auth/refresh');
  assert.equal(refreshAfterPwd.status, 401);

  // Logout revokes active access token JTI immediately
  const logout = await agent.post('/logout').set('Authorization', `Bearer ${token2}`);
  assert.equal(logout.status, 200);

  const meRevoked = await agent.get('/me').set('Authorization', `Bearer ${token2}`);
  assert.equal(meRevoked.status, 401);
});

test('discussion edit ownership, abuse reporting, and admin protection', async () => {
  const agent = request(app);
  const tokenA = makeToken('user_disc_a', 'discA', 'user');
  const tokenB = makeToken('user_disc_b', 'discB', 'user');
  const adminToken = makeToken('user_admin_x', 'adminX', 'admin');

  const created = await agent
    .post('/api/message')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ problemId: 'prob_1', text: 'Original insight' });
  assert.equal(created.status, 201);
  const msgId = created.body._id;

  // Non-owner cannot edit
  const badEdit = await agent
    .patch(`/api/message/${msgId}`)
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ text: 'Hacked' });
  assert.equal(badEdit.status, 403);

  // Owner can edit
  const okEdit = await agent
    .patch(`/api/message/${msgId}`)
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ text: 'Updated insight' });
  assert.equal(okEdit.status, 200);
  assert.equal(okEdit.body.text, 'Updated insight');

  // Another user can report the message
  const rep = await agent
    .post(`/api/message/${msgId}/report`)
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ reason: 'spam' });
  assert.equal(rep.status, 201);

  // Admin endpoints enforce role and block self-role modification
  assert.equal((await agent.get('/api/admin/overview').set('Authorization', `Bearer ${tokenA}`)).status, 403);
  const ov = await agent.get('/api/admin/overview').set('Authorization', `Bearer ${adminToken}`);
  assert.equal(ov.status, 200);
  assert.equal(ov.body.openMessageReports, 1);

  const selfRole = await agent
    .patch('/api/admin/users/user_admin_x/role')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ role: 'user' });
  assert.equal(selfRole.status, 400);
});

test('Learning Hub: mistake scan, spaced repetition (1/3/7/15/30d), study planner locking, and readiness', async () => {
  // Unit verify interval progression
  assert.deepEqual(REVISION_INTERVALS, [1, 3, 7, 15, 30]);
  assert.equal(computeNextRevision(0, 'good').intervalDays, 3);
  assert.equal(computeNextRevision(2, 'again').intervalDays, 1);
  assert.equal(computeNextRevision(0, 'easy').intervalDays, 7);

  const agent = request(app);
  const tokenA = makeToken('user_learn_a', 'learnA');
  const tokenB = makeToken('user_learn_b', 'learnB');

  // Mistake scan classifies verified TLE deterministically with confirmed confidence
  const scan = await agent.post('/api/learning/mistakes/scan').set('Authorization', `Bearer ${tokenA}`);
  assert.equal(scan.status, 200);
  assert.equal(scan.body.createdCount, 1);
  assert.equal(scan.body.records[0].category, 'complexity_issue');
  assert.equal(scan.body.records[0].confidence, 'confirmed');
  const mistakeId = scan.body.records[0]._id;

  // Idempotent re-scan does not duplicate
  const rescan = await agent.post('/api/learning/mistakes/scan').set('Authorization', `Bearer ${tokenA}`);
  assert.equal(rescan.body.createdCount, 0);

  // Ownership check on mistake update/delete
  assert.equal(
    (await agent.patch(`/api/learning/mistakes/${mistakeId}`).set('Authorization', `Bearer ${tokenB}`).send({ reviewStatus: 'disputed' })).status,
    404
  );

  const upd = await agent
    .patch(`/api/learning/mistakes/${mistakeId}`)
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ reviewStatus: 'reviewed' });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.record.reviewStatus, 'reviewed');

  // Smart Revision creation + duplicate prevention + review progression
  const revCreate = await agent
    .post('/api/learning/revisions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ sourceType: 'dsa', referenceId: 'prob_1', title: 'Two Sum', topic: 'Array' });
  assert.equal(revCreate.status, 201);
  const revId = revCreate.body.item._id;

  const revDup = await agent
    .post('/api/learning/revisions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ sourceType: 'dsa', referenceId: 'prob_1', title: 'Two Sum', topic: 'Array' });
  assert.equal(revDup.status, 409);

  const revGood = await agent
    .post(`/api/learning/revisions/${revId}/review`)
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ rating: 'good' });
  assert.equal(revGood.status, 200);
  assert.equal(revGood.body.item.intervalDays, 3);

  // Study Plan generation, locking, and preservation on regeneration
  const gen1 = await agent
    .post('/api/learning/study-plan/generate')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ targetRole: 'SDE-1', dailyMinutes: 90, weakTopics: ['Graphs', 'DP'] });
  assert.equal(gen1.status, 200);
  const firstTaskId = gen1.body.plan.tasks[0].id;

  await agent
    .patch(`/api/learning/study-plan/tasks/${firstTaskId}`)
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ completed: true, locked: true });

  const gen2 = await agent
    .post('/api/learning/study-plan/generate')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ targetRole: 'SDE-1', dailyMinutes: 60, weakTopics: ['Trees'] });
  assert.equal(gen2.status, 200);
  const preserved = gen2.body.plan.tasks.find((t) => t.id === firstTaskId);
  assert.ok(preserved && preserved.completed === true && preserved.locked === true);

  // Placement readiness reflects real activity + honest disclaimer
  const readiness = await agent.get('/api/learning/readiness').set('Authorization', `Bearer ${tokenA}`);
  assert.equal(readiness.status, 200);
  assert.equal(readiness.body.breakdown.practice.solvedCount, 1);
  assert.equal(readiness.body.breakdown.studyPlan.completedTasks, 1);
  assert.match(readiness.body.disclaimer, /not a placement guarantee/i);
});
