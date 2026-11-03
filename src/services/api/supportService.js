/**
 * Help & Support API Service Abstraction
 * Future endpoints for FAQs and customer support tickets.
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
    return apiClient.get('/support/tickets/my');
  },
};

export default supportService;

