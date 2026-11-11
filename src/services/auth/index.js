/**
 * Auth Service Factory
 * Switches between MockAuthService and RealAuthService based on EXPO_PUBLIC_USE_MOCKS.
 */

import ENV from '../../config/env';
import mockAuthService from './mockAuthService';
import realAuthService from './realAuthService';

export const authService = ENV.useMocks ? mockAuthService : realAuthService;

export * from './authServiceInterface';
export { mockAuthService, realAuthService };
export default authService;

