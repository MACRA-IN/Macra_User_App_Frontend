/**
 * Authentication API Service Abstraction
 * Defines REST endpoints for customer phone OTP auth and profile.
 */

import apiClient from './apiClient';

export const authService = {
  requestOtp: (phone) => {
    return apiClient.post('/users/auth/otp/request', { phone });
  },

  verifyOtp: (phone, otp) => {
    return apiClient.post('/users/auth/otp/verify', { phone, otp });
  },

  registerCustomer: (payload) => {
    return apiClient.patch('/users/me', payload);
  },

  fetchProfile: () => {
    return apiClient.get('/users/me');
  },

  refreshToken: (refreshToken) => {
    return apiClient.post('/users/auth/refresh', { refreshToken });
  },
};

export default authService;

