/**
 * Notification Service Factory
 * Switches between MockNotificationService and RealNotificationService based on EXPO_PUBLIC_USE_MOCKS.
 */

import ENV from '../../config/env';
import mockNotificationService from './mockNotificationService';
import realNotificationService from './realNotificationService';
import legacyNotificationService from './notificationService';

export const notificationService = ENV.useMocks ? mockNotificationService : realNotificationService;

// Merge hardware push registration methods onto the exported service
if (legacyNotificationService) {
  notificationService.registerForPushNotificationsAsync = legacyNotificationService.registerForPushNotificationsAsync.bind(legacyNotificationService);
  notificationService.setupListeners = legacyNotificationService.setupListeners.bind(legacyNotificationService);
  notificationService.removeListeners = legacyNotificationService.removeListeners.bind(legacyNotificationService);
}

export * from './notificationServiceInterface';
export { mockNotificationService, realNotificationService };
export default notificationService;

