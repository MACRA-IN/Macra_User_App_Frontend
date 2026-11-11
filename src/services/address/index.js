/**
 * Address Service Factory
 * Switches between MockAddressService and RealAddressService based on EXPO_PUBLIC_USE_MOCKS.
 */

import ENV from '../../config/env';
import mockAddressService from './mockAddressService';
import realAddressService from './realAddressService';

export const addressService = ENV.useMocks ? mockAddressService : realAddressService;

export * from './addressServiceInterface';
export { mockAddressService, realAddressService };
export default addressService;

