/**
 * Notification API Service Abstraction
 * Future endpoints for notification centre and preferences.
 */

import apiClient from './apiClient';

export const notificationService = {
  fetchNotifications: () => {
    return apiClient.get('/users/notifications');
  },

  markAsRead: (notificationId) => {
    return apiClient.patch(`/users/notifications/${notificationId}/read`);
  },

  markAllAsRead: () => {
    return apiClient.post('/users/notifications/read-all');
  },

  fetchPreferences: () => {
    return apiClient.get('/users/notifications/preferences');
  },

  updatePreferences: (preferences) => {
    return apiClient.put('/users/notifications/preferences', preferences);
  },
};

export default notificationService;

