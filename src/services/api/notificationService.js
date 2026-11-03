/**
 * Notification API Service Abstraction
 * Future endpoints for notification centre and preferences.
 */

import apiClient from './apiClient';

export const notificationService = {
  fetchNotifications: () => {
    return apiClient.get('/customer/notifications');
  },

  markAsRead: (notificationId) => {
    return apiClient.patch(`/customer/notifications/${notificationId}/read`);
  },

  markAllAsRead: () => {
    return apiClient.post('/customer/notifications/mark-all-read');
  },

  fetchPreferences: () => {
    return apiClient.get('/customer/notifications/preferences');
  },

  updatePreferences: (preferences) => {
    return apiClient.put('/customer/notifications/preferences', preferences);
  },
};

export default notificationService;

