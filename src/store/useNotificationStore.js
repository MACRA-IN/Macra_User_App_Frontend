/**
 * Notification Store
 * Reactive customer notification state and unread badge count tracking.
 */

import { create } from 'zustand';
import notificationRepository from '../repositories/notificationRepository';

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async (filter = 'ALL') => {
    set({ isLoading: true });
    try {
      const list = await notificationRepository.getNotifications(filter);
      const unread = list.filter((n) => !n.isRead).length;
      set({ notifications: list, unreadCount: unread, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  markAsRead: async (notificationId) => {
    await notificationRepository.markAsRead(notificationId);
    set((state) => {
      const updated = state.notifications.map((n) =>
        n.id === notificationId ? { ...n, isRead: true } : n
      );
      return {
        notifications: updated,
        unreadCount: updated.filter((n) => !n.isRead).length,
      };
    });
  },

  markAllAsRead: async () => {
    await notificationRepository.markAllAsRead();
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
  },
}));

export default useNotificationStore;

