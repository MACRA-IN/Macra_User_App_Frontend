/**
 * Order Service Factory
 * Switches between MockOrderService and RealOrderService based on EXPO_PUBLIC_USE_MOCKS.
 */

import ENV from '../../config/env';
import mockOrderService from './mockOrderService';
import realOrderService from './realOrderService';

export const orderService = ENV.useMocks ? mockOrderService : realOrderService;

export * from './orderServiceInterface';
export { mockOrderService, realOrderService };
export default orderService;

