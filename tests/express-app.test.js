// The Express app itself (server/app.js): routing, 404 and 405 replies, the
// outer body cap, forwarded host handling and the Vercel entry point.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { startApp } from './api-client.js';
import { validAnswers } from './educator-fixtures.js';

const ORIGIN = 'https://site.example';
let mongo, app;

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();
  process.env.MONGODB_DB = 'wgc-express-test';
  process.env.ADMIN_PASSWORD = 'express-test-password-1';
  await (await import('../lib/schema.js')).ensureSchema(await (await import('../lib/mongodb.js')).getDb());
  app = await startApp();
});

after(async () => {
  await app?.close();
  await (await import('../lib/mongodb.js')).closeClient();
  await mongo?.stop();
});

const send = (path, init = {}) => app.send(new Request(`${ORIGIN}${path}`, init));

test('api/index.js exports the Express app as its default handler', async () => {
  const handler = (await import('../api/index.js')).default;
  assert.equal(typeof handler, 'function');
  assert.equal(typeof handler.use, 'function');
});

test('every route answers through the app, and nothing reveals Express', async () => {
  for (const path of ['/api/datapoints', '/api/sources', '/api/outreach', '/api/submissions/educator']) {
    const res = await send(path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get('content-type'), /json/);
    assert.equal(res.headers.get('x-powered-by'), null);
  }
  assert.equal((await send('/api/datapoints/')).status, 200, 'trailing slash');
});

test('unknown paths get a JSON 404, wrong methods a 405 with Allow', async () => {
  const missing = await send('/api/nothing-here');
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Not found' });
  const wrong = await send('/api/datapoints', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(wrong.status, 405);
  assert.equal(wrong.headers.get('allow'), 'GET');
  const del = await send('/api/submissions/outreach', { method: 'DELETE' });
  assert.equal(del.status, 405);
  assert.equal(del.headers.get('allow'), 'POST');
});

test('bodies over the form limit get the route reply; bodies over the outer cap are cut off', async () => {
  const headers = { 'content-type': 'application/json', origin: ORIGIN, 'x-real-ip': '10.77.0.1' };
  const big = JSON.stringify({ ...validAnswers(), whatWorked: 'x'.repeat(25_000) });
  const formLimit = await send('/api/submissions/educator', { method: 'POST', headers, body: big });
  assert.equal(formLimit.status, 413);
  assert.deepEqual(await formLimit.json(), { error: 'Submission is too large' });
  const huge = await send('/api/submissions/educator', { method: 'POST', headers, body: 'x'.repeat(200_000) });
  assert.equal(huge.status, 413);
  assert.equal(huge.headers.get('cache-control'), 'no-store');
});

test('the forwarded public origin drives the same-origin check and the Secure cookie', async () => {
  const headers = { 'content-type': 'application/json', 'x-real-ip': '10.77.0.2' };
  const body = JSON.stringify({ password: 'express-test-password-1' });
  const cross = await send('/api/admin/login', { method: 'POST', headers: { ...headers, origin: 'https://evil.example' }, body });
  assert.equal(cross.status, 403);
  const ok = await send('/api/admin/login', { method: 'POST', headers: { ...headers, origin: ORIGIN }, body });
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie');
  for (const part of ['HttpOnly', 'SameSite=Strict', 'Secure', 'Path=/api/admin']) assert.ok(cookie.includes(part), part);
  const local = await app.send(new Request('http://localhost/api/admin/login', { method: 'POST', headers: { ...headers, origin: 'http://localhost' }, body }));
  assert.equal(local.status, 200);
  assert.ok(!local.headers.get('set-cookie').includes('Secure'), 'no Secure flag on http://localhost');
});

test('a client-supplied list of forwarded hosts is ignored, and the form redirect never names a host', async () => {
  const body = JSON.stringify({ password: 'express-test-password-1' });
  const headers = { 'content-type': 'application/json', 'x-real-ip': '10.77.0.9', origin: 'https://evil.example' };
  // Fetch can't set Host, so post straight to the app with a forged list.
  const res = await fetch(`http://127.0.0.1:${app.port}/api/admin/login`, {
    method: 'POST', body, headers: { ...headers, 'x-forwarded-host': 'evil.example, site.example', 'x-forwarded-proto': 'https' },
  });
  assert.equal(res.status, 403, 'the list falls back to the real Host, so the evil origin does not match');
  const form = await fetch(`http://127.0.0.1:${app.port}/api/submissions/outreach`, {
    method: 'POST', redirect: 'manual', body: 'programName=x',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-forwarded-host': 'evil.example', 'x-real-ip': '10.77.0.10' },
  });
  assert.equal(form.status, 303);
  assert.equal(form.headers.get('location'), '/outreach#submit-error');
});
