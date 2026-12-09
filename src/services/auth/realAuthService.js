/**
 * Real Auth Service Implementation
 * Communicates with the Macra Food backend API for production OTP authentication.
 */

import { AuthServiceInterface } from './authServiceInterface';
import ENV from '../../config/env';

export class RealAuthService extends AuthServiceInterface {
  async requestOtp(phone) {
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

    try {
      const response = await fetch(`${ENV.apiUrl}/users/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: `+91${cleanPhone}` }),
      });

      const data = await response.json();
      if (!response.ok) {
        return {
          success: false,
          error: data.code || 'OTP_REQUEST_FAILED',
          message: data.message || 'Failed to dispatch OTP. Please retry.',
        };
      }

      return {
        success: true,
        message: data.message || 'OTP dispatched to your mobile number.',
        retryAfterSeconds: data.retryAfterSeconds || 30,
        txnId: data.txnId,
      };
    } catch (err) {
      return {
        success: false,
        error: 'NETWORK_ERROR',
        message: 'Network error. Please check your internet connection.',
      };
    }
  }

  async verifyOtp(phone, otp) {
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

    try {
      const response = await fetch(`${ENV.apiUrl}/users/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: `+91${cleanPhone}`,
          otp: String(otp).trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        return {
          success: false,
          error: data.code || 'VERIFICATION_FAILED',
          message: data.message || 'Invalid or expired OTP code.',
        };
      }

      return {
        success: true,
        customer: data.customer,
        token: data.token,
      };
    } catch (err) {
      return {
        success: false,
        error: 'NETWORK_ERROR',
        message: 'Network error during verification. Please retry.',
      };
    }
  }

  async logout() {
    try {
      await fetch(`${ENV.apiUrl}/users/auth/logout`, { method: 'POST' });
    } catch (_) {}
    return { success: true };
  }

  async getCurrentUser() {
    try {
      const res = await fetch(`${ENV.apiUrl}/users/me`);
      if (res.ok) {
        const data = await res.json();
        return data.customer;
      }
    } catch (_) {}
    return null;
  }
}

export default new RealAuthService();

