/**
 * Links this device's push token to the signed-in customer (POST /users/devices on the
 * User service), so order updates reach the phone. Runs after sign-in / session restore,
 * never before: the OS permission prompt is not shown to signed-out visitors.
 *
 * Android: native FCM device token (the User service sends through FCM).
 * iOS: skipped until APNs is configured for the Apple Developer account (see blockers report).
 */
import { Platform } from 'react-native';
import apiClient from '../api/apiClient';
import notificationService from './notificationService';

const DEVICE_ID_KEY = 'macra.device.id.v1';
let SecureStore = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line global-require
    SecureStore = require('expo-secure-store');
  } catch {
    SecureStore = null;
  }
}

let registeredDeviceId = null;
let inFlight = null;

async function getDeviceId() {
  try {
    const existing = SecureStore ? await SecureStore.getItemAsync(DEVICE_ID_KEY) : null;
    if (existing) return existing;
  } catch {
    // fall through and create one
  }
  const id = `${Platform.OS}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  try {
    if (SecureStore) await SecureStore.setItemAsync(DEVICE_ID_KEY, id);
  } catch {
    // an unsaved id only means the next launch registers a new device row
  }
  return id;
}

export async function registerDeviceForPush() {
  if (Platform.OS === 'web') return { success: false, skipped: Platform.OS };
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const res = await notificationService.registerForPushNotificationsAsync();
    // Android: native FCM token when configured (google-services.json), else Expo Push Token.
    // iOS: Expo Push Token only (getDevicePushTokenAsync returns a raw APNs hex token that FCM rejects).
    const token =
      Platform.OS === 'ios'
        ? (res?.pushToken || null)
        : (res?.fcmToken || res?.pushToken || null);
    if (!res?.success || !token) return { success: false, error: res?.error || 'NO_PUSH_TOKEN' };
    const deviceId = await getDeviceId();
    const platform = Platform.OS === 'ios' ? 'IOS' : 'ANDROID';
    await apiClient.post('/users/devices', { platform, deviceId, fcmToken: token });
    registeredDeviceId = deviceId;
    return { success: true, deviceId, platform };
  })()
    .catch((error) => ({ success: false, error: error?.message || 'DEVICE_REGISTRATION_FAILED' }))
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/** Call before signing out, while the access token is still valid. */
export async function unregisterDeviceForPush() {
  let deviceId = registeredDeviceId;
  registeredDeviceId = null;
  if (!deviceId && SecureStore) {
    try {
      deviceId = await SecureStore.getItemAsync(DEVICE_ID_KEY);
    } catch {
      deviceId = null;
    }
  }
  if (!deviceId) return;
  try {
    await apiClient.delete(`/users/devices/${encodeURIComponent(deviceId)}`);
  } catch {
    // The server also disables tokens FCM reports as invalid.
  }
}
