/**
 * Address API Service Abstraction
 * Future endpoints for customer address book management.
 */

import apiClient from './apiClient';

export const addressService = {
  fetchAddresses: () => {
    return apiClient.get('/users/me/addresses');
  },

  createAddress: (addressPayload) => {
    return apiClient.post('/users/me/addresses', addressPayload);
  },

  updateAddress: (addressId, addressPayload) => {
    return apiClient.patch(`/users/me/addresses/${addressId}`, addressPayload);
  },

  deleteAddress: (addressId) => {
    return apiClient.delete(`/users/me/addresses/${addressId}`);
  },

  setDefaultAddress: (addressId) => {
    return apiClient.post(`/users/me/addresses/${addressId}/default`);
  },
};

export default addressService;

