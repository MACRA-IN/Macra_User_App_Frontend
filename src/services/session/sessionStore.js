/**
 * Customer session persistence.
 *
 * Native (Android / iOS): expo-secure-store (Keystore / Keychain), so the customer stays signed in across
 * restarts and reinstalls are the only way to lose it.
 * Web: sessionStorage. It survives a page refresh but not closing the tab, and is never shared with other
 * tabs. Long-lived web sessions should move to an httpOnly refresh cookie on the User service; until then
 * we deliberately do not keep refresh tokens in localStorage.
 *
 * Stored: { customer, accessToken, refreshToken }. Nothing else (no OTPs, no addresses).
 */
import { Platform } from 'react-native';

const KEY = 'macra.customer.session.v1';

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

export async function loadSession() {
  try {
    let raw = null;
    if (SecureStore) raw = await SecureStore.getItemAsync(KEY);
    else raw = webStorage()?.getItem(KEY) ?? null;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.refreshToken || !parsed.customer) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveSession(session) {
  try {
    const value = JSON.stringify({
      customer: session.customer,
      accessToken: session.accessToken || null,
      refreshToken: session.refreshToken,
    });
    if (SecureStore) await SecureStore.setItemAsync(KEY, value);
    else webStorage()?.setItem(KEY, value);
  } catch {
    // Storage unavailable: the session still works for this launch.
  }
}

export async function clearSession() {
  try {
    if (SecureStore) await SecureStore.deleteItemAsync(KEY);
    else webStorage()?.removeItem(KEY);
  } catch {
    // ignore
  }
}
