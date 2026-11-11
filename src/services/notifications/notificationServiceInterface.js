/**
 * Notification Service Interface
 * Defines contract for FCM Push Notification registration, background handlers, and in-app alerts.
 */

export class NotificationServiceInterface {
  /**
   * Register device and acquire push token (Expo Push Token + FCM Token).
   * @param {string} uid - Customer ID
   * @returns {Promise<{ success: boolean, pushToken?: string, fcmToken?: string }>}
   */
  async registerDeviceToken(uid) {
    throw new Error('Method not implemented.');
  }

  /**
   * Setup foreground and tap listeners.
   * @param {object} callbacks - { onNotificationReceived, onNotificationResponse }
   */
  setupListeners(callbacks) {
    throw new Error('Method not implemented.');
  }

  /**
   * Fetch customer notifications history from Firestore / Mock.
   * @param {string} uid - Customer ID
   * @returns {Promise<{ success: boolean, notifications: Array }>}
   */
  async getNotifications(uid) {
    throw new Error('Method not implemented.');
  }

  /**
   * Mark a notification as read.
   * @param {string} uid - Customer ID
   * @param {string} notificationId - Notification document ID
   */
  async markAsRead(uid, notificationId) {
    throw new Error('Method not implemented.');
  }

  /**
   * Send local notification (mock order milestones trigger).
   */
  async sendLocalNotification(params) {
    throw new Error('Method not implemented.');
  }
}

