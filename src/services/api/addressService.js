/**
 * Address API Service Abstraction
 * Future endpoints for customer address book management.
 */

import apiClient from './apiClient';

export const addressService = {
  fetchAddresses: () => {
    return apiClient.get('/customer/addresses');
  },

  createAddress: (addressPayload) => {
    return apiClient.post('/customer/addresses', addressPayload);
  },

  updateAddress: (addressId, addressPayload) => {
    return apiClient.put(`/customer/addresses/${addressId}`, addressPayload);
  },

  deleteAddress: (addressId) => {
    return apiClient.delete(`/customer/addresses/${addressId}`);
  },

  setDefaultAddress: (addressId) => {
    return apiClient.post(`/customer/addresses/${addressId}/set-default`);
  },
};

export default addressService;

