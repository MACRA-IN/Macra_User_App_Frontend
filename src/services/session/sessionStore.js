/**
 * Customer session store — 30-day sliding persistence on native (expo-secure-store).
 *
 * - Native (iOS / Android): stores access token, refresh token, and a trimmed customer
 *   record in separate SecureStore keys to stay well below platform value size limits.
 *   Never purges the active session on cold start; only migrates/removes the old
 *   legacy key (`macra.customer.session.v1`) once.
 * - Web: in-memory only for this launch (session does not persist across hard reloads).
 */
import { Platform } from 'react-native';

const LEGACY_KEY = 'macra.customer.session.v1';
const ACCESS_KEY = 'macra.customer.access.v2';
const REFRESH_KEY = 'macra.customer.refresh.v2';
const CUSTOMER_KEY = 'macra.customer.profile.v2';
const LAST_ACTIVE_KEY = 'macra.customer.lastActive.v2';
const FIRST_RUN_MARKER_KEY = 'macra.install.initialized.v1';

let memorySession = null;
let legacyPurged = false;
let installGuardPromise = null;

let SecureStore = null;
let AsyncStorage = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line global-require
    SecureStore = require('expo-secure-store');
  } catch {
    SecureStore = null;
  }
  try {
    // eslint-disable-next-line global-require
    const asyncStorageMod = require('@react-native-async-storage/async-storage');
    AsyncStorage = asyncStorageMod?.default || asyncStorageMod;
  } catch {
    AsyncStorage = null;
  }
}

function webStorage() {
  try {
    return typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function trimCustomer(customer) {
  if (!customer || typeof customer !== 'object') return null;
  return {
    id: customer.id,
    name: customer.name || customer.displayName || '',
    displayName: customer.displayName || customer.name || '',
    firstName: customer.firstName || '',
    lastName: customer.lastName || '',
    phone: customer.phone || '',
    email: customer.email || '',
    gender: customer.gender || null,
    dateOfBirth: customer.dateOfBirth || null,
    avatarBadge: customer.avatarBadge || null,
    isGuest: false,
  };
}

async function purgeLegacyKeyOnce() {
  if (legacyPurged) return;
  legacyPurged = true;
  try {
    if (SecureStore?.deleteItemAsync) {
      await SecureStore.deleteItemAsync(LEGACY_KEY);
    } else {
      webStorage()?.removeItem(LEGACY_KEY);
    }
  } catch {
    // Ignore storage cleanup failures.
  }
}

/**
 * iOS Keychain (SecureStore) survives app uninstall, whereas AsyncStorage is wiped.
 * On first run of a fresh install, clear any leftover Keychain session once, then
 * persist a marker so subsequent launches keep the user signed in.
 * Harmless on Android. Any storage error leaves the user signed out without crashing.
 */
export async function ensureInstallMarkerOrClearSession(deps = null) {
  const storage = deps?.asyncStorage ?? AsyncStorage;
  const clearFn = deps?.clearSession ?? clearSession;
  const platformOS = deps?.platformOS ?? Platform.OS;

  if (platformOS === 'web') {
    return { cleared: false, error: false };
  }

  try {
    if (!storage?.getItem || !storage?.setItem) {
      memorySession = null;
      return { cleared: false, error: true };
    }
    const marker = await storage.getItem(FIRST_RUN_MARKER_KEY);
    if (marker !== '1') {
      await clearFn();
      await storage.setItem(FIRST_RUN_MARKER_KEY, '1');
      return { cleared: true, error: false };
    }
    return { cleared: false, error: false };
  } catch {
    memorySession = null;
    return { cleared: false, error: true };
  }
}

export async function loadSession() {
  await purgeLegacyKeyOnce();

  if (Platform.OS !== 'web') {
    if (!installGuardPromise) {
      installGuardPromise = ensureInstallMarkerOrClearSession();
    }
    const guard = await installGuardPromise;
    if (guard.cleared || guard.error) {
      return null;
    }
  }

  if (memorySession?.refreshToken && memorySession?.customer) {
    return memorySession;
  }

  // Native persistence via expo-secure-store
  if (Platform.OS !== 'web' && SecureStore?.getItemAsync) {
    try {
      const [refreshToken, accessToken, customerRaw, lastActiveRaw] = await Promise.all([
        SecureStore.getItemAsync(REFRESH_KEY),
        SecureStore.getItemAsync(ACCESS_KEY),
        SecureStore.getItemAsync(CUSTOMER_KEY),
        SecureStore.getItemAsync(LAST_ACTIVE_KEY),
      ]);
      if (!refreshToken || !customerRaw) return null;
      const customer = JSON.parse(customerRaw);
      if (!customer || customer.isGuest) return null;
      const lastActiveAt = Number(lastActiveRaw) || Date.now();
      memorySession = {
        customer,
        accessToken: accessToken || null,
        refreshToken,
        lastActiveAt,
      };
      return memorySession;
    } catch {
      return null;
    }
  }

  return null;
}

export async function saveSession(session) {
  if (!session || !session.customer || !session.refreshToken || session.customer.isGuest) {
    await clearSession();
    return;
  }

  const trimmed = trimCustomer(session.customer);
  const lastActiveAt = Number(session.lastActiveAt) || Date.now();

  memorySession = {
    customer: trimmed,
    accessToken: session.accessToken || null,
    refreshToken: session.refreshToken,
    lastActiveAt,
  };

  if (Platform.OS !== 'web' && SecureStore?.setItemAsync) {
    try {
      const ops = [
        SecureStore.setItemAsync(REFRESH_KEY, String(session.refreshToken)),
        SecureStore.setItemAsync(CUSTOMER_KEY, JSON.stringify(trimmed)),
        SecureStore.setItemAsync(LAST_ACTIVE_KEY, String(lastActiveAt)),
      ];
      if (session.accessToken) {
        ops.push(SecureStore.setItemAsync(ACCESS_KEY, String(session.accessToken)));
      } else {
        ops.push(SecureStore.deleteItemAsync(ACCESS_KEY));
      }
      await Promise.all(ops);
    } catch {
      // Never crash on storage quota/keychain errors; memory session remains active for this launch.
    }
  }
}

export async function clearSession() {
  memorySession = null;
  try {
    if (Platform.OS !== 'web' && SecureStore?.deleteItemAsync) {
      await Promise.all([
        SecureStore.deleteItemAsync(LEGACY_KEY),
        SecureStore.deleteItemAsync(ACCESS_KEY),
        SecureStore.deleteItemAsync(REFRESH_KEY),
        SecureStore.deleteItemAsync(CUSTOMER_KEY),
        SecureStore.deleteItemAsync(LAST_ACTIVE_KEY),
      ]);
    } else {
      webStorage()?.removeItem(LEGACY_KEY);
    }
  } catch {
    // Ignore cleanup errors.
  }
}

export const _internal = {
  ACCESS_KEY,
  REFRESH_KEY,
  CUSTOMER_KEY,
  LAST_ACTIVE_KEY,
  LEGACY_KEY,
  FIRST_RUN_MARKER_KEY,
  trimCustomer,
  resetForTests() {
    memorySession = null;
    legacyPurged = false;
    installGuardPromise = null;
  },
};
