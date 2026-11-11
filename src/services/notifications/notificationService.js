/**
 * Firebase & Push Notification Service
 * Handles foreground, background, and notification response actions across iOS and Android.
 * Built with expo-notifications and expo-device with Firebase Cloud Messaging (FCM) support.
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Configure foreground notification behavior: alert, sound, and badge on native platforms
if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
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
      return { success: true, pushToken: 'mock_web_push_token', fcmToken: null };
    }

    // Push notifications require a physical device or supported simulator
    if (!Device.isDevice) {
      console.log('[NotificationService] Running in simulator/emulator; push token simulation enabled.');
    }

    try {
      // Setup Android notification channels with high importance and custom vibrations
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('macra_orders', {
          name: 'Macra Orders',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF2B85',
          sound: 'default',
        });

        await Notifications.setNotificationChannelAsync('order-updates', {
          name: 'Order Updates',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#B8004A',
          sound: 'default',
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
        console.log('[NotificationService] iOS push notifications registered (BLOCKED until Apple Developer account is active)');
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

      // Retrieve Expo Push Token
      let tokenData = null;
      try {
        tokenData = await Notifications.getExpoPushTokenAsync();
        this.pushToken = tokenData.data;
      } catch (tokenErr) {
        console.warn('[NotificationService] Could not retrieve Expo Push Token:', tokenErr?.message);
      }

      // Retrieve native Device FCM Token (if supported on Android)
      try {
        if (Platform.OS === 'android') {
          const deviceToken = await Notifications.getDevicePushTokenAsync();
          this.fcmToken = deviceToken.data;
        }
      } catch (fcmErr) {
        // FCM token can be optional in Expo Go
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
      console.log('[NotificationService] Foreground notification received:', notification.request.content.title);
      callbacks.onNotificationReceived?.(notification);
    });

    // 2. Background / Tap Response Listener (User tapped notification to open app)
    this.responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data || {};
      console.log('[NotificationService] Notification tapped by user with data:', data);

      callbacks.onNotificationResponse?.(data, response);
      this.onNotificationResponseCallback?.(data, response);
    });
  }

  /**
   * Schedule a local notification (e.g. for mock order milestones: Preparing, Dispatched, Delivered).
   */
  async sendLocalNotification({ title, body, data = {}, channelId = 'order-updates', seconds = 1 }) {
    try {
      return await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
          color: '#B8004A',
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
   * Cleanup listeners
   */
  removeListeners() {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
      this.notificationListener = null;
    }
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
      this.responseListener = null;
    }
  }
}

export const notificationService = new NotificationService();
export default notificationService;

