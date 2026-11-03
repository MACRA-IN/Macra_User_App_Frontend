/**
 * Profile API Service Abstraction
 * Future endpoints for customer profile management.
 */

import apiClient from './apiClient';

export const profileService = {
  fetchProfile: () => {
    return apiClient.get('/customer/profile');
  },

  updateProfile: (profilePayload) => {
    return apiClient.put('/customer/profile', profilePayload);
  },

  uploadAvatar: (formData) => {
    return apiClient.post('/customer/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default profileService;

