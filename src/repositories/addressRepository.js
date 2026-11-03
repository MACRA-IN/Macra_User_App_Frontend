/**
 * Address Repository
 * Manages customer saved delivery addresses with validation and automatic kitchen mapping.
 */

import { MOCK_SAVED_ADDRESSES } from './mock/mockData';
import { kitchenRepository } from './kitchenRepository';

let savedAddresses = JSON.parse(JSON.stringify(MOCK_SAVED_ADDRESSES));

export const addressRepository = {
  /**
   * Fetch all saved addresses for current customer
   */
  getAddresses: async () => {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return JSON.parse(JSON.stringify(savedAddresses));
  },

  /**
   * Get single address by ID
   */
  getAddressById: async (addressId) => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    const found = savedAddresses.find((a) => a.id === addressId);
    return found ? JSON.parse(JSON.stringify(found)) : null;
  },

  /**
   * Add a new saved address
   */
  addAddress: async (data) => {
    await new Promise((resolve) => setTimeout(resolve, 120));

    // Validations
    if (!data.houseNumber || !data.houseNumber.trim()) {
      return { success: false, error: 'House/Flat number is required.' };
    }
    if (!data.buildingName || !data.buildingName.trim()) {
      return { success: false, error: 'Building or Society name is required.' };
    }
    if (!data.area || !data.area.trim()) {
      return { success: false, error: 'Area/Locality is required.' };
    }
    if (!data.pincode || !/^\d{6}$/.test(data.pincode.trim())) {
      return { success: false, error: 'Valid 6-digit Hyderabad pincode is required.' };
    }

    const label = data.label || 'Home';
    const city = data.city || 'Hyderabad';
    const landmark = data.landmark ? data.landmark.trim() : '';
    const deliveryInstructions = data.deliveryInstructions ? data.deliveryInstructions.trim() : '';

    // Determine coordinates (sample Hyderabad coords or provided)
    const lat = data.latitude || 17.4483;
    const lng = data.longitude || 78.3915;

    // Automatic kitchen assignment based on coordinates
    const kitchenAssignment = await kitchenRepository.assignKitchen({
      latitude: lat,
      longitude: lng,
    });

    const formatted = `${data.houseNumber.trim()}, ${data.buildingName.trim()}${
      landmark ? ', ' + landmark : ''
    }, ${data.area.trim()}, ${city} - ${data.pincode.trim()}`;

    const newId = 'addr_' + Date.now();
    const shouldBeDefault = data.isDefault || savedAddresses.length === 0;

    if (shouldBeDefault) {
      savedAddresses = savedAddresses.map((a) => ({ ...a, isDefault: false }));
    }

    const newAddress = {
      id: newId,
      label,
      houseNumber: data.houseNumber.trim(),
      buildingName: data.buildingName.trim(),
      landmark,
      area: data.area.trim(),
      city,
      pincode: data.pincode.trim(),
      latitude: lat,
      longitude: lng,
      deliveryInstructions,
      isDefault: shouldBeDefault,
      assignedKitchenId: kitchenAssignment.assignedKitchen?.id || 'kitchen_hyd_01',
      assignedKitchenName: kitchenAssignment.assignedKitchen?.name || 'Macra Kitchen #1 (Madhapur Hub)',
      formattedAddress: formatted,
    };

    savedAddresses.push(newAddress);
    return {
      success: true,
      address: newAddress,
      assignedKitchen: kitchenAssignment.assignedKitchen,
    };
  },

  /**
   * Update an existing address
   */
  updateAddress: async (addressId, data) => {
    await new Promise((resolve) => setTimeout(resolve, 120));

    const index = savedAddresses.findIndex((a) => a.id === addressId);
    if (index === -1) {
      return { success: false, error: 'Address not found.' };
    }

    if (!data.houseNumber || !data.houseNumber.trim()) {
      return { success: false, error: 'House/Flat number is required.' };
    }
    if (!data.buildingName || !data.buildingName.trim()) {
      return { success: false, error: 'Building or Society name is required.' };
    }
    if (!data.area || !data.area.trim()) {
      return { success: false, error: 'Area/Locality is required.' };
    }
    if (!data.pincode || !/^\d{6}$/.test(data.pincode.trim())) {
      return { success: false, error: 'Valid 6-digit Hyderabad pincode is required.' };
    }

    const existing = savedAddresses[index];
    const lat = data.latitude || existing.latitude;
    const lng = data.longitude || existing.longitude;

    const kitchenAssignment = await kitchenRepository.assignKitchen({
      latitude: lat,
      longitude: lng,
    });

    const landmark = data.landmark !== undefined ? data.landmark.trim() : existing.landmark;
    const city = data.city || existing.city;
    const formatted = `${data.houseNumber.trim()}, ${data.buildingName.trim()}${
      landmark ? ', ' + landmark : ''
    }, ${data.area.trim()}, ${city} - ${data.pincode.trim()}`;

    if (data.isDefault) {
      savedAddresses = savedAddresses.map((a) => ({ ...a, isDefault: false }));
    }

    const updated = {
      ...existing,
      ...data,
      houseNumber: data.houseNumber.trim(),
      buildingName: data.buildingName.trim(),
      landmark,
      area: data.area.trim(),
      pincode: data.pincode.trim(),
      deliveryInstructions:
        data.deliveryInstructions !== undefined
          ? data.deliveryInstructions.trim()
          : existing.deliveryInstructions,
      assignedKitchenId: kitchenAssignment.assignedKitchen?.id || existing.assignedKitchenId,
      assignedKitchenName: kitchenAssignment.assignedKitchen?.name || existing.assignedKitchenName,
      formattedAddress: formatted,
    };

    savedAddresses[index] = updated;
    return {
      success: true,
      address: updated,
      assignedKitchen: kitchenAssignment.assignedKitchen,
    };
  },

  /**
   * Delete an address
   */
  deleteAddress: async (addressId) => {
    await new Promise((resolve) => setTimeout(resolve, 100));

    if (savedAddresses.length <= 1) {
      return { success: false, error: 'You must maintain at least one delivery address.' };
    }

    const target = savedAddresses.find((a) => a.id === addressId);
    if (!target) {
      return { success: false, error: 'Address not found.' };
    }

    savedAddresses = savedAddresses.filter((a) => a.id !== addressId);

    // If deleted was default, make the first one default
    if (target.isDefault && savedAddresses.length > 0) {
      savedAddresses[0].isDefault = true;
    }

    return { success: true, message: 'Address deleted successfully.' };
  },

  /**
   * Set address as default
   */
  setDefaultAddress: async (addressId) => {
    await new Promise((resolve) => setTimeout(resolve, 80));

    const found = savedAddresses.find((a) => a.id === addressId);
    if (!found) {
      return { success: false, error: 'Address not found.' };
    }

    savedAddresses = savedAddresses.map((a) => ({
      ...a,
      isDefault: a.id === addressId,
    }));

    return { success: true, address: { ...found, isDefault: true } };
  },

  /**
   * Reset saved addresses for testing
   */
  _reset: () => {
    savedAddresses = JSON.parse(JSON.stringify(MOCK_SAVED_ADDRESSES));
  },
};

export default addressRepository;

