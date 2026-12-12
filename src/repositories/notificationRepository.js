/**
 * Notification Repository
 * Manages notification feed and customer notification channel preferences via backend APIs.
 */

import notificationService from '../services/api/notificationService';
import useCustomerStore from '../store/useCustomerStore';

/**
 * Waits for the stored login to be restored first: a screen opened straight after launch (or a web refresh)
 * would otherwise see "signed out" for a moment and show an empty list.
 */
async function hasAuthenticatedSession() {
  const store = useCustomerStore.getState();
  if (!store.sessionRestored && typeof store.restoreSession === 'function') {
    await store.restoreSession().catch(() => {});
  }
  const { isAuthenticated, authToken, customer } = useCustomerStore.getState();
  return Boolean(isAuthenticated && authToken && !customer?.isGuest);
}

const DEFAULT_PREFERENCES = {
  orderUpdates: true,
  paymentUpdates: true,
  deliveryUpdates: true,
  offersAndPromotions: false,
  generalAnnouncements: true,
};

function topicToUiType(topic) {
  switch (topic) {
    case 'ORDER_UPDATES':
      return 'ORDER';
    case 'PROMOTIONS':
      return 'PROMO';
    case 'ACCOUNT_SECURITY':
      return 'PAYMENT';
    default:
      return 'SYSTEM';
  }
}

function mapApiNotification(n) {
  const eventId = n.data?.eventId;
  const fallbackCampaignId =
    typeof eventId === 'string' && eventId.startsWith('campaign:')
      ? eventId.split(':')[1] || null
      : null;
  return {
    id: String(n.id),
    title: n.title || 'Notification',
    message: n.body || n.message || '',
    type: n.type || topicToUiType(n.topic),
    topic: n.topic,
    isRead: Boolean(n.readAt || n.isRead),
    orderId: n.data?.orderId || null,
    deepLink: n.data?.deepLink || n.data?.route || null,
    pushId: n.data?.pushId || null,
    campaignId: n.data?.campaignId || fallbackCampaignId,
    data: n.data || null,
    createdAt: n.createdAt,
  };
}

function mapApiPreferences(items = []) {
  const byTopic = new Map(items.map((item) => [item.topic, Boolean(item.enabled)]));
  const orderEnabled = byTopic.has('ORDER_UPDATES') ? byTopic.get('ORDER_UPDATES') : true;
  const securityEnabled = byTopic.has('ACCOUNT_SECURITY') ? byTopic.get('ACCOUNT_SECURITY') : true;
  const promoEnabled = byTopic.has('PROMOTIONS') ? byTopic.get('PROMOTIONS') : false;
  return {
    orderUpdates: orderEnabled,
    deliveryUpdates: orderEnabled,
    paymentUpdates: securityEnabled,
    offersAndPromotions: promoEnabled,
    generalAnnouncements: promoEnabled,
  };
}

export const notificationRepository = {
  getPreferences: async () => {
    if (!(await hasAuthenticatedSession())) return { ...DEFAULT_PREFERENCES };
    try {
      const res = await notificationService.fetchPreferences();
      if (Array.isArray(res?.preferences)) {
        return mapApiPreferences(res.preferences);
      }
      return { ...DEFAULT_PREFERENCES };
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  },

  updatePreferences: async (newPrefs) => {
    if (!(await hasAuthenticatedSession())) {
      return { success: false, error: 'Please sign in to update notification preferences.' };
    }
    try {
      const payload = {
        preferences: [
          {
            topic: 'ORDER_UPDATES',
            enabled: Boolean(newPrefs.orderUpdates ?? newPrefs.deliveryUpdates ?? true),
          },
          {
            topic: 'ACCOUNT_SECURITY',
            enabled: Boolean(newPrefs.paymentUpdates ?? true),
          },
          {
            topic: 'PROMOTIONS',
            enabled: Boolean(newPrefs.offersAndPromotions ?? newPrefs.generalAnnouncements ?? false),
          },
        ],
      };
      const res = await notificationService.updatePreferences(payload);
      return {
        success: true,
        preferences: Array.isArray(res?.preferences) ? mapApiPreferences(res.preferences) : { ...DEFAULT_PREFERENCES, ...newPrefs },
        message: 'Notification preferences updated.',
      };
    } catch (error) {
      return { success: false, error: error?.message || 'Failed to update preferences.' };
    }
  },

  getNotifications: async (filter = 'ALL') => {
    if (!(await hasAuthenticatedSession())) return [];
    const res = await notificationService.fetchNotifications();
    const raw = Array.isArray(res?.notifications) ? res.notifications : [];
    let list = raw.map(mapApiNotification);

    if (filter === 'ORDERS') {
      list = list.filter((n) => n.type === 'ORDER' || n.type === 'DELIVERY' || n.type === 'PAYMENT');
    } else if (filter === 'PROMOS') {
      list = list.filter((n) => n.type === 'PROMO');
    }

    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  },

  markAsRead: async (notificationId) => {
    if (!(await hasAuthenticatedSession())) return { success: false };
    await notificationService.markAsRead(notificationId);
    return { success: true };
  },

  markAllAsRead: async () => {
    if (!(await hasAuthenticatedSession())) return { success: false };
    await notificationService.markAllAsRead();
    return { success: true };
  },

  getUnreadCount: async () => {
    const list = await notificationRepository.getNotifications('ALL');
    return list.filter((n) => !n.isRead).length;
  },
};

export default notificationRepository;
