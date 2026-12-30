/**
 * Zustand Cart Store
 * Manages customer basket, quantities, nutritional macro aggregates, and pricing breakdowns.
 *
 * Fee rules (GST, delivery, packaging, free-delivery threshold) are loaded from the server's
 * GET /pricing/config, so the cart shows what checkout will charge.
 * Macro metrics are calculated dynamically only for items that provide them.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_BILLING_CONFIG } from '../config/billingConfig';
import promotionsService from '../services/api/promotionsService';

export const useCartStore = create((set, get) => ({
  items: [], // Array of { id: string, cartItemId: string, product: object, quantity: number, customizations: array, unitPrice: number }
  cartKitchenId: null, // Kitchen hub from which items in cart originated
  appliedCoupon: null, // { code, type, discountValue, discountType, maxDiscount, minOrderAmount, computedDiscount, title }
  couponManuallyRemoved: false,
  billing: DEFAULT_BILLING_CONFIG, // live fee rules from GET /pricing/config

  /** Loads the fee rules admins set in Settings. Safe to call repeatedly. */
  loadBillingConfig: async () => {
    try {
      const config = await promotionsService.getPricingConfig();
      if (config && typeof config.deliveryFee === 'number') {
        set({
          billing: {
            deliveryFee: config.deliveryFee,
            freeDeliveryThreshold: config.freeDeliveryThreshold,
            packagingFee: config.packagingFee,
            gstRate: config.gstRate,
            currencySymbol: '₹',
          },
        });
      }
    } catch {
      // Keep the last known rules; the server recomputes the bill at checkout anyway.
    }
  },

  // Actions
  setCartKitchenId: (kitchenId) => set({ cartKitchenId: kitchenId }),

  applyCoupon: (coupon) => set({ appliedCoupon: coupon, couponManuallyRemoved: false }),
  removeCoupon: () => set({ appliedCoupon: null, couponManuallyRemoved: true }),

  /**
   * Cart & location protection:
   * Checks whether the newly assigned kitchen differs from the cart's kitchen.
   * If cart contains items and the kitchen changes, return true so screen prompts the customer.
   */
  checkKitchenMismatch: (newKitchenId) => {
    const currentKitchenId = get().cartKitchenId;
    const itemCount = get().getItemCount();
    if (itemCount === 0 || !currentKitchenId || !newKitchenId) {
      return false;
    }
    return currentKitchenId !== newKitchenId;
  },

  addItem: (
    product,
    quantity = 1,
    kitchenId = null,
    customizations = null,
    customizedUnitPrice = null
  ) => {
    if (!product || !product.id) return;

    set((state) => {
      const activeKitchenId = kitchenId || state.cartKitchenId || null;
      const unitPrice =
        customizedUnitPrice != null ? customizedUnitPrice : (product.price || 0);

      // Unique cart item identifier (distinguishes customized versions of same dish)
      const itemCartId =
        customizations && customizations.length > 0
          ? `${product.id}_${customizations.map((c) => c.id).sort().join('_')}`
          : product.id;

      const existingIndex = state.items.findIndex(
        (item) => item.cartItemId === itemCartId || item.id === itemCartId
      );

      if (existingIndex > -1) {
        const updatedItems = [...state.items];
        updatedItems[existingIndex] = {
          ...updatedItems[existingIndex],
          quantity: updatedItems[existingIndex].quantity + quantity,
        };
        return { items: updatedItems, cartKitchenId: activeKitchenId };
      }

      return {
        items: [
          ...state.items,
          {
            id: product.id,
            cartItemId: itemCartId,
            product,
            quantity,
            customizations: customizations || [],
            unitPrice,
          },
        ],
        cartKitchenId: activeKitchenId,
      };
    });
  },

  incrementItem: (itemId) => {
    set((state) => {
      const updatedItems = state.items.map((item) =>
        item.cartItemId === itemId || item.id === itemId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
      return { items: updatedItems };
    });
  },

  decrementItem: (itemId) => {
    set((state) => {
      const existing = state.items.find(
        (item) => item.cartItemId === itemId || item.id === itemId
      );
      if (!existing) return state;

      if (existing.quantity <= 1) {
        const nextItems = state.items.filter(
          (item) => item.cartItemId !== itemId && item.id !== itemId
        );
        return {
          items: nextItems,
          ...(nextItems.length === 0 ? { appliedCoupon: null, couponManuallyRemoved: false } : {}),
        };
      }

      return {
        items: state.items.map((item) =>
          item.cartItemId === itemId || item.id === itemId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        ),
      };
    });
  },

  removeItem: (itemId) => {
    set((state) => {
      const nextItems = state.items.filter(
        (item) => item.cartItemId !== itemId && item.id !== itemId
      );
      return {
        items: nextItems,
        ...(nextItems.length === 0 ? { appliedCoupon: null, couponManuallyRemoved: false } : {}),
      };
    });
  },

  updateQuantity: (itemId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(itemId);
      return;
    }
    set((state) => ({
      items: state.items.map((item) =>
        item.cartItemId === itemId || item.id === itemId
          ? { ...item, quantity }
          : item
      ),
    }));
  },

  updateItemCustomizations: (cartItemId, newCustomizations, newUnitPrice) => {
    set((state) => {
      const updatedItems = state.items.map((item) => {
        if (item.cartItemId === cartItemId || item.id === cartItemId) {
          const newItemCartId =
            newCustomizations && newCustomizations.length > 0
              ? `${item.product.id}_${newCustomizations.map((c) => c.id).sort().join('_')}`
              : item.product.id;

          return {
            ...item,
            cartItemId: newItemCartId,
            customizations: newCustomizations || [],
            unitPrice: newUnitPrice != null ? newUnitPrice : item.product.price,
          };
        }
        return item;
      });
      return { items: updatedItems };
    });
  },

  clearCart: () =>
    set({
      items: [],
      cartKitchenId: null,
      appliedCoupon: null,
      couponManuallyRemoved: false,
      checkoutAttempt: null,
    }),

  /**
   * Idempotency key for placing this exact basket. Retrying the same basket (e.g. after a
   * timeout) reuses the key, so the server returns the order it already created instead of
   * a duplicate. Any change to items, coupon, kitchen or address produces a new key.
   */
  checkoutAttempt: null, // { fingerprint, key }
  resetCheckoutAttempt: () => set({ checkoutAttempt: null }),
  getCheckoutKey: (addressId) => {
    const { items, appliedCoupon, cartKitchenId, checkoutAttempt } = get();
    const fingerprint = JSON.stringify([
      cartKitchenId,
      String(addressId ?? ''),
      appliedCoupon?.code || null,
      items.map((i) => [i.product?.id || i.id, i.quantity, (i.customizations || []).map((c) => c.id).sort()]),
    ]);
    if (checkoutAttempt?.fingerprint === fingerprint) return checkoutAttempt.key;
    const random = Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
    const key = `cod-${Date.now().toString(36)}-${random}`;
    set({ checkoutAttempt: { fingerprint, key } });
    return key;
  },

  // Selectors / Helpers
  getItemQuantity: (productId) => {
    // Sums quantity of product across any customizations
    return get()
      .items.filter((i) => i.id === productId || i.cartItemId === productId)
      .reduce((sum, i) => sum + i.quantity, 0);
  },

  getItemCount: () => {
    return get().items.reduce((total, item) => total + item.quantity, 0);
  },

  getSubtotal: () => {
    return get().items.reduce(
      (sum, item) =>
        sum +
        (item.unitPrice != null ? item.unitPrice : item.product.price || 0) *
          item.quantity,
      0
    );
  },

  getDiscountAmount: () => {
    const coupon = get().appliedCoupon;
    if (!coupon) return 0;
    const subtotal = get().getSubtotal();
    if (subtotal < (coupon.minOrderAmount || 0)) return 0;

    if (coupon.type === 'FREE_DELIVERY') {
      const fee = get().getDeliveryFee();
      return coupon.maxDiscount ? Math.min(fee, coupon.maxDiscount) : fee;
    }
    if (coupon.discountType === 'FLAT') {
      return Math.min(coupon.discountValue || 0, subtotal);
    }
    if (coupon.discountType === 'PERCENTAGE') {
      let discount = Math.round((subtotal * coupon.discountValue) / 100);
      if (coupon.maxDiscount) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
      return discount;
    }
    return coupon.computedDiscount || 0;
  },

  // Abstracted demo billing calculations
  getDeliveryFee: () => {
    const subtotal = get().getSubtotal();
    if (subtotal === 0) return 0;
    const { billing } = get();
    return subtotal >= billing.freeDeliveryThreshold ? 0 : billing.deliveryFee;
  },

  getTaxes: () => {
    const subtotal = get().getSubtotal();
    // GST is charged on the item subtotal (same rule as the server).
    return Math.round(subtotal * get().billing.gstRate * 100) / 100;
  },

  getPackagingFee: () => {
    const count = get().getItemCount();
    return count > 0 ? get().billing.packagingFee : 0;
  },

  getGrandTotal: () => {
    const subtotal = get().getSubtotal();
    if (subtotal === 0) return 0;
    const discounted = Math.max(0, subtotal - get().getDiscountAmount());
    return discounted + get().getDeliveryFee() + get().getTaxes() + get().getPackagingFee();
  },

  /**
   * Total macro aggregates across cart items that provide nutritional info.
   * Returns hasData: true only if at least one item provides macro metrics.
   */
  getNutritionalSummary: () => {
    let hasData = false;
    const totals = get().items.reduce(
      (acc, item) => {
        const qty = item.quantity;
        const p = item.product;
        if (p.calories != null || p.protein != null) {
          hasData = true;
          acc.calories += (Number(p.calories) || 0) * qty;
          acc.protein += (Number(p.protein) || 0) * qty;
          acc.carbs += (Number(p.carbs) || 0) * qty;
          acc.fats += (Number(p.fats ?? p.fat) || 0) * qty;
        }
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );

    const round1 = (v) => Math.round(v * 10) / 10;
    return {
      calories: Math.round(totals.calories),
      protein: round1(totals.protein),
      carbs: round1(totals.carbs),
      fats: round1(totals.fats),
      hasData,
    };
  },
}));

export default useCartStore;

// ---- Persistence: the basket survives app restarts and web reloads. Only the basket is saved
// (no prices are trusted from storage: the server recalculates everything at order placement).
const CART_KEY = 'macra.cart.v1';
let cartHydrated = false;

export async function hydrateCart() {
  if (cartHydrated) return;
  try {
    const raw = await AsyncStorage.getItem(CART_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    // Do not overwrite items added before hydration finished.
    if (saved && Array.isArray(saved.items) && useCartStore.getState().items.length === 0) {
      useCartStore.setState({
        items: saved.items.filter((i) => i && i.product && i.product.id && i.quantity > 0),
        cartKitchenId: saved.cartKitchenId ?? null,
        appliedCoupon: null,
        couponManuallyRemoved: false,
      });
    }
  } catch {
    // Corrupt or unavailable storage: start with an empty basket.
  } finally {
    cartHydrated = true;
  }
}

let saveTimer = null;
useCartStore.subscribe((state, prev) => {
  if (!cartHydrated) return;
  if (state.items === prev.items && state.cartKitchenId === prev.cartKitchenId) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const { items, cartKitchenId } = useCartStore.getState();
    AsyncStorage.setItem(CART_KEY, JSON.stringify({ items, cartKitchenId })).catch(() => {});
  }, 150);
});

