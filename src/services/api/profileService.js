/**
 * Profile API Service Abstraction
 * Future endpoints for customer profile management.
 */

import apiClient from './apiClient';

export const profileService = {
  fetchProfile: () => {
    return apiClient.get('/users/me');
  },

  updateProfile: (profilePayload) => {
    return apiClient.patch('/users/me', profilePayload);
  },

  uploadAvatar: (formData) => {
    return apiClient.post('/customer/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default profileService;

