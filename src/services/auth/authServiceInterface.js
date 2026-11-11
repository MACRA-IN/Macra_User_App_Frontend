/**
 * Auth Service Interface
 * Defines contract for Customer Phone OTP Authentication.
 *
 * DLT Architecture Notice (India):
 * - SMS OTP must NEVER be sent from client apps.
 * - OTPs must be dispatched through an Indian SMS gateway (e.g. MSG91, Twilio India, Kaleyra)
 *   registered with an approved DLT Principal Entity, Header, and Template ID.
 */

export class AuthServiceInterface {
  /**
   * Request OTP dispatch to an Indian 10-digit mobile number.
   * @param {string} phone - +91 mobile number
   * @returns {Promise<{ success: boolean, message: string, retryAfterSeconds?: number, txnId?: string }>}
   */
  async requestOtp(phone) {
    throw new Error('Method not implemented.');
  }

  /**
   * Verify entered 6-digit OTP code.
   * @param {string} phone - Mobile number
   * @param {string} otp - 6-digit numeric verification code
   * @returns {Promise<{ success: boolean, customer?: object, token?: string, error?: string }>}
   */
  async verifyOtp(phone, otp) {
    throw new Error('Method not implemented.');
  }

  /**
   * Terminate active customer session.
   * @returns {Promise<{ success: boolean }>}
   */
  async logout() {
    throw new Error('Method not implemented.');
  }

  /**
   * Get currently authenticated session user if token is active.
   * @returns {Promise<object|null>}
   */
  async getCurrentUser() {
    throw new Error('Method not implemented.');
  }
}

