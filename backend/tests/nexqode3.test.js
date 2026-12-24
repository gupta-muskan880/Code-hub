/**
 * NexQode 3.0 comprehensive test suite:
 * - C language support & SubmissionQueue concurrency/retry/overflow
 * - Output byte cap & SQL streaming sandbox
 * - Placement Assessment Simulator (key hiding, server grading, history)
 * - System Design Lab (11 topics + progress toggle)
 * - Curated Roadmaps (7 tracks + progress toggle)
 * - InterviewSession consent-gated transcript persistence & ownership
 * - Career Hub Resume Skill-Gap Analyzer (consent required, not stored)
 * - Extended Auth (sessions, reuse detection, logout-all, export, account delete)
 * - Admin RBAC console endpoints & environment validation
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexqode-v3-'));
const tempDbPath = path.join(tempDir, 'test_db.json');
process.env.LOCAL_DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'nexqode_v3_test_jwt_secret_key_at_least_32_characters_2026';

fs.writeFileSync(
  tempDbPath,
  JSON.stringify({
    users: [],
    problems: [],
    userData: {},
    submissions: [],
    messages: [],
    messageReports: [],
    judgeIssues: [],
    mistakeRecords: [],
    revisionItems: [],
    studyPlans: [],
    sqlSubmissions: [],
    quizAttempts: [],
    internships: [],
    applications: [],
    contests: [],
    assessmentAttempts: [],
    roadmapProgress: [],
    interviewSessions: [],
    authAuditLogs: [],
    learningActivities: [],
    notifications: [],
  })
);

const request = require('supertest');
const { app } = require('../index');
const { getLanguageConfig, SUPPORTED_LANGUAGE_IDS } = require('../utils/languages');
const { SubmissionQueue } = require('../services/submissionQueue');
const { capOutput, MAX_OUTPUT_BYTES } = require('../services/executionService');
const { validateEnvironment } = require('../config/env');

test.after(() => {
  try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
});

test('Phase 1: C language registry, SubmissionQueue retry/overflow, and output cap', async () => {
  assert.ok(SUPPORTED_LANGUAGE_IDS.includes('c'));
  const cCfg = getLanguageConfig('gcc');
  assert.equal(cCfg.id, 'c');
  assert.equal(cCfg.judge0Id, 50);

  // Output capping
  const huge = 'a'.repeat(MAX_OUTPUT_BYTES + 1000);
  const capped = capOutput(huge);
  assert.ok(capped.includes('output truncated'));
  assert.ok(Buffer.byteLength(capped, 'utf8') < Buffer.byteLength(huge, 'utf8'));

  // SubmissionQueue retry & concurrency
  let calls = 0;
  const q = new SubmissionQueue({ concurrency: 2, maxQueueSize: 2, maxRetries: 1, retryDelayMs: 10 });
  const res = await q.enqueue(async () => {
    calls++;
    if (calls === 1) {
      const err = new Error('transient');
      err.isInfrastructure = true;
      throw err;
    }
    return 'ok';
  });
  assert.equal(res, 'ok');
  assert.equal(calls, 2);
  assert.equal(q.getStatus().retried, 1);

  // Overflow rejection
  const qFull = new SubmissionQueue({ concurrency: 1, maxQueueSize: 1, maxRetries: 0 });
  const p1 = qFull.enqueue(() => new Promise((r) => setTimeout(() => r(1), 60)));
  const p2 = qFull.enqueue(() => Promise.resolve(2));
  await assert.rejects(() => qFull.enqueue(() => Promise.resolve(3)), /full/);
  await Promise.all([p1, p2]);
});

test('Phase 12–16: Assessments, System Design (11), Roadmaps (7), Interviews, Resume Analyzer', async () => {
  const agent = request(app);
  const signup = await agent.post('/signup').send({
    username: 'v3tester',
    email: 'v3tester@nq.test',
    password: 'Password123',
  });
  assert.equal(signup.status, 201);
  const token = signup.body.token;
  const auth = { Authorization: `Bearer ${token}` };

  // Placement Assessment Simulator
  const tpls = await agent.get('/api/assessments/templates');
  assert.equal(tpls.status, 200);
  assert.ok(tpls.body.templates.length >= 3);

  const started = await agent.post('/api/assessments/start').set(auth).send({ templateId: 'cs_sprint' });
  assert.equal(started.status, 201);
  const attempt = started.body.attempt;
  assert.equal(attempt.questions.length, 15);
  assert.ok(!JSON.stringify(attempt).includes('correctIndex'), 'answer key must not leak before submit');

  const submitted = await agent
    .post(`/api/assessments/${attempt._id}/submit`)
    .set(auth)
    .send({ answers: { [attempt.questions[0].questionId]: 0 } });
  assert.equal(submitted.status, 200);
  assert.equal(submitted.body.attempt.status, 'submitted');
  assert.ok(typeof submitted.body.attempt.percentage === 'number');

  const hist = await agent.get('/api/assessments/history/me').set(auth);
  assert.equal(hist.status, 200);
  assert.equal(hist.body.attempts.length, 1);

  // System Design Lab (11 topics)
  const sdTopics = await agent.get('/api/system-design/topics');
  assert.equal(sdTopics.status, 200);
  assert.equal(sdTopics.body.total, 11);
  const sdToggle = await agent.post('/api/system-design/progress/caching/toggle').set(auth);
  assert.equal(sdToggle.status, 200);
  assert.ok(sdToggle.body.completedTopics.includes('caching'));

  // Roadmaps (7 tracks)
  const rms = await agent.get('/api/roadmaps');
  assert.equal(rms.status, 200);
  assert.equal(rms.body.roadmaps.length, 7);
  const rmToggle = await agent.post('/api/roadmaps/swe_foundation/toggle').set(auth).send({ topic: 'Arrays' });
  assert.equal(rmToggle.status, 200);
  assert.ok(rmToggle.body.progress.completedTopics.includes('Arrays'));

  // InterviewSession consent-gated transcript
  const noConsent = await agent.post('/api/interviews').set(auth).send({
    role: 'Backend Developer',
    roundType: 'system_design',
    transcriptConsent: false,
    transcript: [{ role: 'user', content: 'private answer' }],
  });
  assert.equal(noConsent.status, 201);
  assert.equal(noConsent.body.session.transcript.length, 0);

  const withConsent = await agent.post('/api/interviews').set(auth).send({
    role: 'Backend Developer',
    roundType: 'dsa',
    transcriptConsent: true,
    transcript: [{ role: 'user', content: 'use a hash map' }],
  });
  assert.equal(withConsent.status, 201);
  assert.equal(withConsent.body.session.transcript.length, 1);

  // Career Hub Resume Skill-Gap Analyzer (consent required)
  const badResume = await agent.post('/api/career/resume-analyze').set(auth).send({
    resumeText: 'Built REST API with Node.js, React, SQL, and Docker.',
    consent: false,
  });
  assert.equal(badResume.status, 400);

  const goodResume = await agent.post('/api/career/resume-analyze').set(auth).send({
    resumeText: 'Built REST API with Node.js, React, SQL, MongoDB, Git, and Docker reducing latency by 35%.',
    targetRole: 'Full-Stack Developer',
    consent: true,
  });
  assert.equal(goodResume.status, 200);
  assert.equal(goodResume.body.stored, false);
  assert.ok(goodResume.body.extractedSkills.includes('Docker'));
  assert.ok(goodResume.body.extractedSkills.includes('SQL'));
});

test('Phase 4: Active sessions, refresh reuse detection, logout-all, data export, account delete', async () => {
  const agent = request.agent(app);
  const signup = await agent.post('/signup').send({
    username: 'secuser',
    email: 'secuser@nq.test',
    password: 'Password123',
  });
  assert.equal(signup.status, 201);
  const token = signup.body.token;
  const auth = { Authorization: `Bearer ${token}` };

  // Extract initial refresh cookie
  const firstCookie = (signup.headers['set-cookie'] || [])[0];
  assert.ok(firstCookie && firstCookie.includes('nq_refresh='));

  // Active sessions lists 1
  const sessRes = await agent.get('/auth/sessions').set(auth);
  assert.equal(sessRes.status, 200);
  assert.equal(sessRes.body.sessions.length, 1);

  // Rotate refresh token once
  const rotRes = await agent.post('/auth/refresh');
  assert.equal(rotRes.status, 200);
  assert.ok(rotRes.body.token);

  // Replay old refresh cookie -> reuse detection must invalidate entire family (401)!
  const replay = await request(app).post('/auth/refresh').set('Cookie', [firstCookie.split(';')[0]]);
  assert.equal(replay.status, 401);

  // Reuse detection ends the family, including access tokens issued from it.
  assert.equal((await agent.get('/auth/export').set(auth)).status, 401);
  const relogin = await agent.post('/login').send({ email: 'secuser@nq.test', password: 'Password123' });
  assert.equal(relogin.status, 200);
  auth.Authorization = `Bearer ${relogin.body.token}`;

  // Export user data
  const expRes = await agent.get('/auth/export').set(auth);
  assert.equal(expRes.status, 200);
  assert.equal(expRes.body.user.email, 'secuser@nq.test');
  assert.ok(!expRes.body.user.passwordHash);

  // Logout all
  const logoutAll = await agent.post('/auth/logout-all').set(auth);
  assert.equal(logoutAll.status, 200);

  // Logout-all also ends the access token used to call it; sign in again.
  const again = await agent.post('/login').send({ email: 'secuser@nq.test', password: 'Password123' });
  auth.Authorization = `Bearer ${again.body.token}`;

  // Concurrent refreshes with one cookie must not fork the session.
  const cookie = again.headers['set-cookie'][0].split(';')[0];
  const raced = await Promise.all([1, 2, 3].map(() => request(app).post('/auth/refresh').set('Cookie', cookie)));
  assert.ok(raced.filter((r) => r.status === 200).length <= 1);
  assert.equal((await agent.get('/auth/export').set(auth)).status, 401);
  const last = await agent.post('/login').send({ email: 'secuser@nq.test', password: 'Password123' });
  auth.Authorization = `Bearer ${last.body.token}`;

  // Account deletion requires valid password
  const badDel = await agent.delete('/auth/account').set(auth).send({ password: 'WrongPassword1' });
  assert.equal(badDel.status, 401);
  const okDel = await agent.delete('/auth/account').set(auth).send({ password: 'Password123' });
  assert.equal(okDel.status, 200);
  assert.equal(okDel.body.deleted, true);

  // Environment validator sanity check
  const env = validateEnvironment();
  assert.equal(typeof env.ok, 'boolean');
  assert.ok(env.configured);
});

test('Phase 20: Admin overview/health/audit routes strictly reject non-admins', async () => {
  const agent = request(app);
  const userSignup = await agent.post('/signup').send({
    username: 'regularuser',
    email: 'regular@nq.test',
    password: 'Password123',
  });
  const auth = { Authorization: `Bearer ${userSignup.body.token}` };
  assert.equal((await agent.get('/api/admin/overview').set(auth)).status, 403);
  assert.equal((await agent.get('/api/admin/health').set(auth)).status, 403);
  assert.equal((await agent.get('/api/admin/audit-logs').set(auth)).status, 403);
  assert.equal((await agent.get('/api/admin/overview')).status, 401);
});
