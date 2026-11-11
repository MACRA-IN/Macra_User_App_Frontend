/**
 * Mock Notification Service Implementation
 * Simulates in-app alerts and local triggers for order milestones.
 */

import { NotificationServiceInterface } from './notificationServiceInterface';
import { Platform } from 'react-native';

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_NOTIFICATIONS = [
  {
    id: 'notif_1',
    title: 'Order Confirmed',
    body: 'Kitchen accepted your ticket for Macra Protein Bowl.',
    type: 'order_confirmed',
    orderId: 'ORD_94821',
    isRead: false,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif_2',
    title: 'Rider Assigned',
    body: 'Rohan Kumar is picking up your order from Madhapur Hub.',
    type: 'rider_assigned',
    orderId: 'ORD_94821',
    isRead: false,
    createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif_3',
    title: '50% Off Welcome Offer',
    body: 'Use code MACRA50 on your next wholesome bowl order!',
    type: 'offers',
    isRead: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
];

export class MockNotificationService extends NotificationServiceInterface {
  constructor() {
    super();
    this.notifications = [...MOCK_NOTIFICATIONS];
  }

  async registerDeviceToken(uid) {
    await delay(100);
    return {
      success: true,
      pushToken: 'ExponentPushToken[mock_dev_token_123]',
      fcmToken: 'mock_fcm_token_xyz_456',
    };
  }

  setupListeners(callbacks = {}) {
    // Handled in existing notificationService
  }

  removeListeners() {
    // Handled in existing notificationService
  }

  async getNotifications(uid) {
    await delay(150);
    return {
      success: true,
      notifications: [...this.notifications],
      unreadCount: this.notifications.filter((n) => !n.isRead).length,
    };
  }

  async markAsRead(uid, notificationId) {
    await delay(100);
    const item = this.notifications.find((n) => n.id === notificationId);
    if (item) item.isRead = true;
    return { success: true };
  }

  async sendLocalNotification({ title, body, data = {} }) {
    console.log('[MockNotification] In-app notification triggered:', title, '-', body);
    this.notifications.unshift({
      id: `notif_${Date.now()}`,
      title,
      body,
      data,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
    return { success: true };
  }
}

export default new MockNotificationService();

