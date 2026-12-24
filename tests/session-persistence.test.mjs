import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('B1-1: sessionStore persists tokens and trimmed profile in SecureStore and does not purge on loadSession', () => {
  const src = read('src/services/session/sessionStore.js');
  assert.match(src, /SecureStore\.getItemAsync\(REFRESH_KEY\)/);
  assert.match(src, /SecureStore\.setItemAsync\(REFRESH_KEY/);
  assert.match(src, /SecureStore\.setItemAsync\(CUSTOMER_KEY/);
  assert.match(src, /SecureStore\.setItemAsync\(LAST_ACTIVE_KEY/);
  assert.match(src, /purgeLegacyKeyOnce/);
  assert.doesNotMatch(src, /await purgePersistedSession\(\)/);
});

test('B1-2: useCustomerStore.setCustomer preserves tokens when omitted (undefined) and clears on null', () => {
  const src = read('src/store/useCustomerStore.js');
  assert.match(src, /setCustomer:\s*\(customerData,\s*token\s*=\s*undefined,\s*refreshToken\s*=\s*undefined\)/);
  assert.match(src, /authToken:\s*token\s*===\s*undefined\s*\?\s*state\.authToken\s*:\s*token/);
  assert.match(src, /refreshToken:\s*refreshToken\s*===\s*undefined\s*\?\s*state\.refreshToken\s*:\s*refreshToken/);
});

test('B1-2 / Item 9: profile-edit preserves tokens and AuthSheet passes res.refreshToken', () => {
  const profileEdit = read('src/app/profile-edit.js');
  const authSheet = read('src/components/common/AuthSheet.js');
  assert.match(profileEdit, /setCustomer\(\{\s*\.\.\.customer,\s*\.\.\.fresh\s*\},\s*undefined,\s*undefined\)/);
  assert.match(authSheet, /setCustomer\(res\.customer,\s*res\.token,\s*res\.refreshToken\s*\|\|\s*null\)/);
  assert.match(authSheet, /setCustomer\(customerRecord,\s*authToken\s*\|\|\s*undefined,\s*undefined\)/);
});

test('B1-3: apiClient only logs out on explicit 401/403/invalid refresh, never on network errors', () => {
  const apiClient = read('src/services/api/apiClient.js');
  assert.match(apiClient, /refreshStatus === 401 \|\| refreshStatus === 403 \|\| refreshError\?\.message === 'REFRESH_RESPONSE_INVALID'/);
  assert.match(apiClient, /setTokens/);
});
