/**
 * Mock Auth Service Implementation
 * Simulates server-side OTP generation and verification for local development.
 *
 * TODO (Backend Team / DLT Compliance):
 * 1. Register Header/Sender ID (e.g. MACRAF) on Jio/Airtel DLT portal.
 * 2. Register Service Explicit Content Template:
 *    "Your Macra Food verification code is {#var#}. Valid for 10 minutes. Do not share this OTP with anyone. - MACRA"
 * 3. Connect backend endpoint POST /v1/auth/otp/request to SMS provider (MSG91/Twilio).
 * 4. Never dispatch SMS directly from frontend device.
 */

import { AuthServiceInterface } from './authServiceInterface';

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

export class MockAuthService extends AuthServiceInterface {
  constructor() {
    super();
    this.activeCustomer = null;
    this.lastOtpTimestamp = 0;
  }

  async requestOtp(phone) {
    await delay(350);
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

    if (cleanPhone.length !== 10) {
      return {
        success: false,
        error: 'INVALID_PHONE',
        message: 'Please enter a valid 10-digit Indian mobile number.',
      };
    }

    this.lastOtpTimestamp = Date.now();

    return {
      success: true,
      message: 'OTP dispatched successfully. Use 123456 for development test mode.',
      retryAfterSeconds: 30,
      txnId: `txn_mock_${Date.now()}`,
    };
  }

  async verifyOtp(phone, otp) {
    await delay(400);
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
    const cleanOtp = String(otp).trim();

    // In development mode, accept 123456 (or 1234 for 4-digit legacy test runners)
    const isDevValid = cleanOtp === '123456' || cleanOtp === '1234';

    if (!isDevValid) {
      return {
        success: false,
        error: 'INVALID_OTP',
        message: 'Invalid verification code. Use 123456 for test mode.',
      };
    }

    const mockCustomer = {
      id: `usr_${cleanPhone || '9876543210'}`,
      uid: `usr_${cleanPhone || '9876543210'}`,
      phone: `+91 ${cleanPhone}`,
      name: 'Rohan Sharma',
      firstName: 'Rohan',
      lastName: 'Sharma',
      email: 'rohan.sharma@macrafood.com',
      isNewUser: false,
      isGuest: false,
      createdAt: new Date().toISOString(),
    };

    this.activeCustomer = mockCustomer;

    return {
      success: true,
      customer: mockCustomer,
      token: `mock_jwt_token_${Date.now()}`,
    };
  }

  async logout() {
    await delay(150);
    this.activeCustomer = null;
    return { success: true };
  }

  async getCurrentUser() {
    return this.activeCustomer;
  }
}

export default new MockAuthService();

