/**
 * Notification Repository
 * Manages notification items and customer notification channel preferences.
 */

import { MOCK_NOTIFICATION_PREFERENCES, MOCK_NOTIFICATIONS } from './mock/mockData';

let preferences = { ...MOCK_NOTIFICATION_PREFERENCES };
let notifications = JSON.parse(JSON.stringify(MOCK_NOTIFICATIONS));

export const notificationRepository = {
  /**
   * Fetch customer notification preferences
   */
  getPreferences: async () => {
    await new Promise((resolve) => setTimeout(resolve, 60));
    return { ...preferences };
  },

  /**
   * Update notification preferences
   */
  updatePreferences: async (newPrefs) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    preferences = { ...preferences, ...newPrefs };
    return {
      success: true,
      preferences: { ...preferences },
      message: 'Notification preferences updated.',
    };
  },

  /**
   * Fetch notifications list with optional filter
   * @param {'ALL' | 'ORDERS' | 'PROMOS'} filter
   */
  getNotifications: async (filter = 'ALL') => {
    await new Promise((resolve) => setTimeout(resolve, 80));
    let list = JSON.parse(JSON.stringify(notifications));

    if (filter === 'ORDERS') {
      list = list.filter((n) => n.type === 'ORDER' || n.type === 'DELIVERY' || n.type === 'PAYMENT');
    } else if (filter === 'PROMOS') {
      list = list.filter((n) => n.type === 'PROMO');
    }

    // Sort by latest first
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  },

  /**
   * Mark single notification as read
   */
  markAsRead: async (notificationId) => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    const target = notifications.find((n) => n.id === notificationId);
    if (target) {
      target.isRead = true;
    }
    return { success: true };
  },

  /**
   * Mark all notifications as read
   */
  markAllAsRead: async () => {
    await new Promise((resolve) => setTimeout(resolve, 80));
    notifications = notifications.map((n) => ({ ...n, isRead: true }));
    return { success: true };
  },

  /**
   * Get count of unread notifications
   */
  getUnreadCount: async () => {
    const unread = notifications.filter((n) => !n.isRead);
    return unread.length;
  },

  /**
   * Reset store for testing
   */
  _reset: () => {
    preferences = { ...MOCK_NOTIFICATION_PREFERENCES };
    notifications = JSON.parse(JSON.stringify(MOCK_NOTIFICATIONS));
  },
};

export default notificationRepository;

