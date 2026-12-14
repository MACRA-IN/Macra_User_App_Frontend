/**
 * Fees, coupons, in-app campaigns and "deliver to my area" requests (macra-server /api/v1).
 */
import apiClient from './apiClient';

export const promotionsService = {
  /** { currency, deliveryFee, freeDeliveryThreshold, packagingFee, gstRate } in rupees. */
  getPricingConfig: () => apiClient.get('/pricing/config'),

  getCoupons: () => apiClient.get('/coupons').then((res) => (Array.isArray(res?.coupons) ? res.coupons : [])),

  /** Throws with the server's message when the coupon doesn't apply. */
  validateCoupon: (code, subtotal, deliveryFee) =>
    apiClient.post('/coupons/validate', { code, subtotal, deliveryFee }),

  getActiveCampaigns: () =>
    apiClient.get('/campaigns/active').then((res) => (Array.isArray(res?.campaigns) ? res.campaigns : [])),

  recordCampaignEvent: (campaignId, type) => apiClient.post(`/campaigns/${campaignId}/events`, { type }),

  checkExpansionStatus: (params = {}) =>
    apiClient.get('/expansion/requests/check', { params }),

  submitExpansionRequest: (request) => apiClient.post('/expansion/requests', request),
};

export default promotionsService;
