/**
 * Real Zone Service Implementation
 * Reads active delivery zones from Cloud Firestore `serviceZones`.
 */

import { ZoneServiceInterface } from './zoneServiceInterface';
import { firestoreDb } from '../firebase/firebaseClient';
import mockZoneService from './mockZoneService';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point, polygon } from '@turf/helpers';
import { collection, getDocs, query, where } from 'firebase/firestore';

export class RealZoneService extends ZoneServiceInterface {
  async getActiveZones() {
    if (!firestoreDb) {
      return mockZoneService.getActiveZones();
    }

    try {
      const zonesRef = collection(firestoreDb, 'serviceZones');
      const q = query(zonesRef, where('isActive', '==', true));
      const snapshot = await getDocs(q);

      const zones = [];
      snapshot.forEach((docSnap) => {
        zones.push({ id: docSnap.id, ...docSnap.data() });
      });

      if (zones.length === 0) {
        return mockZoneService.getActiveZones();
      }

      return { success: true, zones };
    } catch (err) {
      console.warn('[RealZoneService] Firestore read fallback to mock:', err?.message);
      return mockZoneService.getActiveZones();
    }
  }

  async validateLocationInZone(latitude, longitude) {
    const zonesRes = await this.getActiveZones();
    const zones = zonesRes.zones || [];

    const lat = Number(latitude);
    const lng = Number(longitude);
    const pt = point([lng, lat]);

    for (const z of zones) {
      if (!z.polygonCoordinates || z.polygonCoordinates.length < 3) continue;

      try {
        const poly = polygon([z.polygonCoordinates]);
        if (booleanPointInPolygon(pt, poly)) {
          return {
            isServiceable: true,
            zone: z,
            kitchenId: z.kitchenId,
            kitchenName: z.name,
            deliveryFee: z.deliveryFee,
            etaMinutes: z.etaMinutes,
          };
        }
      } catch (_) {}
    }

    return {
      isServiceable: false,
      message: 'We do not deliver here yet. Macra is expanding to new zones soon!',
    };
  }
}

export default new RealZoneService();

