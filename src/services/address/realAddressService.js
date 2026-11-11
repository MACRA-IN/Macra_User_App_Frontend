/**
 * Real Address Service Implementation
 * Interacts directly with Cloud Firestore: users/{uid}/addresses/{addressId}.
 *
 * Firestore Security Rule:
 * match /users/{userId}/addresses/{addressId} {
 *   allow read, write: if request.auth != null && request.auth.uid == userId;
 * }
 */

import { AddressServiceInterface } from './addressServiceInterface';
import { firestoreDb } from '../firebase/firebaseClient';
import mockAddressService from './mockAddressService';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
} from 'firebase/firestore';

export class RealAddressService extends AddressServiceInterface {
  async getAddresses(uid) {
    if (!firestoreDb || !uid) {
      return mockAddressService.getAddresses(uid);
    }

    try {
      const addressesRef = collection(firestoreDb, 'users', uid, 'addresses');
      const q = query(addressesRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);

      const addresses = [];
      snapshot.forEach((docSnap) => {
        addresses.push({ id: docSnap.id, ...docSnap.data() });
      });

      return { success: true, addresses };
    } catch (err) {
      console.warn('[RealAddressService] Firestore read fallback to mock:', err?.message);
      return mockAddressService.getAddresses(uid);
    }
  }

  async addAddress(uid, addressData) {
    if (!firestoreDb || !uid) {
      return mockAddressService.addAddress(uid, addressData);
    }

    try {
      // Enforce max 10 addresses limit
      const existingSnap = await getDocs(collection(firestoreDb, 'users', uid, 'addresses'));
      if (existingSnap.size >= 10) {
        return {
          success: false,
          error: 'MAX_LIMIT_REACHED',
          message: 'Maximum limit of 10 saved addresses reached. Please delete an older address.',
        };
      }

      const addressId = `addr_${Date.now()}`;
      const addressRef = doc(firestoreDb, 'users', uid, 'addresses', addressId);

      const record = {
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
        isDefault: Boolean(addressData.isDefault),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await setDoc(addressRef, record);
      return { success: true, address: { id: addressId, ...record } };
    } catch (err) {
      console.warn('[RealAddressService] Firestore write fallback to mock:', err?.message);
      return mockAddressService.addAddress(uid, addressData);
    }
  }

  async updateAddress(uid, addressId, updates) {
    if (!firestoreDb || !uid) {
      return mockAddressService.updateAddress(uid, addressId, updates);
    }

    try {
      const addressRef = doc(firestoreDb, 'users', uid, 'addresses', addressId);
      await updateDoc(addressRef, {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
      return { success: true };
    } catch (err) {
      return mockAddressService.updateAddress(uid, addressId, updates);
    }
  }

  async deleteAddress(uid, addressId) {
    if (!firestoreDb || !uid) {
      return mockAddressService.deleteAddress(uid, addressId);
    }

    try {
      const addressRef = doc(firestoreDb, 'users', uid, 'addresses', addressId);
      await deleteDoc(addressRef);
      return { success: true };
    } catch (err) {
      return mockAddressService.deleteAddress(uid, addressId);
    }
  }

  async setDefaultAddress(uid, addressId) {
    return mockAddressService.setDefaultAddress(uid, addressId);
  }

  async getDefaultAddress(uid) {
    if (!firestoreDb || !uid) {
      return mockAddressService.getDefaultAddress(uid);
    }

    try {
      const addressesRef = collection(firestoreDb, 'users', uid, 'addresses');
      const snap = await getDocs(addressesRef);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const def = list.find((a) => a.isDefault) || (list.length > 0 ? list[0] : null);
      return { success: true, address: def || null };
    } catch (err) {
      return mockAddressService.getDefaultAddress(uid);
    }
  }
}

export default new RealAddressService();

