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
      return authService.requestOtp(phone);
    }
    await delay(300);
    if (!phone || phone.length < 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
    return {
      success: true,
      message: 'OTP sent successfully to ' + phone,
      testOtp: '1234',
      testOtp6: '123456',
    };
  },

  verifyOtp: async (phone, otp) => {
    if (!ENV.useMocks) {
      return authService.verifyOtp(phone, otp);
    }
    await delay(400);
    const cleanOtp = String(otp).trim();
    const isValid = cleanOtp === '123456' || cleanOtp === '1234';
    if (!isValid) {
      throw new Error('Invalid OTP. Use test OTP: 123456');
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

  register: async ({ name, phone, email, dietaryPreference }) => {
    if (!ENV.useMocks) {
      return authService.registerCustomer({ name, phone, email, dietaryPreference });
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

