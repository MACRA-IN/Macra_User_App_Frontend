/**
 * Mock Rider Service Implementation
 * Simulates delivery partner assignment, vehicle telemetry, live road interpolation, and calling.
 */

import { RiderServiceInterface } from './riderServiceInterface';
import { Linking } from 'react-native';

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_RIDER_PROFILE = {
  id: 'rdr_rohan_01',
  name: 'Rohan Kumar',
  role: 'Delivery Partner',
  vehicleType: 'EV Bike',
  vehicleNumber: 'TS 09 EA 4521',
  rating: 4.9,
  totalDeliveries: '1,420+',
  phone: '+91 98765 12345',
  photoUrl: null,
};

export class MockRiderService extends RiderServiceInterface {
  async getRiderDetails(riderId) {
    await delay(150);
    return {
      success: true,
      rider: MOCK_RIDER_PROFILE,
    };
  }

  subscribeToRiderLocation(orderId, onLocationUpdate) {
    // Generate 12-step realistic street progression between kitchen and customer
    const startLat = 17.4483;
    const startLng = 78.3915;
    const endLat = 17.4385;
    const endLng = 78.3812;

    let step = 0;
    const totalSteps = 15;

    const interval = setInterval(() => {
      step = (step + 1) % totalSteps;
      const progress = step / (totalSteps - 1);

      // Linear interpolation with slight jitter for GPS realism
      const currentLat = startLat + (endLat - startLat) * progress + (Math.sin(step) * 0.0003);
      const currentLng = startLng + (endLng - startLng) * progress + (Math.cos(step) * 0.0003);

      onLocationUpdate({
        latitude: Number(currentLat.toFixed(5)),
        longitude: Number(currentLng.toFixed(5)),
        bearing: 215,
        speedKmph: 28,
        etaMinutes: Math.max(1, Math.round(15 * (1 - progress))),
      });
    }, 2500);

    return () => clearInterval(interval);
  }

  async callRider(phone = '+919876512345') {
    try {
      const clean = phone.replace(/[^\d+]/g, '');
      const url = `tel:${clean}`;
      const can = await Linking.canOpenURL(url);
      if (can) {
        await Linking.openURL(url);
        return { success: true };
      }
    } catch (_) {}
    return { success: false, message: 'Unable to open phone dialer on this device.' };
  }

  async messageRider(orderId, message) {
    await delay(200);
    return {
      success: true,
      message: 'Instruction delivered to rider.',
    };
  }
}

export default new MockRiderService();

