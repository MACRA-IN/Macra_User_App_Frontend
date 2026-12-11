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

  uploadAvatar: () => {
    return Promise.reject(new Error('Avatar upload is not supported right now'));
  },
};

export default profileService;

