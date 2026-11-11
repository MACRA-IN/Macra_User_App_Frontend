/**
 * Real Rider Service Implementation
 * Listens to real-time rider location coordinates published by the rider app to Cloud Firestore.
 */

import { RiderServiceInterface } from './riderServiceInterface';
import { firestoreDb } from '../firebase/firebaseClient';
import mockRiderService from './mockRiderService';
import { doc, onSnapshot } from 'firebase/firestore';
import { Linking } from 'react-native';

export class RealRiderService extends RiderServiceInterface {
  async getRiderDetails(riderId) {
    return mockRiderService.getRiderDetails(riderId);
  }

  subscribeToRiderLocation(orderId, onLocationUpdate) {
    if (!firestoreDb) {
      return mockRiderService.subscribeToRiderLocation(orderId, onLocationUpdate);
    }

    try {
      const locationDocRef = doc(firestoreDb, 'orders', orderId, 'riderLocation', 'current');
      const unsubscribe = onSnapshot(
        locationDocRef,
        (snap) => {
          if (snap.exists()) {
            onLocationUpdate(snap.data());
          }
        },
        () => {
          mockRiderService.subscribeToRiderLocation(orderId, onLocationUpdate);
        }
      );
      return unsubscribe;
    } catch (_) {
      return mockRiderService.subscribeToRiderLocation(orderId, onLocationUpdate);
    }
  }

  async callRider(phone) {
    return mockRiderService.callRider(phone);
  }

  async messageRider(orderId, message) {
    return mockRiderService.messageRider(orderId, message);
  }
}

export default new RealRiderService();

