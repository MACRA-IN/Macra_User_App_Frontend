/**
 * Address Repository
 * Manages customer saved delivery addresses through /users/me/addresses.
 */

import addressService from '../services/api/addressService';
import useCustomerStore from '../store/useCustomerStore';

const PLACEHOLDER_NAMES = new Set(['member', 'customer', 'macra member', 'macra customer']);

function realPersonName(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed || PLACEHOLDER_NAMES.has(trimmed.toLowerCase())) return '';
  return trimmed;
}

/**
 * Waits for the stored login to be restored first: a screen opened straight after launch (or a web refresh)
 * would otherwise see "signed out" for a moment and show an empty list.
 */
async function hasAuthenticatedSession() {
  const store = useCustomerStore.getState();
  if (!store.sessionRestored && typeof store.restoreSession === 'function') {
    await store.restoreSession().catch(() => {});
  }
  const { isAuthenticated, authToken, customer } = useCustomerStore.getState();
  return Boolean(isAuthenticated && authToken && !customer?.isGuest);
}

function mapApiAddress(addr) {
  if (!addr) return null;
  const line1 = addr.addressLine1 || '';
  const line2 = addr.addressLine2 || '';
  const parts = [line1, line2, addr.landmark, addr.city, addr.postalCode].filter(Boolean);
  return {
    id: String(addr.id),
    label: addr.label || 'Home',
    recipientName: realPersonName(addr.recipientName),
    recipientPhone: addr.recipientPhone || '',
    addressLine1: line1,
    addressLine2: line2,
    houseNumber: line1,
    buildingName: line2,
    area: line2 || addr.city || '',
    landmark: addr.landmark || '',
    city: addr.city || 'Hyderabad',
    state: addr.state || 'Telangana',
    pincode: addr.postalCode || '',
    postalCode: addr.postalCode || '',
    latitude: addr.latitude != null ? Number(addr.latitude) : null,
    longitude: addr.longitude != null ? Number(addr.longitude) : null,
    deliveryInstructions: addr.deliveryInstructions || '',
    isDefault: Boolean(addr.isDefault),
    formattedAddress: parts.join(', '),
    createdAt: addr.createdAt,
    updatedAt: addr.updatedAt,
  };
}

// Server faults (5xx) and network drops get a plain message; 4xx messages explain what to fix.
function friendlyAddressError(error, fallback) {
  if (error?.isNetworkError) return 'No internet connection. Check your connection and try again.';
  if (!error?.statusCode || error.statusCode >= 500) return fallback;
  return error?.message || fallback;
}

function buildApiPayload(data, partial = false) {
  const { customer } = useCustomerStore.getState();
  const payload = {};

  if (data.label !== undefined) payload.label = String(data.label).trim() || 'Home';
  else if (!partial) payload.label = 'Home';

  const recipientName =
    realPersonName(data.recipientName) ||
    realPersonName(data.receiverName) ||
    realPersonName(customer?.name) ||
    'Customer';
  if (data.recipientName !== undefined || data.receiverName !== undefined || !partial) {
    payload.recipientName = String(recipientName).trim();
  }

  const recipientPhone = data.recipientPhone ?? data.receiverPhone ?? customer?.phone;
  if (recipientPhone) {
    payload.recipientPhone = String(recipientPhone).trim();
  }

  const addressLine1 =
    data.addressLine1 ||
    [data.houseNumber, data.buildingName].map((s) => (s || '').trim()).filter(Boolean).join(', ');
  if (addressLine1 || !partial) {
    payload.addressLine1 = addressLine1;
  }

  const addressLine2 = data.addressLine2 ?? data.area;
  if (addressLine2 !== undefined) {
    payload.addressLine2 = String(addressLine2).trim() || null;
  }

  if (data.landmark !== undefined) payload.landmark = String(data.landmark).trim() || null;
  if (data.city !== undefined || !partial) payload.city = (data.city || 'Hyderabad').trim();
  if (data.state !== undefined || !partial) payload.state = (data.state || 'Telangana').trim();

  const postalCode = data.postalCode ?? data.pincode;
  if (postalCode !== undefined) payload.postalCode = String(postalCode).trim();

  if (data.deliveryInstructions !== undefined) {
    payload.deliveryInstructions = String(data.deliveryInstructions).trim() || null;
  }
  if (data.placeId !== undefined) {
    payload.placeId = data.placeId ? String(data.placeId).trim() : null;
  }

  const lat = data.latitude ?? data.lat;
  const lng = data.longitude ?? data.lng;
  if (lat !== undefined && lng !== undefined && lat !== null && lng !== null) {
    payload.latitude = Number(lat);
    payload.longitude = Number(lng);
  }

  if (data.isDefault !== undefined) {
    payload.isDefault = Boolean(data.isDefault);
  }

  return payload;
}

export const addressRepository = {
  getAddresses: async () => {
    if (!(await hasAuthenticatedSession())) return [];
    const res = await addressService.fetchAddresses();
    const list = Array.isArray(res?.addresses) ? res.addresses : [];
    return list.map(mapApiAddress).filter(Boolean);
  },

  getAddressById: async (addressId) => {
    const list = await addressRepository.getAddresses();
    return list.find((a) => a.id === String(addressId)) || null;
  },

  addAddress: async (data) => {
    if (!(await hasAuthenticatedSession())) {
      return { success: false, error: 'Please sign in to save delivery addresses.' };
    }
    if (!data?.houseNumber?.trim() && !data?.addressLine1?.trim()) {
      return { success: false, error: 'House/Flat number is required.' };
    }
    if (!data?.area?.trim() && !data?.addressLine2?.trim()) {
      return { success: false, error: 'Area/Locality is required.' };
    }
    const pincode = String(data?.postalCode ?? data?.pincode ?? '').trim();
    if (!/^\d{6}$/.test(pincode)) {
      return { success: false, error: 'Valid 6-digit pincode is required.' };
    }

    try {
      const res = await addressService.createAddress(buildApiPayload(data, false));
      const created = mapApiAddress(res?.address || res?.data?.address);
      return { success: true, address: created, message: 'Address saved successfully.' };
    } catch (error) {
      return { success: false, error: friendlyAddressError(error, 'We could not save this address. Please try again.') };
    }
  },

  updateAddress: async (addressId, updates) => {
    if (!(await hasAuthenticatedSession())) {
      return { success: false, error: 'Please sign in to update addresses.' };
    }
    try {
      const res = await addressService.updateAddress(addressId, buildApiPayload(updates, true));
      const updated = mapApiAddress(res?.address || res?.data?.address);
      return { success: true, address: updated, message: 'Address updated successfully.' };
    } catch (error) {
      return { success: false, error: friendlyAddressError(error, 'We could not update this address. Please try again.') };
    }
  },

  deleteAddress: async (addressId) => {
    if (!(await hasAuthenticatedSession())) {
      return { success: false, error: 'Please sign in to delete addresses.' };
    }
    try {
      await addressService.deleteAddress(addressId);
      return { success: true };
    } catch (error) {
      return { success: false, error: error?.message || 'Failed to delete address.' };
    }
  },

  setDefaultAddress: async (addressId) => {
    if (!(await hasAuthenticatedSession())) {
      return { success: false, error: 'Please sign in to update default address.' };
    }
    try {
      const res = await addressService.setDefaultAddress(addressId);
      const updated = mapApiAddress(res?.address || res?.data?.address);
      return { success: true, address: updated };
    } catch (error) {
      return { success: false, error: error?.message || 'Failed to set default address.' };
    }
  },
};

export default addressRepository;
