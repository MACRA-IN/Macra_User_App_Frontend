/**
 * Catalogue Repository
 * Retrieves categories, products, and active campaigns from Macra backend APIs.
 */

import catalogueService from '../services/api/catalogueService';
import promotionsService from '../services/api/promotionsService';
import useCustomerStore from '../store/useCustomerStore';

const CACHE_TTL_MS = 30000;
const categoriesCache = new Map();
const productsCache = new Map();
const inFlightCategories = new Map();
const inFlightProducts = new Map();

function moneyAmount(value) {
  if (value && typeof value === 'object') {
    const n = Number(value.amount ?? 0);
    return Number.isFinite(n) ? n : 0;
  }
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function normalizeProduct(product) {
  if (!product || typeof product !== 'object') return product;
  const priceMeta =
    product.price && typeof product.price === 'object'
      ? product.price
      : product.basePrice && typeof product.basePrice === 'object'
        ? product.basePrice
        : null;
  const numericPrice = moneyAmount(product.price ?? product.basePrice);
  const customizationGroups = Array.isArray(product.customizationGroups)
    ? product.customizationGroups.map((group) => ({
        ...group,
        type:
          group.type ||
          (String(group.selectionType || '').toUpperCase() === 'SINGLE' ? 'single' : 'multi'),
        options: Array.isArray(group.options)
          ? group.options.map((opt) => ({
              ...opt,
              price: typeof opt.price === 'number' ? opt.price : moneyAmount(opt.priceDelta ?? opt.price),
            }))
          : [],
      }))
    : product.customizationGroups;

  const nutrition = product.nutrition && typeof product.nutrition === 'object' ? product.nutrition : {};
  const isAvailable =
    product.availability && typeof product.availability === 'object'
      ? product.availability.isAvailable !== false
      : product.isAvailable !== false;

  const rawIngredients = Array.isArray(product.ingredients) ? product.ingredients : [];
  const ingredients = rawIngredients
    .map((ing) => {
      if (typeof ing === 'string') return ing.trim();
      if (!ing || typeof ing !== 'object') return '';
      const name = String(ing.name || ing.label || '').trim();
      const qtyNum = Number(ing.quantity);
      const qtyText =
        ing.quantity != null && ing.quantity !== '' && (!Number.isNaN(qtyNum) ? qtyNum > 0 : true)
          ? `${ing.quantity}${ing.unit ? ` ${ing.unit}` : ''}`.trim()
          : '';
      return [name, qtyText].filter(Boolean).join(' · ');
    })
    .filter(Boolean);

  const rawAllergens = Array.isArray(product.allergens)
    ? product.allergens
        .map((a) => (typeof a === 'string' ? a.trim() : String(a?.name || a?.allergen || '').trim()))
        .filter(Boolean)
    : [];
  const ingredientAllergens = rawIngredients
    .map((ing) => (ing && typeof ing === 'object' ? String(ing.allergen || '').trim() : ''))
    .filter(Boolean);
  const allergens = [...new Set([...rawAllergens, ...ingredientAllergens])];

  return {
    ...product,
    description: product.description || product.shortDescription || '',
    price: numericPrice,
    priceMeta,
    currency: priceMeta?.currency || product.currency || 'INR',
    image: product.image || product.imageUrl || null,
    categoryName: product.categoryName || product.category?.name || null,
    calories: product.calories ?? nutrition.calories ?? null,
    protein: product.protein ?? nutrition.protein ?? null,
    carbs: product.carbs ?? nutrition.carbs ?? null,
    fats: product.fats ?? nutrition.fats ?? null,
    fiber: product.fiber ?? nutrition.fiber ?? null,
    ingredients,
    ingredientDetails: rawIngredients,
    allergens,
    isAvailable,
    ...(customizationGroups !== undefined ? { customizationGroups } : {}),
  };
}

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
  clearCache: () => {
    categoriesCache.clear();
    productsCache.clear();
  },

  getCategories: async ({ kitchenId = null, forceRefresh = false } = {}) => {
    const key = kitchenId || 'all';
    const cached = !forceRefresh && categoriesCache.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.value;
    }
    if (!forceRefresh && inFlightCategories.has(key)) {
      return inFlightCategories.get(key);
    }

    const req = catalogueService
      .fetchCategories(kitchenId ? { kitchenId } : undefined)
      .then((res) => {
        const categories = Array.isArray(res?.categories) ? res.categories : [];
        const value = {
          success: true,
          categories,
          serviceability: res?.serviceability || null,
        };
        categoriesCache.set(key, { ts: Date.now(), value });
        return value;
      })
      .catch((err) => {
        // Offline / slow-network fallback: show last-known cached categories instead of a blank error screen.
        const stale = categoriesCache.get(key);
        if (stale?.value) {
          return { ...stale.value, isStale: true };
        }
        throw err;
      })
      .finally(() => {
        inFlightCategories.delete(key);
      });

    inFlightCategories.set(key, req);
    return req;
  },

  getProducts: async ({
    categoryId = 'cat_all',
    query = '',
    isVeg = null,
    kitchenId = null,
    page = 1,
    limit = 20,
    sortBy = 'default',
    forceRefresh = false,
  } = {}) => {
    const params = buildProductQuery({ categoryId, query, isVeg, kitchenId, page, limit, sortBy });
    const key = JSON.stringify(params);

    if (!forceRefresh && !params.search) {
      const cached = productsCache.get(key);
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
        return cached.value;
      }
    }
    if (!forceRefresh && inFlightProducts.has(key)) {
      return inFlightProducts.get(key);
    }

    const req = catalogueService
      .fetchProducts(params)
      .then((res) => {
        const rawProducts = Array.isArray(res?.products) ? res.products : [];
        const products = rawProducts.map(normalizeProduct);
        const pagination = res?.pagination || {};
        const value = {
          success: true,
          products,
          totalCount: pagination.total ?? products.length,
          page: pagination.page ?? page,
          hasMore: Boolean(pagination.hasMore),
        };
        if (!params.search) {
          productsCache.set(key, { ts: Date.now(), value });
        }
        return value;
      })
      .catch((err) => {
        // Offline / slow-network fallback: show last-known cached menu instead of a blank error screen.
        if (!params.search) {
          const stale = productsCache.get(key);
          if (stale?.value) {
            return { ...stale.value, isStale: true };
          }
        }
        throw err;
      })
      .finally(() => {
        inFlightProducts.delete(key);
      });

    inFlightProducts.set(key, req);
    return req;
  },

  getFeaturedProducts: async ({ kitchenId = null, forceRefresh = false } = {}) => {
    const res = await catalogueRepository.getProducts({ kitchenId, limit: 50, forceRefresh });
    return {
      success: true,
      products: (res.products || []).filter((p) => p.isFeatured),
    };
  },

  getPopularProducts: async ({ kitchenId = null, forceRefresh = false } = {}) => {
    const res = await catalogueRepository.getProducts({ kitchenId, limit: 50, forceRefresh });
    return {
      success: true,
      products: (res.products || []).filter((p) => p.isPopular),
    };
  },

  getRecommendedProducts: async ({ kitchenId = null, forceRefresh = false } = {}) => {
    const res = await catalogueRepository.getProducts({ kitchenId, limit: 50, forceRefresh });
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
    const rawProduct = res?.product || res?.data?.product || null;
    if (!rawProduct) {
      return { success: false, error: 'Meal not found in current catalogue.' };
    }
    return { success: true, product: normalizeProduct(rawProduct) };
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
