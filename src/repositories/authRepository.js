/**
 * Auth Repository
 * Abstracted authentication methods with mock implementation.
 * Returns customer session data.
 */

import ENV from '../config/env';
import authService from '../services/api/authService';

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

export const authRepository = {
  requestOtp: async (phone) => {
    if (!ENV.useMocks) {
      // User service answers { message, retryAfterSeconds } on success and errors otherwise.
      const res = await authService.requestOtp(phone);
      return { success: true, message: res?.message, retryAfterSeconds: res?.retryAfterSeconds };
    }
    await delay(300);
    if (!phone || phone.length < 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
    return {
      success: true,
      message: 'OTP sent successfully to ' + phone,
      testOtp: '1234',
    };
  },

  verifyOtp: async (phone, otp) => {
    if (!ENV.useMocks) {
      // User service answers { user, accessToken, refreshToken, isNewUser }; screens expect
      // { success, customer, token }. A new number is signed up by this same call.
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
    }
    await delay(400);
    const cleanOtp = String(otp).trim();
    if (cleanOtp !== '1234') {
      throw new Error('Invalid OTP. Mock mode test code: 1234');
    }
    return {
      success: true,
      token: 'mock_jwt_token_macra_' + Date.now(),
      customer: {
        id: 'cust_macra_101',
        name: 'Saiko',
        phone: phone || '+91 9876543210',
        email: 'user@macrafood.com',
        isVerified: true,
        dietaryPreference: 'High Protein',
      },
    };
  },

  // Saves the sign-up details on the account the OTP sign-in just created (needs the session token).
  register: async ({ name, phone, email, dietaryPreference }) => {
    if (!ENV.useMocks) {
      const payload = {};
      if (name && name.trim()) payload.displayName = name.trim();
      if (email && email.trim()) payload.email = email.trim();
      if (Object.keys(payload).length === 0) return { success: true };
      const res = await authService.registerCustomer(payload);
      return { success: true, user: res?.user };
    }
    await delay(400);
    if (!name || !phone) {
      throw new Error('Name and phone number are required.');
    }
    return {
      success: true,
      message: 'Registration initiated. Please verify with OTP.',
      phone,
      testOtp: '1234',
    };
  },

  logout: async () => {
    await delay(100);
    return { success: true };
  },
};

export default authRepository;

