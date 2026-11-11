/**
 * Rider Service Factory
 * Switches between MockRiderService and RealRiderService based on EXPO_PUBLIC_USE_MOCKS.
 */

import ENV from '../../config/env';
import mockRiderService from './mockRiderService';
import realRiderService from './realRiderService';

export const riderService = ENV.useMocks ? mockRiderService : realRiderService;

export * from './riderServiceInterface';
export { mockRiderService, realRiderService };
export default riderService;

