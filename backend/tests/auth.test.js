const { test, before, after } = require('node:test');
const assert = require('node:assert');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';

const app = require('../src/server');
const pool = require('../src/config/database');
const initDb = require('../src/scripts/initDb');

const email = `test-${Date.now()}@example.com`;
const password = 'Password123';
let server;
let baseUrl;
let token;

async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

before(async () => {
  await initDb();
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('database connection works', async () => {
  const { status } = await api('/api/db-test');
  assert.strictEqual(status, 200);
});

test('registers a new user', async () => {
  const { status, data } = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Test User', email, password },
  });
  assert.strictEqual(status, 201);
  assert.ok(data.token);
  assert.strictEqual(data.user.role, 'student');
  assert.strictEqual(data.user.password_hash, undefined);
});

test('rejects admin role on public registration', async () => {
  const { status } = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Bad Admin', email: 'bad-admin@example.com', password, role: 'admin' },
  });
  assert.strictEqual(status, 400);
});

test('rejects duplicate registration', async () => {
  const { status } = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Test User', email, password },
  });
  assert.strictEqual(status, 409);
});

test('logs in with correct credentials', async () => {
  const { status, data } = await api('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  assert.strictEqual(status, 200);
  assert.ok(data.token);
  assert.strictEqual(data.user.password_hash, undefined);
  token = data.token;
});

test('rejects invalid password', async () => {
  const { status } = await api('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'WrongPassword1' },
  });
  assert.strictEqual(status, 401);
});

test('rejects nonexistent user', async () => {
  const { status, data } = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'nobody@example.com', password },
  });
  assert.strictEqual(status, 401);
  assert.strictEqual(data.message, 'Invalid email or password');
});

test('GET /me returns the user with a valid token', async () => {
  const { status, data } = await api('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(status, 200);
  assert.strictEqual(data.user.email, email);
  assert.strictEqual(data.user.password_hash, undefined);
});

test('GET /me rejects missing token', async () => {
  const { status } = await api('/api/auth/me');
  assert.strictEqual(status, 401);
});

test('GET /me rejects invalid JWT', async () => {
  const { status } = await api('/api/auth/me', {
    headers: { Authorization: 'Bearer not.a.valid.token' },
  });
  assert.strictEqual(status, 401);
});
