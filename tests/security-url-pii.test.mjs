import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  setPendingAuth,
  getPendingAuth,
  clearPendingAuth,
  sanitizeInternalRedirect,
} from '../src/services/session/pendingAuthStore.js';

const root = path.resolve(import.meta.dirname, '..');

test('security: login and register never pass PII in URL params', () => {
  const login = fs.readFileSync(path.join(root, 'src/app/login.js'), 'utf8');
  const register = fs.readFileSync(path.join(root, 'src/app/register.js'), 'utf8');
  const otp = fs.readFileSync(path.join(root, 'src/app/otp.js'), 'utf8');

  assert.match(login, /setPendingAuth\(/);
  assert.doesNotMatch(login, /pathname:\s*'\/otp'[\s\S]*params:/);

  assert.match(register, /setPendingAuth\(/);
  assert.doesNotMatch(register, /pathname:\s*'\/otp'[\s\S]*params:/);

  assert.match(otp, /getPendingAuth\(\)/);
  assert.doesNotMatch(otp, /params\.phone\b/);
  assert.match(otp, /window\.history\.replaceState/);
  assert.match(otp, /clearPendingAuth\(\)/);
});

test('security: pendingAuthStore holds transient state in memory and clears cleanly', () => {
  setPendingAuth({ phone: '9989087303', email: 'a@b.com', isNewUser: false });
  assert.equal(getPendingAuth().phone, '9989087303');
  assert.equal(getPendingAuth().isNewUser, false);
  clearPendingAuth();
  assert.equal(getPendingAuth(), null);
});

test('security: sanitizeInternalRedirect blocks open redirects', () => {
  assert.equal(sanitizeInternalRedirect('/cart'), '/cart');
  assert.equal(sanitizeInternalRedirect('/order-tracking?orderId=12'), '/order-tracking?orderId=12');
  assert.equal(sanitizeInternalRedirect('https://evil.com'), '/home');
  assert.equal(sanitizeInternalRedirect('//evil.com'), '/home');
  assert.equal(sanitizeInternalRedirect('/\\evil.com'), '/home');
  assert.equal(sanitizeInternalRedirect('javascript:alert(1)'), '/home');
  assert.equal(sanitizeInternalRedirect('/home\r\nSet-Cookie: x=1'), '/home');
});
