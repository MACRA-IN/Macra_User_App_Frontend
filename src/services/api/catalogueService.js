/**
 * Catalogue API Service Abstraction
 * Fetches menus, nutritional details, and pricing controlled centrally by Macra Admin.
 */

import apiClient from './apiClient';

export const catalogueService = {
  fetchCategories: () => {
    return apiClient.get('/catalogue/categories');
  },

  fetchProducts: (params = {}) => {
    return apiClient.get('/catalogue/products', { params });
  },

  fetchProductById: (productId) => {
    return apiClient.get(`/catalogue/products/${productId}`);
  },

  searchProducts: (query) => {
    return apiClient.get('/catalogue/search', { params: { q: query } });
  },
};

export default catalogueService;

