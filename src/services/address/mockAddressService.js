/**
 * Mock Address Service Implementation
 * In-memory address storage for Phase 1 development and testing.
 */

import { AddressServiceInterface } from './addressServiceInterface';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

const INITIAL_MOCK_ADDRESSES = [
  {
    id: 'addr_mock_1',
    label: 'Home',
    flat: 'Flat 402, Tower B',
    floor: '4th Floor',
    building: 'My Home Bhooja',
    landmark: 'Opposite Bio-Diversity Park',
    lat: 17.4385,
    lng: 78.3812,
    formattedAddress: 'Flat 402, Tower B, My Home Bhooja, Madhapur, Hyderabad - 500081',
    area: 'Madhapur',
    city: 'Hyderabad',
    pincode: '500081',
    receiverName: 'Rohan Sharma',
    receiverPhone: '9876543210',
    isDefault: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'addr_mock_2',
    label: 'Office',
    flat: 'Floor 8, Desk 814',
    floor: '8th Floor',
    building: 'Mindspace IT Park, Building 12D',
    landmark: 'Near Inorbit Mall',
    lat: 17.4411,
    lng: 78.3789,
    formattedAddress: 'Floor 8, Building 12D, Mindspace IT Park, Hitec City, Hyderabad - 500081',
    area: 'Hitec City',
    city: 'Hyderabad',
    pincode: '500081',
    receiverName: 'Rohan Sharma',
    receiverPhone: '9876543210',
    isDefault: false,
    createdAt: new Date().toISOString(),
  },
];

export class MockAddressService extends AddressServiceInterface {
  constructor() {
    super();
    this.addressesByUser = new Map();
  }

  _getUserAddresses(uid = 'default') {
    if (!this.addressesByUser.has(uid)) {
      this.addressesByUser.set(uid, [...INITIAL_MOCK_ADDRESSES]);
    }
    return this.addressesByUser.get(uid);
  }

  async getAddresses(uid) {
    await delay(180);
    return {
      success: true,
      addresses: [...this._getUserAddresses(uid)],
    };
  }

  async addAddress(uid, addressData) {
    await delay(250);
    const list = this._getUserAddresses(uid);

    if (list.length >= 10) {
      return {
        success: false,
        error: 'MAX_LIMIT_REACHED',
        message: 'Maximum limit of 10 saved addresses reached. Please delete an older address.',
      };
    }

    const newAddress = {
      id: `addr_${Date.now()}`,
      label: addressData.label || 'Home',
      flat: addressData.flat || '',
      floor: addressData.floor || '',
      building: addressData.building || '',
      landmark: addressData.landmark || '',
      lat: Number(addressData.lat || 17.4483),
      lng: Number(addressData.lng || 78.3915),
      formattedAddress: addressData.formattedAddress || 'Hyderabad',
      area: addressData.area || 'Madhapur',
      city: addressData.city || 'Hyderabad',
      pincode: addressData.pincode || '500081',
      receiverName: addressData.receiverName || '',
      receiverPhone: addressData.receiverPhone || '',
      deliveryInstructions: addressData.deliveryInstructions || '',
      isDefault: Boolean(addressData.isDefault || list.length === 0),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (newAddress.isDefault) {
      list.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    list.unshift(newAddress);
    return { success: true, address: newAddress };
  }

  async updateAddress(uid, addressId, updates) {
    await delay(200);
    const list = this._getUserAddresses(uid);
    const index = list.findIndex((a) => a.id === addressId);

    if (index === -1) {
      return { success: false, error: 'NOT_FOUND', message: 'Address not found.' };
    }

    if (updates.isDefault) {
      list.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    list[index] = {
      ...list[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return { success: true, address: list[index] };
  }

  async deleteAddress(uid, addressId) {
    await delay(200);
    const list = this._getUserAddresses(uid);
    const filtered = list.filter((a) => a.id !== addressId);
    this.addressesByUser.set(uid, filtered);
    return { success: true };
  }

  async setDefaultAddress(uid, addressId) {
    await delay(150);
    const list = this._getUserAddresses(uid);
    list.forEach((addr) => {
      addr.isDefault = addr.id === addressId;
    });
    return { success: true };
  }

  async getDefaultAddress(uid) {
    await delay(100);
    const list = this._getUserAddresses(uid);
    const def = list.find((a) => a.isDefault) || (list.length > 0 ? list[0] : null);
    return { success: true, address: def || null };
  }
}

export default new MockAddressService();

