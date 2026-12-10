/**
 * Catalogue Repository
 * Retrieves categories, products, and active campaigns from Macra backend APIs.
 */

import catalogueService from '../services/api/catalogueService';
import promotionsService from '../services/api/promotionsService';
import useCustomerStore from '../store/useCustomerStore';

function buildProductQuery({
  categoryId = 'cat_all',
  query = '',
  isVeg = null,
  kitchenId = null,
  page = 1,
  limit = 20,
  sortBy = 'default',
} = {}) {
  const params = { page, limit };
  if (kitchenId) params.kitchenId = kitchenId;
  else params.includeUnavailable = true;
  if (categoryId && categoryId !== 'cat_all') params.categoryId = categoryId;
  if (query && query.trim() !== '') params.search = query.trim();
  if (isVeg !== null && isVeg !== undefined) params.isVeg = isVeg;
  if (sortBy && sortBy !== 'default') params.sortBy = sortBy;
  return params;
}

export const catalogueRepository = {
  getCategories: async ({ kitchenId = null } = {}) => {
    const res = await catalogueService.fetchCategories(kitchenId ? { kitchenId } : undefined);
    const categories = Array.isArray(res?.categories) ? res.categories : [];
    return {
      success: true,
      categories,
      serviceability: res?.serviceability || null,
    };
  },

  getProducts: async ({
    categoryId = 'cat_all',
    query = '',
    isVeg = null,
    kitchenId = null,
    page = 1,
    limit = 20,
    sortBy = 'default',
  } = {}) => {
    const params = buildProductQuery({ categoryId, query, isVeg, kitchenId, page, limit, sortBy });
    const res = await catalogueService.fetchProducts(params);
    const products = Array.isArray(res?.products) ? res.products : [];
    const pagination = res?.pagination || {};
    return {
      success: true,
      products,
      totalCount: pagination.total ?? products.length,
      page: pagination.page ?? page,
      hasMore: Boolean(pagination.hasMore),
    };
  },

  getFeaturedProducts: async ({ kitchenId = null } = {}) => {
    const res = await catalogueRepository.getProducts({ kitchenId, limit: 50 });
    return {
      success: true,
      products: (res.products || []).filter((p) => p.isFeatured),
    };
  },

  getPopularProducts: async ({ kitchenId = null } = {}) => {
    const res = await catalogueRepository.getProducts({ kitchenId, limit: 50 });
    return {
      success: true,
      products: (res.products || []).filter((p) => p.isPopular),
    };
  },

  getRecommendedProducts: async ({ kitchenId = null } = {}) => {
    const res = await catalogueRepository.getProducts({ kitchenId, limit: 50 });
    const all = res.products || [];
    const recommended = all.filter((p) => !p.isFeatured && !p.isPopular);
    return {
      success: true,
      products: recommended.length > 0 ? recommended : all,
    };
  },

  getProductById: async (productId, kitchenId = null) => {
    const resolvedKitchenId = kitchenId || useCustomerStore.getState().assignedKitchen?.id || undefined;
    const res = await catalogueService.fetchProductById(productId, resolvedKitchenId);
    const product = res?.product || res?.data?.product || null;
    if (!product) {
      return { success: false, error: 'Meal not found in current catalogue.' };
    }
    return { success: true, product };
  },

  getFavourites: async (favouriteIds = [], kitchenId = null) => {
    if (!favouriteIds || favouriteIds.length === 0) {
      return { success: true, products: [] };
    }
    const res = await catalogueRepository.getProducts({ kitchenId, limit: 100 });
    const items = (res.products || []).filter((p) => favouriteIds.includes(p.id));
    return { success: true, products: items };
  },

  getPromotionalBanners: async ({ isAuthenticated = false } = {}) => {
    if (!isAuthenticated) return { success: true, banners: [] };
    try {
      const campaigns = await promotionsService.getActiveCampaigns();
      return { success: true, banners: Array.isArray(campaigns) ? campaigns : [] };
    } catch {
      return { success: true, banners: [] };
    }
  },
};

export default catalogueRepository;
