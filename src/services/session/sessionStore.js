/**
 * Customer session store (per-launch in-memory).
 *
 * Keeps the authenticated customer active in memory throughout the current launch,
 * while requiring a fresh login whenever the app reloads on mobile, opens a fresh
 * Expo QR session, or refreshes in a browser. Also purges any legacy persisted
 * Keychain / sessionStorage session entry so stale logins never bypass the login gate.
 */
import { Platform } from 'react-native';

const LEGACY_KEY = 'macra.customer.session.v1';
let memorySession = null;

let SecureStore = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line global-require
    SecureStore = require('expo-secure-store');
  } catch {
    SecureStore = null;
  }
}

function webStorage() {
  try {
    return typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

async function purgePersistedSession() {
  try {
    if (SecureStore) await SecureStore.deleteItemAsync(LEGACY_KEY);
    else webStorage()?.removeItem(LEGACY_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function loadSession() {
  await purgePersistedSession();
  if (!memorySession || !memorySession.refreshToken || !memorySession.customer) {
    return null;
  }
  return memorySession;
}

export async function saveSession(session) {
  if (!session || !session.customer || !session.refreshToken) {
    memorySession = null;
    return;
  }
  memorySession = {
    customer: session.customer,
    accessToken: session.accessToken || null,
    refreshToken: session.refreshToken,
  };
}

export async function clearSession() {
  memorySession = null;
  await purgePersistedSession();
}
