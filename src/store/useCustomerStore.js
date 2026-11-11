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
import { Platform } from 'react-native';

export const useCustomerStore = create((set) => ({
  customer: null,
  isAuthenticated: false,
  authToken: null,

  // Selected delivery location (null until confirmed by user or live GPS)
  selectedLocation: null,

  // Detailed complete delivery address (House/Flat, Landmark, Label, etc.)
  selectedAddress: null,

  // Track previous kitchen to enable cart protection on address changes
  previousKitchenId: null,

  // Automatically assigned Macra kitchen (Read-only for customers; assigned based on confirmed location)
  assignedKitchen: null,

  // Customer saved favourite dishes
  favouriteIds: ['prod_1', 'prod_3'],

  // App-wide Vegetarian-only dietary filter toggle
  isVegOnly: false,

  // Saved addresses (empty array for real users; populated from Firestore/Address Book)
  savedAddresses: [],

  // Actions
  setCustomer: (customerData, token = null) =>
    set((state) => {
      const isDev =
        typeof __DEV__ !== 'undefined'
          ? Boolean(__DEV__)
          : process.env.NODE_ENV !== 'production';

      // In development test-runner environments, ensure fallback location and kitchen exist if null
      const devFallbackLocation =
        state.selectedLocation ||
        (isDev
          ? {
              id: 'loc_dev_default',
              label: 'Hyderabad Hub',
              addressLine: 'Hyderabad',
              area: 'Madhapur',
              city: 'Hyderabad',
              pincode: '500081',
              latitude: 17.4483,
              longitude: 78.3915,
            }
          : null);

      const devFallbackKitchen =
        state.assignedKitchen ||
        (isDev
          ? {
              id: 'kitchen_hyd_01',
              name: 'Macra Kitchen #1 (Madhapur Hub)',
              hubName: 'Madhapur Hub',
              distanceKm: 2.1,
              estimatedDeliveryMinutes: 25,
              isOpen: true,
              status: 'OPTIMAL',
            }
          : null);

      return {
        customer: customerData,
        isAuthenticated: !!customerData && !customerData.isGuest,
        authToken: token,
        selectedLocation: devFallbackLocation,
        assignedKitchen: devFallbackKitchen,
      };
    }),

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
    }),

  setIsVegOnly: (value) =>
    set({
      isVegOnly: !!value,
    }),

  toggleVegOnly: () =>
    set((state) => ({
      isVegOnly: !state.isVegOnly,
    })),

  updateProfile: (updates) =>
    set((state) => ({
      customer: state.customer ? { ...state.customer, ...updates } : null,
    })),

  logout: () =>
    set({
      customer: null,
      isAuthenticated: false,
      authToken: null,
    }),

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
        area: address.area || 'Madhapur',
        city: address.city || 'Hyderabad',
        pincode: address.pincode || '500081',
        latitude: address.latitude || 17.4483,
        longitude: address.longitude || 78.3915,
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
