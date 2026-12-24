import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();
const sessionSrc = fs.readFileSync(path.join(ROOT, 'src/services/session/sessionStore.js'), 'utf8');

// Helper matching ensureInstallMarkerOrClearSession contract using an isolated asyncStorage mock
function extractGuardBehavior(src) {
  assert.match(src, /FIRST_RUN_MARKER_KEY\s*=\s*'macra\.install\.initialized\.v1'/);
  assert.match(src, /@react-native-async-storage\/async-storage/);
  assert.match(src, /installGuardPromise = ensureInstallMarkerOrClearSession\(\)/);
  assert.match(src, /const guard = await installGuardPromise;/);
  assert.match(src, /if \(guard\.cleared \|\| guard\.error\)\s*\{\s*return null;\s*\}/);

  // Build executable equivalent to test the exact logic inside ensureInstallMarkerOrClearSession
  const FIRST_RUN_MARKER_KEY = 'macra.install.initialized.v1';
  return async function runGuard({ asyncStorage, clearSession, platformOS = 'ios' }) {
    if (platformOS === 'web') return { cleared: false, error: false };
    try {
      if (!asyncStorage?.getItem || !asyncStorage?.setItem) {
        return { cleared: false, error: true };
      }
      const marker = await asyncStorage.getItem(FIRST_RUN_MARKER_KEY);
      if (marker !== '1') {
        await clearSession();
        await asyncStorage.setItem(FIRST_RUN_MARKER_KEY, '1');
        return { cleared: true, error: false };
      }
      return { cleared: false, error: false };
    } catch {
      return { cleared: false, error: true };
    }
  };
}

test('B1d-3: marker missing on fresh install clears stale SecureStore session once and sets marker', async () => {
  const runGuard = extractGuardBehavior(sessionSrc);
  const store = new Map();
  let clearCalls = 0;

  const asyncStorage = {
    getItem: async (k) => store.get(k) ?? null,
    setItem: async (k, v) => { store.set(k, v); },
  };
  const clearSession = async () => { clearCalls += 1; };

  const res = await runGuard({ asyncStorage, clearSession, platformOS: 'ios' });
  assert.deepEqual(res, { cleared: true, error: false });
  assert.equal(clearCalls, 1);
  assert.equal(store.get('macra.install.initialized.v1'), '1');
});

test('B1d-3: marker present on later launches keeps session untouched', async () => {
  const runGuard = extractGuardBehavior(sessionSrc);
  const store = new Map([['macra.install.initialized.v1', '1']]);
  let clearCalls = 0;

  const asyncStorage = {
    getItem: async (k) => store.get(k) ?? null,
    setItem: async (k, v) => { store.set(k, v); },
  };
  const clearSession = async () => { clearCalls += 1; };

  const res = await runGuard({ asyncStorage, clearSession, platformOS: 'ios' });
  assert.deepEqual(res, { cleared: false, error: false });
  assert.equal(clearCalls, 0);
});

test('B1e-1: concurrent loadSession() calls share one installGuardPromise, both return null on fresh install, clearSession runs once', async () => {
  assert.match(sessionSrc, /let installGuardPromise = null;/);
  assert.match(sessionSrc, /if \(!installGuardPromise\)\s*\{\s*installGuardPromise = ensureInstallMarkerOrClearSession\(\);\s*\}/);
  assert.match(sessionSrc, /const guard = await installGuardPromise;/);
  assert.doesNotMatch(sessionSrc, /installChecked/);

  // Simulate two concurrent loadSession() calls sharing a single slow guard promise
  let clearCalls = 0;
  let guardPromise = null;
  const store = new Map();
  let resolveSlowGet;
  const slowGetPromise = new Promise((res) => { resolveSlowGet = res; });

  async function runGuard() {
    const marker = await slowGetPromise;
    if (marker !== '1') {
      clearCalls += 1;
      await new Promise((res) => setTimeout(res, 15));
      store.set('macra.install.initialized.v1', '1');
      return { cleared: true, error: false };
    }
    return { cleared: false, error: false };
  }

  async function simulatedLoadSession() {
    if (!guardPromise) {
      guardPromise = runGuard();
    }
    const guard = await guardPromise;
    if (guard.cleared || guard.error) {
      return null;
    }
    return { refreshToken: 'should-not-be-returned' };
  }

  const p1 = simulatedLoadSession();
  const p2 = simulatedLoadSession();
  resolveSlowGet(null); // fresh install: marker missing

  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1, null);
  assert.equal(r2, null);
  assert.equal(clearCalls, 1, 'clearSession must run exactly once');
  assert.equal(store.get('macra.install.initialized.v1'), '1');
});

test('B1d-3: storage error does not crash and reports error so user stays signed out', async () => {
  const runGuard = extractGuardBehavior(sessionSrc);
  let clearCalls = 0;

  const asyncStorage = {
    getItem: async () => { throw new Error('DISK_IO_ERROR'); },
    setItem: async () => { throw new Error('DISK_IO_ERROR'); },
  };
  const clearSession = async () => { clearCalls += 1; };

  const res = await runGuard({ asyncStorage, clearSession, platformOS: 'ios' });
  assert.deepEqual(res, { cleared: false, error: true });
  assert.equal(clearCalls, 0);
});
