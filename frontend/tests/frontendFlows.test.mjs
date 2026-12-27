import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROLE_IDS,
  normalizeRole,
  isAdminRole,
  getRoleConfig,
  canAccessRoute,
  canEditDepartmentData,
  inferDemoRoleFromEmail,
} from '../src/lib/roles.js';
import { formatNumber, formatINR, formatDate } from '../src/lib/format.js';
import { createChatSession, deriveSessionTitle } from '../src/lib/aiChatStorage.js';

test('RBAC role normalization and admin checks', () => {
  assert.equal(normalizeRole('admin'), ROLE_IDS.MAIN_ADMIN);
  assert.equal(normalizeRole('electricity_admin'), ROLE_IDS.ELECTRICITY_ADMIN);
  assert.equal(normalizeRole('water_admin'), ROLE_IDS.WATER_ADMIN);
  assert.equal(normalizeRole('waste_admin'), ROLE_IDS.WASTE_ADMIN);

  assert.equal(isAdminRole('main_admin'), true);
  assert.equal(isAdminRole('student'), false);
  assert.equal(canEditDepartmentData('main_admin'), true);
  assert.equal(canEditDepartmentData('electricity_admin'), true);
  assert.equal(canEditDepartmentData('student'), false);
});

test('Route access permissions match role boundaries', () => {
  assert.equal(canAccessRoute('main_admin', '/'), true);
  assert.equal(canAccessRoute('main_admin', '/department-data'), true);
  assert.equal(canAccessRoute('electricity_admin', '/electricity'), true);
  assert.equal(canAccessRoute('electricity_admin', '/department-data'), true);
  assert.equal(canAccessRoute('electricity_admin', '/water'), false);
  assert.equal(canAccessRoute('water_admin', '/water'), true);
  assert.equal(canAccessRoute('water_admin', '/waste'), false);
  assert.equal(canAccessRoute('waste_admin', '/waste'), true);
  assert.equal(canAccessRoute('waste_admin', '/leaderboard'), true);
});

test('Role config includes updated admin names and department IDs', () => {
  assert.equal(getRoleConfig('main_admin').demoName, 'Piyush Raj');
  assert.equal(getRoleConfig('electricity_admin').demoName, 'Sanskar Thakur');
  assert.equal(inferDemoRoleFromEmail('water.admin@econexa.edu'), ROLE_IDS.WATER_ADMIN);
});

test('Formatting helpers render Indian locale numbers and INR currency', () => {
  assert.equal(formatNumber(10920), '10,920');
  assert.equal(formatNumber(3134.5, 1), '3,134.5');
  assert.match(formatINR(25072), /25,072/);
  assert.equal(formatDate(null), '—');
});

test('AI chat session helpers create valid session and trimmed title', () => {
  const session = createChatSession();
  assert.ok(session.id.startsWith('chat-'));
  assert.deepEqual(session.messages, []);
  assert.equal(deriveSessionTitle('  बिजली कितनी खर्च हुई?  '), 'बिजली कितनी खर्च हुई?');
  assert.equal(deriveSessionTitle(''), 'New conversation');
});
