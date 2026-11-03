/**
 * Support Repository
 * Manages FAQ queries and customer support ticket submissions.
 */

import { MOCK_FAQS, MOCK_SUPPORT_TICKETS } from './mock/mockData';

let supportTickets = JSON.parse(JSON.stringify(MOCK_SUPPORT_TICKETS));

export const supportRepository = {
  /**
   * Fetch FAQs by category or all
   */
  getFaqs: async (category = 'ALL') => {
    await new Promise((resolve) => setTimeout(resolve, 80));
    if (category === 'ALL') {
      return [...MOCK_FAQS];
    }
    return MOCK_FAQS.filter((f) => f.category === category);
  },

  /**
   * Submit a new support ticket with input validation
   * @param {Object} data { category, subject, description, orderId }
   */
  submitTicket: async (data) => {
    await new Promise((resolve) => setTimeout(resolve, 150));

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

    const newTicket = {
      id: 'TKT-MCR-' + Math.floor(1000 + Math.random() * 9000),
      category: data.category,
      subject: trimmedSubject,
      description: trimmedDesc,
      orderId: data.orderId || null,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      estimatedResponseTime: 'Within 2 hours',
      isDemo: true,
    };

    supportTickets.unshift(newTicket);

    return {
      success: true,
      ticket: newTicket,
      message: 'Support ticket submitted successfully. Our Macra Care team will respond shortly.',
    };
  },

  /**
   * Get all tickets submitted by customer
   */
  getMyTickets: async () => {
    await new Promise((resolve) => setTimeout(resolve, 60));
    return JSON.parse(JSON.stringify(supportTickets));
  },

  /**
   * Reset tickets for testing
   */
  _reset: () => {
    supportTickets = [];
  },
};

export default supportRepository;

