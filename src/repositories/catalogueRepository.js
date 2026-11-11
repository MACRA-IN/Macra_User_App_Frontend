/**
 * Catalogue Repository
 * Retrieves categories and products controlled centrally by Macra Admin.
 */

import ENV from '../config/env';
import catalogueService from '../services/api/catalogueService';
import { MOCK_CATEGORIES, MOCK_PRODUCTS, MOCK_GUEST_BANNERS, MOCK_AUTH_BANNERS } from './mock/mockData';

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

let cachedCategories = null;
let cachedProducts = null;

export const catalogueRepository = {
  getCategories: async () => {
    if (!ENV.useMocks) {
      try {
        const res = await catalogueService.fetchCategories();
        if (res?.data) cachedCategories = res.data;
        return res;
      } catch (err) {
        if (cachedCategories) return { success: true, categories: cachedCategories, fromCache: true };
      }
    }
    await delay(150);
    // Enrich with dynamic item counts from MOCK_PRODUCTS
    const enriched = MOCK_CATEGORIES.map((cat) => {
      const count =
        cat.id === 'cat_all'
          ? MOCK_PRODUCTS.length
          : MOCK_PRODUCTS.filter((p) => p.categoryId === cat.id).length;
      return { ...cat, itemCount: count };
    });
    cachedCategories = enriched;
    return {
      success: true,
      categories: enriched,
    };
  },

  getProducts: async ({
    categoryId = 'cat_all',
    query = '',
    isVeg = null,
    kitchenId = null,
    page = 1,
    limit = 20,
    sortBy = 'default', // 'default' | 'price_asc' | 'price_desc' | 'calories_asc'
  } = {}) => {
    if (!ENV.useMocks) {
      try {
        const res = await catalogueService.fetchProducts({ categoryId, query });
        if (res?.data) cachedProducts = res.data;
        return res;
      } catch (err) {
        if (cachedProducts) return { success: true, products: cachedProducts, fromCache: true };
      }
    }
    await delay(200);
    let items = [...MOCK_PRODUCTS];

    // Filter by assigned kitchen if provided
    if (kitchenId) {
      items = items.filter(
        (p) => !p.availableKitchenIds || p.availableKitchenIds.includes(kitchenId)
      );
    }

    // Filter by Category
    if (categoryId && categoryId !== 'cat_all') {
      items = items.filter((p) => p.categoryId === categoryId);
    }

    // Filter by Dietary (Veg / Non-Veg)
    if (isVeg !== null) {
      items = items.filter((p) => p.isVeg === isVeg);
    }

    // Filter by Query (Name, Description, Tag, Ingredients)
    if (query && query.trim() !== '') {
      const q = query.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.tag && p.tag.toLowerCase().includes(q)) ||
          (p.ingredients && p.ingredients.some((ing) => ing.toLowerCase().includes(q)))
      );
    }

    // Sorting
    if (sortBy === 'price_asc') {
      items.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      items.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'calories_asc') {
      items.sort((a, b) => (a.calories || 9999) - (b.calories || 9999));
    }

    // Pagination
    const totalCount = items.length;
    const startIndex = (page - 1) * limit;
    const paginatedItems = items.slice(startIndex, startIndex + limit);

    return {
      success: true,
      products: paginatedItems,
      totalCount,
      page,
      hasMore: startIndex + limit < totalCount,
    };
  },

  getFeaturedProducts: async ({ kitchenId = null } = {}) => {
    await delay(150);
    let items = MOCK_PRODUCTS.filter((p) => p.isFeatured);
    if (kitchenId) {
      items = items.filter(
        (p) => !p.availableKitchenIds || p.availableKitchenIds.includes(kitchenId)
      );
    }
    return { success: true, products: items };
  },

  getPopularProducts: async ({ kitchenId = null } = {}) => {
    await delay(150);
    let items = MOCK_PRODUCTS.filter((p) => p.isPopular);
    if (kitchenId) {
      items = items.filter(
        (p) => !p.availableKitchenIds || p.availableKitchenIds.includes(kitchenId)
      );
    }
    return { success: true, products: items };
  },

  getRecommendedProducts: async ({ kitchenId = null } = {}) => {
    await delay(150);
    let items = MOCK_PRODUCTS.filter((p) => p.isRecommended);
    if (kitchenId) {
      items = items.filter(
        (p) => !p.availableKitchenIds || p.availableKitchenIds.includes(kitchenId)
      );
    }
    return { success: true, products: items };
  },

  getProductById: async (productId) => {
    if (!ENV.useMocks) {
      return catalogueService.fetchProductById(productId);
    }
    await delay(150);
    const product = MOCK_PRODUCTS.find((p) => p.id === productId);
    if (!product) {
      return { success: false, error: 'Meal not found in current catalogue.' };
    }
    return { success: true, product };
  },

  getFavourites: async (favouriteIds = []) => {
    await delay(150);
    if (!favouriteIds || favouriteIds.length === 0) {
      return { success: true, products: [] };
    }
    const items = MOCK_PRODUCTS.filter((p) => favouriteIds.includes(p.id));
    return { success: true, products: items };
  },

  getPromotionalBanners: async ({ isAuthenticated = false, dietaryPreference = null } = {}) => {
    await delay(100);
    const banners = isAuthenticated ? MOCK_AUTH_BANNERS : MOCK_GUEST_BANNERS;
    return { success: true, banners };
  },
};

export default catalogueRepository;

