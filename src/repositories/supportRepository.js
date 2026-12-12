/**
 * Support Repository
 * Manages FAQ queries and customer support tickets via /support/*.
 */

import supportService from '../services/api/supportService';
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

export const supportRepository = {
  getFaqs: async (category = 'ALL') => {
    const res = await supportService.fetchFaqs(category && category !== 'ALL' ? category : undefined);
    const items = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
    return items;
  },

  submitTicket: async (data) => {
    if (!(await hasAuthenticatedSession())) {
      return { success: false, error: 'Please sign in to submit a support ticket.' };
    }
    if (!data) {
      return { success: false, error: 'Please provide ticket information.' };
    }
    if (!data.category) {
      return { success: false, error: 'Please select a support category.' };
    }

    const trimmedSubject = (data.subject || '').trim();
    if (!trimmedSubject || trimmedSubject.length < 5) {
      return { success: false, error: 'Subject must be at least 5 characters.' };
    }

    const trimmedDesc = (data.description || '').trim();
    if (!trimmedDesc || trimmedDesc.length < 15) {
      return { success: false, error: 'Please describe your issue in more detail (at least 15 characters).' };
    }

    const payload = {
      category: data.category,
      subject: trimmedSubject,
      description: trimmedDesc,
    };
    if (data.orderId && String(data.orderId).trim()) {
      payload.orderId = String(data.orderId).trim();
    }

    try {
      const res = await supportService.submitTicket(payload);
      const ticket = res?.data && !res?.id ? res.data : res;
      return {
        success: true,
        ticket,
        message: 'Support ticket submitted successfully.',
      };
    } catch (error) {
      return { success: false, error: error?.message || 'Failed to submit support ticket.' };
    }
  },

  getMyTickets: async () => {
    if (!(await hasAuthenticatedSession())) return [];
    const res = await supportService.fetchMyTickets();
    return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
  },

  getTicket: async (ticketId) => {
    if (!(await hasAuthenticatedSession())) return null;
    return supportService.fetchTicket(ticketId);
  },

  replyToTicket: async (ticketId, text) => {
    if (!(await hasAuthenticatedSession())) {
      return { success: false, error: 'Please sign in to reply to a ticket.' };
    }
    return supportService.replyToTicket(ticketId, text);
  },
};

export default supportRepository;
