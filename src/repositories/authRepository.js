/**
 * Auth Repository
 * Connects customer OTP login, registration, and logout to user service APIs.
 */

import { unregisterDeviceForPush } from '../services/notifications/devicePushRegistration';
import authService from '../services/api/authService';
import apiClient from '../services/api/apiClient';
import useCustomerStore from '../store/useCustomerStore';

export const authRepository = {
  requestOtp: async (phone) => {
    const res = await authService.requestOtp(phone);
    return { success: true, message: res?.message, retryAfterSeconds: res?.retryAfterSeconds };
  },

  verifyOtp: async (phone, otp) => {
    const res = await authService.verifyOtp(phone, String(otp).trim());
    const user = res?.user;
    if (!user || !res.accessToken) {
      return { success: false, error: 'Verification failed. Please request a new code.' };
    }
    const name = user.displayName && user.displayName !== 'Macra customer' ? user.displayName : '';
    return {
      success: true,
      token: res.accessToken,
      refreshToken: res.refreshToken,
      isNewUser: Boolean(res.isNewUser),
      customer: {
        id: user.id,
        name,
        firstName: name ? name.split(' ')[0] : '',
        lastName: name.split(' ').slice(1).join(' '),
        phone: user.phone,
        email: user.email || '',
        isVerified: true,
        isGuest: false,
      },
    };
  },

  register: async ({ name, email }) => {
    const payload = {};
    if (name && name.trim()) payload.displayName = name.trim();
    if (email && email.trim()) payload.email = email.trim();
    if (Object.keys(payload).length === 0) return { success: true };
    const res = await authService.registerCustomer(payload);
    return { success: true, user: res?.user };
  },

  logout: async () => {
    const refreshToken = useCustomerStore.getState()?.refreshToken || null;
    // Stop pushes to this phone for the account being signed out.
    await unregisterDeviceForPush();
    try {
      await apiClient.post('/users/auth/logout', refreshToken ? { refreshToken } : {});
    } catch {
      // Clear local session regardless of server logout outcome
    }
    return { success: true };
  },
};

export default authRepository;
