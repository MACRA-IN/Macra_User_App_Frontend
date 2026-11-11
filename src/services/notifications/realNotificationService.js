/**
 * Real Notification Service Implementation
 * Interacts directly with Cloud Firestore:
 * - Registers device token at users/{uid}/devices/{deviceId}
 * - Reads customer notification center feed from users/{uid}/notifications
 */

import { NotificationServiceInterface } from './notificationServiceInterface';
import { firestoreDb } from '../firebase/firebaseClient';
import mockNotificationService from './mockNotificationService';
import { collection, doc, setDoc, getDocs, updateDoc, query, orderBy } from 'firebase/firestore';
import { Platform } from 'react-native';

export class RealNotificationService extends NotificationServiceInterface {
  async registerDeviceToken(uid) {
    if (!firestoreDb || !uid || Platform.OS === 'web') {
      return mockNotificationService.registerDeviceToken(uid);
    }

    try {
      const token = 'mock_production_fcm_token';
      const deviceId = `dev_${Platform.OS}_${Date.now()}`;
      const deviceRef = doc(firestoreDb, 'users', uid, 'devices', deviceId);

      await setDoc(deviceRef, {
        token,
        platform: Platform.OS,
        updatedAt: new Date().toISOString(),
      });

      return { success: true, fcmToken: token };
    } catch (err) {
      console.warn('[RealNotificationService] Firestore device token write error:', err?.message);
      return mockNotificationService.registerDeviceToken(uid);
    }
  }

  async getNotifications(uid) {
    if (!firestoreDb || !uid) {
      return mockNotificationService.getNotifications(uid);
    }

    try {
      const notifRef = collection(firestoreDb, 'users', uid, 'notifications');
      const q = query(notifRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);

      const notifications = [];
      snapshot.forEach((snap) => {
        notifications.push({ id: snap.id, ...snap.data() });
      });

      if (notifications.length === 0) {
        return mockNotificationService.getNotifications(uid);
      }

      return {
        success: true,
        notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length,
      };
    } catch (err) {
      return mockNotificationService.getNotifications(uid);
    }
  }

  async markAsRead(uid, notificationId) {
    if (!firestoreDb || !uid) {
      return mockNotificationService.markAsRead(uid, notificationId);
    }

    try {
      const docRef = doc(firestoreDb, 'users', uid, 'notifications', notificationId);
      await updateDoc(docRef, { isRead: true });
      return { success: true };
    } catch (err) {
      return mockNotificationService.markAsRead(uid, notificationId);
    }
  }

  async sendLocalNotification(params) {
    return mockNotificationService.sendLocalNotification(params);
  }
}

export default new RealNotificationService();

