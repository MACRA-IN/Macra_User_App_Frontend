/**
 * Authentication API Service Abstraction
 * Defines REST endpoints for customer phone OTP auth and profile.
 */

import apiClient from './apiClient';

export const authService = {
  requestOtp: (phone) => {
    return apiClient.post('/auth/customer/otp/request', { phone });
  },

  verifyOtp: (phone, otp) => {
    return apiClient.post('/auth/customer/otp/verify', { phone, otp });
  },

  registerCustomer: (payload) => {
    return apiClient.post('/auth/customer/register', payload);
  },

  fetchProfile: () => {
    return apiClient.get('/customer/profile');
  },

  refreshToken: (refreshToken) => {
    return apiClient.post('/auth/token/refresh', { refreshToken });
  },
};

export default authService;

