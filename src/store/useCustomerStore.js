/**
 * Zustand Customer Store
 * Manages customer identity, authentication state, delivery address,
 * and automatically assigned kitchen.
 *
 * NOTE: Macra customers CANNOT manually select a kitchen.
 * Kitchen assignment is determined automatically based on geographic coordinates,
 * capacity, and operational routing by the backend.
 */

import { create } from 'zustand';
import { clearSession, loadSession, saveSession } from '../services/session/sessionStore';

export const useCustomerStore = create((set, get) => ({
  customer: null,
  isAuthenticated: false,
  authToken: null,
  refreshToken: null,
  // false until the stored session (if any) has been read at launch
  sessionRestored: false,

  // Selected delivery location (null until confirmed by user or live GPS)
  selectedLocation: null,

  // Detailed complete delivery address (House/Flat, Landmark, Label, etc.)
  selectedAddress: null,

  // Track previous kitchen to enable cart protection on address changes
  previousKitchenId: null,

  // Automatically assigned Macra kitchen (Read-only for customers; assigned based on confirmed location)
  assignedKitchen: null,

  // Customer saved favourite dishes
  favouriteIds: [],

  // App-wide Vegetarian-only dietary filter toggle
  isVegOnly: false,

  // Saved addresses (empty array for real users; populated from Backend/Address Book)
  savedAddresses: [],

  // Actions
  // token === undefined or refreshToken === undefined keeps the current value (profile updates).
  // Pass null explicitly to clear a token.
  setCustomer: (customerData, token = undefined, refreshToken = undefined) => {
    set((state) => ({
      customer: customerData,
      isAuthenticated: !!customerData && !customerData.isGuest,
      authToken: token === undefined ? state.authToken : token,
      refreshToken: refreshToken === undefined ? state.refreshToken : refreshToken,
    }));
    const { customer, authToken, refreshToken: stored, isAuthenticated } = get();
    if (isAuthenticated && stored) saveSession({ customer, accessToken: authToken, refreshToken: stored });
  },

  /** New tokens from /auth/refresh (rotated: the old refresh token is now invalid). */
  setTokens: (accessToken, refreshToken) => {
    set({ authToken: accessToken, refreshToken });
    const { customer, isAuthenticated } = get();
    if (isAuthenticated && refreshToken) saveSession({ customer, accessToken, refreshToken });
  },

  /**
   * Reads the stored session at launch. Does not call the network: the first API call refreshes the
   * access token if it has expired, and a rejected refresh signs the customer out.
   */
  restoreSession: async () => {
    if (get().sessionRestored) return get().isAuthenticated;
    const stored = await loadSession();
    if (stored && !get().isAuthenticated) {
      set({
        customer: { ...stored.customer, isGuest: false },
        isAuthenticated: true,
        authToken: stored.accessToken || null,
        refreshToken: stored.refreshToken,
      });
    }
    set({ sessionRestored: true });
    return get().isAuthenticated;
  },

  setGuestSession: () =>
    set({
      customer: {
        id: 'guest_user',
        name: 'Guest Diner',
        phone: '',
        isGuest: true,
      },
      isAuthenticated: false,
      authToken: null,
      refreshToken: null,
    }),

  setIsVegOnly: (value) =>
    set({
      isVegOnly: !!value,
    }),

  toggleVegOnly: () =>
    set((state) => ({
      isVegOnly: !state.isVegOnly,
    })),

  updateProfile: (updates) => {
    set((state) => ({
      customer: state.customer ? { ...state.customer, ...updates } : null,
    }));
    const { customer, authToken, refreshToken, isAuthenticated } = get();
    if (isAuthenticated && refreshToken) saveSession({ customer, accessToken: authToken, refreshToken });
  },

  // Clears every piece of account data held on the device; the account itself stays on the server.
  logout: () => {
    clearSession();
    try {
      const socketMod = require('../services/socket/orderSocketService');
      if (typeof socketMod?.disconnectOrderSocket === 'function') socketMod.disconnectOrderSocket();
    } catch {}
    set({
      customer: null,
      isAuthenticated: false,
      authToken: null,
      refreshToken: null,
      selectedAddress: null,
      savedAddresses: [],
      favouriteIds: [],
    });
  },

  setSelectedLocation: (location) =>
    set({
      selectedLocation: location,
    }),

  setSelectedAddress: (address) =>
    set((state) => ({
      selectedAddress: address,
      selectedLocation: {
        id: address.id || 'loc_' + Date.now(),
        label: address.buildingName ? `${address.buildingName}, ${address.area}` : address.area,
        addressLine: address.formattedAddress || `${address.houseNumber || ''} ${address.buildingName || ''}, ${address.area}`,
        // No invented fallbacks: an address without coordinates must be pinned before checkout.
        area: address.area || '',
        city: address.city || '',
        pincode: address.pincode || '',
        latitude: address.latitude ?? null,
        longitude: address.longitude ?? null,
      },
    })),

  // Automatic kitchen assignment action (called after location update)
  setAssignedKitchen: (kitchen) =>
    set((state) => ({
      previousKitchenId: state.assignedKitchen?.id || null,
      assignedKitchen: kitchen,
    })),

  addSavedAddress: (newAddress) =>
    set((state) => ({
      savedAddresses: [...state.savedAddresses, newAddress],
    })),

  setSavedAddresses: (addresses) =>
    set({
      savedAddresses: addresses,
    }),

  updateSavedAddress: (updatedAddress) =>
    set((state) => ({
      savedAddresses: state.savedAddresses.map((a) =>
        a.id === updatedAddress.id ? updatedAddress : a
      ),
    })),

  deleteSavedAddress: (addressId) =>
    set((state) => ({
      savedAddresses: state.savedAddresses.filter((a) => a.id !== addressId),
    })),

  setDefaultSavedAddress: (addressId) =>
    set((state) => ({
      savedAddresses: state.savedAddresses.map((a) => ({
        ...a,
        isDefault: a.id === addressId,
      })),
    })),

  toggleFavourite: (productId) =>
    set((state) => {
      const exists = state.favouriteIds.includes(productId);
      return {
        favouriteIds: exists
          ? state.favouriteIds.filter((id) => id !== productId)
          : [...state.favouriteIds, productId],
      };
    }),
}));

export default useCustomerStore;
