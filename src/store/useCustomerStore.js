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

const isWeb = Platform.OS === 'web';

export const useCustomerStore = create((set) => ({
  customer: isWeb ? null : {
    id: 'cust_hyd_001',
    name: 'Arjun Reddy',
    phone: '+91 98765 43210',
    email: 'arjun.reddy@example.com',
    dietaryPreference: 'High Protein Nutrition',
    memberSince: 'October 2026',
    avatarUri: null,
  },
  isAuthenticated: !isWeb,
  authToken: isWeb ? null : 'mock_jwt_token_hyd_001',

  // Selected delivery location (Configurable Hyderabad sample)
  selectedLocation: {
    id: 'loc_hyd_1',
    label: 'Madhapur / HITEC City',
    addressLine: 'Image Gardens Road, VIP Hills, Madhapur',
    area: 'Madhapur',
    city: 'Hyderabad',
    pincode: '500081',
    latitude: 17.4483,
    longitude: 78.3915,
  },

  // Detailed complete delivery address (House/Flat, Landmark, Label, etc.)
  selectedAddress: {
    id: 'addr_default_hyd',
    houseNumber: 'Flat 402',
    buildingName: 'Signature Towers',
    landmark: 'Near Image Gardens',
    area: 'Madhapur',
    city: 'Hyderabad',
    pincode: '500081',
    label: 'Home',
    deliveryInstructions: 'Leave with security guard if unavailable',
    latitude: 17.4483,
    longitude: 78.3915,
    formattedAddress: 'Flat 402, Signature Towers, Near Image Gardens, Madhapur, Hyderabad - 500081',
  },

  // Track previous kitchen to enable cart protection on address changes
  previousKitchenId: null,

  // Automatically assigned Macra kitchen (Read-only for customers; mock sample)
  assignedKitchen: {
    id: 'kitchen_hyd_01',
    name: 'Macra Kitchen #1 (Madhapur Hub)',
    hubName: 'Madhapur Hub',
    distanceKm: 2.1,
    estimatedDeliveryMinutes: 25,
    isOpen: true,
    status: 'OPTIMAL',
  },

  // Customer saved favourite dishes
  favouriteIds: ['prod_1', 'prod_3'],

  // App-wide Vegetarian-only dietary filter toggle
  isVegOnly: false,

  savedAddresses: [
    {
      id: 'addr_1',
      label: 'Home',
      addressLine: 'Flat 402, Signature Towers, Madhapur',
      city: 'Hyderabad',
      pincode: '500081',
      latitude: 17.4483,
      longitude: 78.3915,
      isDefault: true,
    },
    {
      id: 'addr_2',
      label: 'Office',
      addressLine: 'Building 12B, Mindspace IT Park, HITEC City',
      city: 'Hyderabad',
      pincode: '500081',
      latitude: 17.4401,
      longitude: 78.3809,
      isDefault: false,
    },
  ],

  // Actions
  setCustomer: (customerData, token = null) =>
    set({
      customer: customerData,
      isAuthenticated: !!customerData && !customerData.isGuest,
      authToken: token,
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
