/**
 * Zone Service Factory
 * Switches between MockZoneService and RealZoneService based on EXPO_PUBLIC_USE_MOCKS.
 */

import ENV from '../../config/env';
import mockZoneService from './mockZoneService';
import realZoneService from './realZoneService';

export const zoneService = ENV.useMocks ? mockZoneService : realZoneService;

export * from './zoneServiceInterface';
export { mockZoneService, realZoneService };
export default zoneService;

