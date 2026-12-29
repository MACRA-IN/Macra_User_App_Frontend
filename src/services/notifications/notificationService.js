/**
 * Firebase & Push Notification Service
 * Handles foreground, background, and notification response actions across iOS and Android.
 * Built with expo-notifications and expo-device with Firebase Cloud Messaging (FCM) support.
 */

import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Push notifications exist only on iOS and Android. On web, expo-notifications adds a push-token
// listener as soon as it loads, which does nothing there and logs a warning, so it is not loaded on web.
const Notifications = Platform.OS === 'web' ? null : require('expo-notifications');

// App open: suppress OS tray popups so only the in-app banner is shown.
// Background / closed: the OS displays the remote push notification normally.
if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: false,
        shouldShowList: false,
        shouldShowAlert: false,
        shouldPlaySound: false,
        shouldSetBadge: true,
      }),
    });
  } catch (_) {}
}

class NotificationService {
  constructor() {
    this.pushToken = null;
    this.fcmToken = null;
    this.notificationListener = null;
    this.responseListener = null;
    this.onNotificationResponseCallback = null;
  }

  /**
   * Initialize notification channels and register device for push notifications.
   * Obtains real Expo Push Token and native FCM / APNs device token.
   */
  async registerForPushNotificationsAsync() {
    if (Platform.OS === 'web') {
      return { success: false, pushToken: null, fcmToken: null };
    }

    // Push notifications require a physical device or supported simulator
    if (!Device.isDevice) {
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        console.log('[NotificationService] Running in simulator/emulator; push token simulation enabled.');
      }
    }

    try {
      // Setup Android notification channels with high importance and custom vibrations
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('macra_orders', {
          name: 'Macra Orders',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          enableVibrate: true,
          lightColor: '#FF2B85',
          sound: 'default',
          lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        });

        await Notifications.setNotificationChannelAsync('order-updates', {
          name: 'Order Updates',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          enableVibrate: true,
          lightColor: '#B8004A',
          sound: 'default',
          lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        });

        await Notifications.setNotificationChannelAsync('promotions', {
          name: 'Promotions & Offers',
          importance: Notifications.AndroidImportance.DEFAULT,
          sound: 'default',
        });
      }

      // iOS push notification registration (BLOCKED until Apple Developer account is active)
      if (Platform.OS === 'ios') {
        // BLOCKED until Apple Developer account: APNs requires valid Team ID, provisioning profile, and APNs key
        if (typeof __DEV__ !== 'undefined' && __DEV__) {
          console.log('[NotificationService] iOS push notifications registered (BLOCKED until Apple Developer account is active)');
        }
      }

      // Check current permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // Request permissions if not yet granted
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('[NotificationService] Push notification permissions not granted.');
        return { success: false, error: 'PERMISSION_NOT_GRANTED' };
      }

      // Retrieve Expo Push Token (works in Expo Go & dev builds on iOS/Android when projectId is set)
      let tokenData = null;
      const projectId =
        Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId || undefined;
      try {
        tokenData = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
        this.pushToken = tokenData.data;
      } catch (tokenErr) {
        console.warn('[NotificationService] Could not retrieve Expo Push Token:', tokenErr?.message);
      }

      // Retrieve native Device FCM / APNs Token when supported
      try {
        if (Device.isDevice) {
          const deviceToken = await Notifications.getDevicePushTokenAsync();
          this.fcmToken = deviceToken?.data || null;
        }
      } catch (fcmErr) {
        // Native device push token can be optional in Expo Go
      }

      return {
        success: true,
        pushToken: this.pushToken,
        fcmToken: this.fcmToken,
      };
    } catch (err) {
      console.warn('[NotificationService] Registration error:', err?.message);
      return { success: false, error: err?.message };
    }
  }

  /**
   * Set up listeners for foreground notifications and background notification tap actions.
   * @param {Object} callbacks - { onNotificationReceived, onNotificationResponse }
   */
  setupListeners(callbacks = {}) {
    if (Platform.OS === 'web') {
      return;
    }

    // Remove any existing listeners first
    this.removeListeners();

    // 1. Foreground Notification Received Listener
    this.notificationListener = Notifications.addNotificationReceivedListener((notification) => {
      if (typeof __DEV__ !== 'undefined' && __DEV__) console.log('[NotificationService] Foreground notification received');
      callbacks.onNotificationReceived?.(notification);
    });

    // 2. Background / Tap Response Listener (User tapped notification to open app)
    this.responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data || {};
      const responseId = response.notification.request.identifier || null;
      if (responseId) this.lastHandledResponseId = responseId;
      if (typeof __DEV__ !== 'undefined' && __DEV__) console.log('[NotificationService] Notification tapped', data?.type || '');

      callbacks.onNotificationResponse?.(data, response);
      this.onNotificationResponseCallback?.(data, response);
    });

    // 3. Cold-start Tap Handler (App was killed when user tapped the notification)
    if (typeof Notifications.getLastNotificationResponseAsync === 'function') {
      Notifications.getLastNotificationResponseAsync()
        .then((response) => {
          if (!response?.notification?.request) return;
          const responseId = response.notification.request.identifier || null;
          if (responseId && this.lastHandledResponseId === responseId) return;
          this.lastHandledResponseId = responseId;
          const data = response.notification.request.content.data || {};
          callbacks.onNotificationResponse?.(data, response);
          this.onNotificationResponseCallback?.(data, response);
        })
        .catch(() => {});
    }
  }

  playAlertChime() {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = this._audioCtx || new Ctx();
      this._audioCtx = ctx;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      [[784, 0, 0.14], [1046.5, 0.16, 0.22]].forEach(([freq, startOffset, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.12, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur + 0.02);
      });
    } catch {}
  }

  unlockWebAudio() {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!this._audioCtx) this._audioCtx = new Ctx();
      if (this._audioCtx.state === 'suspended') this._audioCtx.resume().catch(() => {});
    } catch {}
  }

  async sendAlert({ title, body, data = {}, channelId = 'order-updates' }) {
    if (Platform.OS === 'web') {
      this.playAlertChime();
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new window.Notification(title, { body, icon: '/favicon.ico', data });
        } catch {}
      }
      return true;
    }
    return this.sendLocalNotification({ title, body, data, channelId, seconds: 0 });
  }

  /**
   * Schedule a local notification (e.g. for mock order milestones: Preparing, Dispatched, Delivered).
   */
  async sendLocalNotification({ title, body, data = {}, channelId = 'order-updates', seconds = 0 }) {
    if (!Notifications) return null;
    try {
      return await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
          color: '#FF2B85',
          ...(Platform.OS === 'android'
            ? { channelId, priority: Notifications.AndroidNotificationPriority?.MAX || 'max' }
            : { interruptionLevel: 'active' }),
        },
        trigger: seconds > 0 ? { seconds } : null,
      });
    } catch (err) {
      console.warn('[NotificationService] scheduleNotification error:', err?.message);
      return null;
    }
  }

  /**
   * Register a global callback to handle deep linking when user taps notification
   */
  setOnNotificationResponse(callback) {
    this.onNotificationResponseCallback = callback;
  }

  /**
   * Cleanup listeners (SDK 58+ uses subscription.remove(); fallback for older runtimes)
   */
  removeListeners() {
    if (!Notifications) return;
    if (this.notificationListener) {
      if (typeof this.notificationListener.remove === 'function') {
        this.notificationListener.remove();
      } else if (typeof Notifications.removeNotificationSubscription === 'function') {
        Notifications.removeNotificationSubscription(this.notificationListener);
      }
      this.notificationListener = null;
    }
    if (this.responseListener) {
      if (typeof this.responseListener.remove === 'function') {
        this.responseListener.remove();
      } else if (typeof Notifications.removeNotificationSubscription === 'function') {
        Notifications.removeNotificationSubscription(this.responseListener);
      }
      this.responseListener = null;
    }
  }
}

export const notificationService = new NotificationService();
export default notificationService;

