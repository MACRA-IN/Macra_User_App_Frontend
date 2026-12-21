/**
 * Support Repository
 * Manages FAQ queries and customer support tickets via /support/*.
 */

import ENV from '../config/env';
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
    if (!trimmedDesc) {
      return { success: false, error: 'Please enter a description for your issue.' };
    }

    const payload = {
      category: data.category,
      subject: trimmedSubject,
      description: trimmedDesc,
    };
    if (data.orderId && String(data.orderId).trim()) {
      payload.orderId = String(data.orderId).trim();
    }
    if (Array.isArray(data.attachmentUrls) && data.attachmentUrls.length > 0) {
      payload.attachmentUrls = data.attachmentUrls.slice(0, 5);
    }
    if (data.idempotencyKey) {
      payload.idempotencyKey = String(data.idempotencyKey).trim();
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

  uploadAttachment: async (asset) => {
    if (!(await hasAuthenticatedSession())) {
      throw new Error('Please sign in to upload photos.');
    }
    const { authToken } = useCustomerStore.getState();
    const base = String(ENV.apiUrl || '').replace(/\/+$/, '');
    const formData = new FormData();
    const name = asset.name || asset.fileName || `issue_${Date.now()}.jpg`;
    const type = asset.mimeType || 'image/jpeg';

    if (asset.file) {
      formData.append('image', asset.file, name);
    } else if (typeof window !== 'undefined' && typeof asset.uri === 'string' && asset.uri.startsWith('blob:')) {
      const resp = await fetch(asset.uri);
      const blob = await resp.blob();
      formData.append('image', blob, name);
    } else {
      formData.append('image', { uri: asset.uri, name, type });
    }

    const res = await fetch(`${base}/api/v1/support/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
      body: formData,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || `Upload failed (${res.status})`);
    }
    return json?.data || json;
  },

  getMyTickets: async (params) => {
    if (!(await hasAuthenticatedSession())) return [];
    const query = {};
    if (params?.orderId) query.orderId = String(params.orderId);
    if (params?.status && params.status !== 'ALL') query.status = String(params.status);
    const res = await supportService.fetchMyTickets(Object.keys(query).length ? query : undefined);
    return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
  },

  getTicket: async (ticketId) => {
    if (!(await hasAuthenticatedSession())) return null;
    const res = await supportService.fetchTicket(ticketId);
    return res?.data && !res?.id ? res.data : res;
  },

  replyToTicket: async (ticketId, text, attachmentUrls = []) => {
    if (!(await hasAuthenticatedSession())) {
      return { success: false, error: 'Please sign in to reply to a ticket.' };
    }
    try {
      const res = await supportService.replyToTicket(ticketId, text, attachmentUrls);
      const ticket = res?.data && !res?.id ? res.data : res;
      return { success: true, ticket };
    } catch (error) {
      return { success: false, error: error?.message || 'Failed to send message.' };
    }
  },
};

export default supportRepository;
