/**
 * Catalogue API Service Abstraction
 * Fetches menus, nutritional details, and pricing controlled centrally by Macra Admin.
 */

import apiClient from './apiClient';

export const catalogueService = {
  fetchCategories: (params = {}) => {
    return apiClient.get('/catalogue/categories', { params });
  },

  fetchProducts: (params = {}) => {
    return apiClient.get('/catalogue/products', { params });
  },

  fetchProductById: (productId, kitchenId = null) => {
    return apiClient.get(`/catalogue/products/${productId}`, {
      params: kitchenId ? { kitchenId } : undefined,
    });
  },

  searchProducts: (query) => {
    return apiClient.get('/catalogue/products', { params: { search: query } });
  },
};

export default catalogueService;
