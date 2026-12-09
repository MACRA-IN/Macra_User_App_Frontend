/**
 * Help & Support API Service Abstraction
 * FAQs and customer support tickets.
 */

import apiClient from './apiClient';

export const supportService = {
  fetchFaqs: (category) => {
    return apiClient.get('/support/faqs', { params: { category } });
  },

  submitTicket: (ticketPayload) => {
    return apiClient.post('/support/tickets', ticketPayload);
  },

  fetchMyTickets: () => {
    return apiClient.get('/support/tickets');
  },

  /** Ticket with its customer-visible thread (internal notes are never returned). */
  fetchTicket: (ticketId) => {
    return apiClient.get(`/support/tickets/${ticketId}`);
  },

  replyToTicket: (ticketId, text) => {
    return apiClient.post(`/support/tickets/${ticketId}/messages`, { text });
  },
};

export default supportService;

