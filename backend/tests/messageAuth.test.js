/**
 * Regression tests for the /api/message authorization fix.
 * Identity must come from the JWT only; cross-user deletion must be rejected.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app } = require('../index');

const PROBLEM_ID = 'prob_1';

async function signupUser(agent, email, username) {
  const res = await agent.post('/signup').send({ username, email, password: 'Test1234x' });
  if (res.status === 201 && res.body.token) return res.body.token;
  // Already exists — fall back to login.
  const login = await agent.post('/login').send({ email, password: 'Test1234x' });
  assert.ok(login.status === 200 && login.body.token, 'login should succeed');
  return login.body.token;
}

test('unauthenticated message create/delete is rejected', async () => {
  const agent = request(app);
  const post = await agent.post('/api/message').send({ problemId: PROBLEM_ID, text: 'hi' });
  assert.equal(post.status, 401);

  const del = await agent.delete('/api/message/msg_does_not_exist');
  assert.equal(del.status, 401);
});

test('client-supplied userId is ignored — identity derives from JWT', async () => {
  const agent = request(app);
  const token = await signupUser(agent, `msgauth_${Date.now()}@nq.dev`, `msgauth${Date.now() % 100000}`);
  const res = await agent
    .post('/api/message')
    .set('Authorization', `Bearer ${token}`)
    .send({ problemId: PROBLEM_ID, text: 'owned message', userId: 'spoofed', username: 'SpoofedName' });

  assert.equal(res.status, 201);
  assert.notEqual(res.body.userId, 'spoofed');
  assert.notEqual(res.body.username, 'SpoofedName');
  assert.ok(typeof res.body.userId === 'string' && res.body.userId.length > 0);
});

test('cross-user deletion is rejected and owner deletion succeeds', async () => {
  const agent = request(app);
  const stamp = Date.now();
  const tokenA = await signupUser(agent, `owner_${stamp}@nq.dev`, `owner${stamp % 100000}`);
  const tokenB = await signupUser(agent, `other_${stamp}@nq.dev`, `other${stamp % 100000}`);

  const create = await agent
    .post('/api/message')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ problemId: PROBLEM_ID, text: `owner-only ${stamp}` });
  assert.equal(create.status, 201);
  const messageId = create.body._id;

  const cross = await agent
    .delete(`/api/message/${messageId}`)
    .set('Authorization', `Bearer ${tokenB}`);
  assert.ok([403, 404].includes(cross.status), `cross-user delete must fail, got ${cross.status}`);

  const list = await agent.get(`/api/message/${PROBLEM_ID}`);
  assert.equal(list.status, 200);

  const own = await agent
    .delete(`/api/message/${messageId}`)
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(own.status, 200);
  assert.equal(own.body.success, true);

  const after = await agent.get(`/api/message/${PROBLEM_ID}`);
  assert.ok(!after.body.some(m => m._id === messageId), 'message must be gone after owner delete');
});
