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

test('B1-3: apiClient only logs out on explicit invalid-token 401/403/invalid refresh, never on network errors or REFRESH_REPLAY_GRACE', () => {
  const apiClient = read('src/services/api/apiClient.js');
  assert.match(apiClient, /refreshStatus === 401 && refreshCode !== 'REFRESH_REPLAY_GRACE'/);
  assert.match(apiClient, /refreshError\?\.message === 'REFRESH_RESPONSE_INVALID'/);
  assert.match(apiClient, /setTokens/);
});

test('B1b-1: apiClient handles REFRESH_REPLAY_GRACE by waiting ~1s, re-reading SecureStore, and retrying once without logging out', () => {
  const apiClient = read('src/services/api/apiClient.js');
  assert.match(apiClient, /REFRESH_GRACE_RETRY_MS\s*=\s*1000/);
  assert.match(apiClient, /import\s*\{\s*loadSession\s*\}\s*from\s*'\.\.\/session\/sessionStore'/);
  assert.match(apiClient, /getRefreshErrorCode\(err\)\s*===\s*'REFRESH_REPLAY_GRACE'/);
  assert.match(apiClient, /setTimeout\(resolve,\s*REFRESH_GRACE_RETRY_MS\)/);
  assert.match(apiClient, /await loadSession\(\)\.catch\(\(\) => null\)/);
  assert.match(apiClient, /return await performRefreshRequest\(latestRefresh\)/);
  // Confirm logout is NOT called inside refreshAccessToken
  const refreshFn = apiClient.slice(apiClient.indexOf('export function refreshAccessToken()'), apiClient.indexOf('const isAuthEndpoint'));
  assert.doesNotMatch(refreshFn, /logout\(/);
});

test('B1b-1: 403 from a normal API call (non-refresh) never triggers refresh or logs the user out', () => {
  const apiClient = read('src/services/api/apiClient.js');
  const interceptor = apiClient.slice(apiClient.indexOf('apiClient.interceptors.response.use('));
  // Only status === 401 enters the refresh or logout branches
  assert.match(interceptor, /if\s*\(status === 401 && isAuthenticated && refreshToken/);
  assert.match(interceptor, /if\s*\(status === 401 && isAuthenticated && !refreshToken\)/);
  assert.doesNotMatch(interceptor, /if\s*\(status === 403/);
});

test('B1b-3: sessionStore wraps SecureStore ops in try/catch and never persists guests or logs tokens/phones', () => {
  const src = read('src/services/session/sessionStore.js');
  assert.match(src, /session\.customer\.isGuest/);
  assert.match(src, /if \(!customer \|\| customer\.isGuest\) return null/);
  assert.doesNotMatch(src, /console\.(log|info|warn|error)/);
  assert.equal((src.match(/try\s*\{/g) || []).length >= 4, true);
});
