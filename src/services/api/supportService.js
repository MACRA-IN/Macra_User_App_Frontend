/**
 * Help & Support API Service Abstraction
 * FAQs and customer support tickets (with customer-visible conversation threads).
 */

import apiClient from './apiClient';

export const supportService = {
  fetchFaqs: (category) => {
    const params = category && category !== 'ALL' ? { category } : undefined;
    return apiClient.get('/support/faqs', { params });
  },

  submitTicket: (ticketPayload) => {
    return apiClient.post('/support/tickets', ticketPayload);
  },

  fetchMyTickets: (params) => {
    return apiClient.get('/support/tickets', { params });
  },

  /** Ticket with its customer-visible thread (internal notes are never returned). */
  fetchTicket: (ticketId) => {
    return apiClient.get(`/support/tickets/${encodeURIComponent(ticketId)}`);
  },

  replyToTicket: (ticketId, text, attachmentUrls = []) => {
    const body = { text };
    if (Array.isArray(attachmentUrls) && attachmentUrls.length > 0) {
      body.attachmentUrls = attachmentUrls.slice(0, 5);
    }
    return apiClient.post(`/support/tickets/${encodeURIComponent(ticketId)}/messages`, body);
  },
};

export default supportService;
