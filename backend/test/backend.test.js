import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, describe, it, mock } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';
import mysql from 'mysql2/promise';

import authRoutes from '../src/routes/authRoutes.js';
import electricityRoutes from '../src/routes/electricityRoutes.js';
import waterRoutes from '../src/routes/waterRoutes.js';
import wasteRoutes from '../src/routes/wasteRoutes.js';
import impactRoutes from '../src/routes/impactRoutes.js';
import actionRoutes from '../src/routes/actionRoutes.js';
import rankingRoutes from '../src/routes/rankingRoutes.js';
import departmentDataRoutes from '../src/routes/departmentDataRoutes.js';
import { seedStore } from '../src/data/seedStore.js';
import { initDb, isMySqlConnected } from '../src/config/db.js';
import { getDepartments } from '../src/services/trackingService.js';

const originalDatabaseEnv = {
  DB_HOST: process.env.DB_HOST,
  DB_PORT: process.env.DB_PORT,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD,
  DB_NAME: process.env.DB_NAME,
};
const originalUsers = [...seedStore.users];
const originalNextUserId = seedStore.nextIds.users;

const testRunId = randomUUID();
const testAccounts = {
  admin: {
    email: `admin-${testRunId}@example.invalid`,
    password: randomBytes(32).toString('hex'),
  },
  student: {
    email: `student-${testRunId}@example.invalid`,
    password: randomBytes(32).toString('hex'),
  },
};

let server;
let baseUrl;

async function request(path, { method = 'GET', body, token, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const payload = (() => {
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  })();
  return { status: response.status, body: payload };
}

async function loginAs(account) {
  const result = await request('/auth/login', {
    method: 'POST',
    body: { email: account.email, password: account.password },
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);
  return result.body.token;
}

describe('backend auth, routes, and database fallback', () => {
  before(async () => {
    // Keep the integration app on the documented in-memory fallback path.
    process.env.DB_HOST = '';
    assert.equal(await initDb(), false);
    assert.equal(isMySqlConnected(), false);

    for (const [role, account] of Object.entries(testAccounts)) {
      seedStore.users.push({
        id: seedStore.nextIds.users++,
        name: `Isolated ${role} test user`,
        email: account.email,
        password_hash: await bcrypt.hash(account.password, 10),
        role,
        department_id: 1,
      });
    }

    const app = express();
    app.use(express.json());
    app.set('io', { emit() {} });
    app.use('/api/auth', authRoutes);
    app.use('/api/electricity', electricityRoutes);
    app.use('/api/water', waterRoutes);
    app.use('/api/waste', wasteRoutes);
    app.use('/api/impact', impactRoutes);
    app.use('/api/actions', actionRoutes);
    app.use('/api/rankings', rankingRoutes);
    app.use('/api/department-data', departmentDataRoutes);

    server = createServer(app);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      });
    }

    seedStore.users.splice(0, seedStore.users.length, ...originalUsers);
    seedStore.nextIds.users = originalNextUserId;
    for (const [key, value] of Object.entries(originalDatabaseEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('logs in with an isolated seeded account and returns a token/user payload', async () => {
    const result = await request('/auth/login', {
      method: 'POST',
      body: testAccounts.admin,
    });

    assert.equal(result.status, 200);
    assert.equal(result.body.success, true);
    assert.equal(typeof result.body.token, 'string');
    assert.equal(result.body.user.email, testAccounts.admin.email);
    assert.equal(result.body.user.role, 'admin');
    assert.equal('password_hash' in result.body.user, false);
  });

  it('rejects invalid credentials without returning account details or a token', async () => {
    const result = await request('/auth/login', {
      method: 'POST',
      body: {
        email: testAccounts.admin.email,
        password: randomBytes(24).toString('hex'),
      },
    });

    assert.equal(result.status, 401);
    assert.deepEqual(result.body, { success: false, message: 'Invalid credentials' });
    assert.equal(JSON.stringify(result.body).includes(testAccounts.admin.password), false);
  });

  it('returns 400 when login fields are missing', async () => {
    const result = await request('/auth/login', {
      method: 'POST',
      body: { email: testAccounts.admin.email },
    });

    assert.equal(result.status, 400);
    assert.deepEqual(result.body, {
      success: false,
      message: 'Email and password are required',
    });
  });

  it('requires a valid Bearer token for /auth/me', async () => {
    const missing = await request('/auth/me');
    const invalid = await request('/auth/me', { token: 'not-a-valid-token' });
    const token = await loginAs(testAccounts.admin);
    const valid = await request('/auth/me', { token });

    assert.equal(missing.status, 401);
    assert.equal(invalid.status, 401);
    assert.equal(valid.status, 200);
    assert.equal(valid.body.user.email, testAccounts.admin.email);
  });

  it('enforces configured role restrictions on protected auth routes', async () => {
    const adminToken = await loginAs(testAccounts.admin);
    const studentToken = await loginAs(testAccounts.student);

    const allowedAdmin = await request('/auth/admin-only', { token: adminToken });
    const deniedAdmin = await request('/auth/admin-only', { token: studentToken });
    const deniedStaff = await request('/auth/staff-only', { token: studentToken });
    const deniedUserList = await request('/auth/users', { token: studentToken });

    assert.equal(allowedAdmin.status, 200);
    assert.equal(deniedAdmin.status, 403);
    assert.equal(deniedStaff.status, 403);
    assert.equal(deniedUserList.status, 403);
    assert.equal(deniedUserList.body.success, false);
  });

  it('rejects unauthenticated department-data access before reading records', async () => {
    const result = await request('/department-data');

    assert.equal(result.status, 401);
    assert.equal(result.body.success, false);
    assert.equal(result.body.message, 'Authorization token required');
  });

  it('serves electricity records from the in-memory fallback with the current response shape', async () => {
    const result = await request('/electricity');

    assert.equal(result.status, 200);
    assert.equal(result.body.success, true);
    assert.equal(typeof result.body.summary.total_kwh, 'number');
    assert.equal(typeof result.body.summary.alerts_count, 'number');
    assert.ok(Array.isArray(result.body.data));
  });

  it('returns route validation errors for invalid resource writes without mutating records', async () => {
    const electricity = await request('/electricity', { method: 'POST', body: {} });
    const water = await request('/water', { method: 'POST', body: {} });
    const waste = await request('/waste', { method: 'POST', body: {} });

    assert.equal(electricity.status, 400);
    assert.match(electricity.body.message, /room_number, month, and kwh_used are required/);
    assert.equal(water.status, 400);
    assert.equal(water.body.message, 'liters_consumed is required');
    assert.equal(waste.status, 400);
    assert.equal(waste.body.message, 'wet_waste_kg or dry_waste_kg is required');
  });

  it('returns fallback structures for water, waste, impact, and ranking reads', async () => {
    const [water, waste, impact, rankings] = await Promise.all([
      request('/water'),
      request('/waste'),
      request('/impact'),
      request('/rankings/leaderboard'),
    ]);

    for (const result of [water, waste, impact, rankings]) {
      assert.equal(result.status, 200);
      assert.equal(result.body.success, true);
    }
    assert.ok(Array.isArray(water.body.data));
    assert.ok(Array.isArray(waste.body.data));
    assert.ok(Array.isArray(impact.body.records));
    assert.ok(Array.isArray(rankings.body.data));
  });

  it('uses seeded departments when DB_HOST is unset', async () => {
    assert.equal(isMySqlConnected(), false);
    const departments = await getDepartments();

    assert.ok(Array.isArray(departments));
    assert.ok(departments.length > 0);
    assert.equal(departments[0].id, seedStore.departments[0].id);
  });

  it('handles a failed MySQL connection and does not log the configured password', async () => {
    const originalWarn = console.warn;
    const passwordSentinel = randomBytes(24).toString('hex');
    const warnings = [];
    process.env.DB_HOST = '127.0.0.1';
    process.env.DB_PORT = '1';
    process.env.DB_PASSWORD = passwordSentinel;
    console.warn = (...args) => warnings.push(args.map(String).join(' '));

    try {
      assert.equal(await initDb(), false);
      assert.equal(isMySqlConnected(), false);
      assert.equal(warnings.length > 0, true);
      assert.equal(warnings.join('\n').includes(passwordSentinel), false);
      assert.ok(Array.isArray(await getDepartments()));
    } finally {
      console.warn = originalWarn;
      process.env.DB_HOST = '';
      if (originalDatabaseEnv.DB_PORT === undefined) delete process.env.DB_PORT;
      else process.env.DB_PORT = originalDatabaseEnv.DB_PORT;
      if (originalDatabaseEnv.DB_PASSWORD === undefined) delete process.env.DB_PASSWORD;
      else process.env.DB_PASSWORD = originalDatabaseEnv.DB_PASSWORD;
    }
  });

  it('can explicitly reinitialize the pool and use MySQL after a prior connection failure', async () => {
    const recoveredDepartments = [{
      id: 91,
      name: 'Isolated recovered database department',
      code: 'TEST-RECOVERY',
      building: 'Test fixture',
    }];
    const fakeConnection = {
      async ping() {},
      async query() { return [[]]; },
      release() {},
    };
    const fakePool = {
      async getConnection() { return fakeConnection; },
      async query(sql) {
        assert.match(sql, /SELECT \* FROM departments/);
        return [recoveredDepartments];
      },
    };
    const createPoolMock = mock.method(mysql, 'createPool', () => fakePool);
    process.env.DB_HOST = 'isolated-test-db.invalid';

    try {
      assert.equal(await initDb(), true);
      assert.equal(isMySqlConnected(), true);
      assert.deepEqual(await getDepartments(), recoveredDepartments);
    } finally {
      createPoolMock.mock.restore();
      if (originalDatabaseEnv.DB_HOST === undefined) delete process.env.DB_HOST;
      else process.env.DB_HOST = originalDatabaseEnv.DB_HOST;
    }
  });
});
