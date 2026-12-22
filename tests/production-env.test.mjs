import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { validateProductionEnv } from '../src/config/validateProductionEnv.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts/tools/check-production-env.mjs');
const good = { appEnv: 'production', apiUrl: 'https://api.example.in/api/v1', useMocks: 'false' };

test('production env: a correct production environment passes', () => {
  assert.deepEqual(validateProductionEnv(good), { valid: true, skipped: false, errors: [] });
});

test('production env: a missing or plain-http API URL fails', () => {
  assert.equal(validateProductionEnv({ ...good, apiUrl: undefined }).valid, false);
  assert.equal(validateProductionEnv({ ...good, apiUrl: 'http://api.example.in' }).valid, false);
});

test('production env: mock mode on or unset fails', () => {
  assert.equal(validateProductionEnv({ ...good, useMocks: 'true' }).valid, false);
  assert.equal(validateProductionEnv({ ...good, useMocks: undefined }).valid, false);
});

test('production env: other environments are not checked', () => {
  assert.equal(validateProductionEnv({ appEnv: 'development' }).skipped, true);
});

function runScript(env) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('EXPO_PUBLIC_') && k !== 'EAS_BUILD_PROFILE'));
  return spawnSync(process.execPath, [script], { env: { ...clean, ...env }, encoding: 'utf8' });
}

test('EAS pre-install hook: stops a production build with a bad environment', () => {
  const res = runScript({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_APP_ENV: 'production', EXPO_PUBLIC_USE_MOCKS: 'false' });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /EXPO_PUBLIC_API_URL/);
});

test('EAS pre-install hook: passes a good production build and skips other profiles', () => {
  const ok = runScript({
    EAS_BUILD_PROFILE: 'production',
    EXPO_PUBLIC_APP_ENV: 'production',
    EXPO_PUBLIC_API_URL: 'https://api.example.in/api/v1',
    EXPO_PUBLIC_USE_MOCKS: 'false',
  });
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(runScript({ EAS_BUILD_PROFILE: 'preview' }).status, 0);
});

test('EAS pre-install hook: wired in package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['eas-build-pre-install'], 'node scripts/tools/check-production-env.mjs');
});

test('privacy manifest: every collected data type uses a valid Apple purpose', () => {
  const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
  const valid = new Set(['ThirdPartyAdvertising', 'DeveloperAdvertising', 'Analytics', 'ProductPersonalization', 'AppFunctionality', 'Other']
    .map((p) => `NSPrivacyCollectedDataTypePurpose${p}`));
  const types = app.expo.ios.privacyManifests.NSPrivacyCollectedDataTypes;
  for (const t of types) {
    for (const p of t.NSPrivacyCollectedDataTypePurposes) assert.ok(valid.has(p), `${t.NSPrivacyCollectedDataType}: ${p}`);
  }
  const names = types.map((t) => t.NSPrivacyCollectedDataType.replace('NSPrivacyCollectedDataType', ''));
  for (const needed of ['UserID', 'PaymentInfo', 'CustomerSupport', 'OtherUserContent']) assert.ok(names.includes(needed), needed);
});
