/**
 * Mock Zone Service Implementation
 * Seeds Hyderabad active delivery zone polygons and runs client-side point-in-polygon checks.
 *
 * Notice for Backend Developer:
 * Client-side point-in-polygon is for instant UI feedback only.
 * The backend MUST re-validate the coordinate point inside active zone polygons
 * before creating any order ticket.
 */

import { ZoneServiceInterface } from './zoneServiceInterface';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point, polygon } from '@turf/helpers';

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 3 Active Hyderabad Operational Zones with real geographic polygon boundaries
 * Coordinates format: [longitude, latitude] as per GeoJSON specification
 */
export const MOCK_HYDERABAD_SERVICE_ZONES = [
  {
    id: 'zone_madhapur',
    name: 'Madhapur & Hitec City Hub',
    kitchenId: 'kitchen_hyd_madhapur_01',
    kitchenName: 'Macra Cloud Kitchen 01 (Madhapur Hub)',
    isActive: true,
    deliveryFee: 35,
    minOrder: 199,
    etaMinutes: 25,
    center: { lat: 17.4483, lng: 78.3915 },
    polygon: [
      { lat: 17.435, lng: 78.360 },
      { lat: 17.435, lng: 78.405 },
      { lat: 17.475, lng: 78.405 },
      { lat: 17.475, lng: 78.360 },
    ],
    polygonCoordinates: [
      [78.360, 17.435],
      [78.405, 17.435],
      [78.405, 17.475],
      [78.360, 17.475],
      [78.360, 17.435],
    ],
  },
  {
    id: 'zone_jubilee_hills',
    name: 'Jubilee Hills & Banjara Hills Hub',
    kitchenId: 'kitchen_hyd_jubilee_02',
    kitchenName: 'Macra Cloud Kitchen 02 (Jubilee Hills)',
    isActive: true,
    deliveryFee: 40,
    minOrder: 249,
    etaMinutes: 28,
    center: { lat: 17.4319, lng: 78.4073 },
    polygon: [
      { lat: 17.405, lng: 78.400 },
      { lat: 17.405, lng: 78.445 },
      { lat: 17.445, lng: 78.445 },
      { lat: 17.445, lng: 78.400 },
    ],
    polygonCoordinates: [
      [78.400, 17.405],
      [78.445, 17.405],
      [78.445, 17.445],
      [78.400, 17.445],
      [78.400, 17.405],
    ],
  },
  {
    id: 'zone_ameerpet',
    name: 'Ameerpet & Begumpet Hub',
    kitchenId: 'kitchen_hyd_ameerpet_03',
    kitchenName: 'Macra Cloud Kitchen 03 (Central Hyderabad Hub)',
    isActive: true,
    deliveryFee: 35,
    minOrder: 199,
    etaMinutes: 22,
    center: { lat: 17.4375, lng: 78.4482 },
    polygon: [
      { lat: 17.425, lng: 78.435 },
      { lat: 17.425, lng: 78.475 },
      { lat: 17.465, lng: 78.475 },
      { lat: 17.465, lng: 78.435 },
    ],
    polygonCoordinates: [
      [78.435, 17.425],
      [78.475, 17.425],
      [78.475, 17.465],
      [78.435, 17.465],
      [78.435, 17.425],
    ],
  },
];

export class MockZoneService extends ZoneServiceInterface {
  constructor() {
    super();
    this.zones = [...MOCK_HYDERABAD_SERVICE_ZONES];
  }

  async getActiveZones() {
    await delay(150);
    return {
      success: true,
      zones: this.zones.filter((z) => z.isActive),
    };
  }

  async validateLocationInZone(latitude, longitude) {
    await delay(100);
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (isNaN(lat) || isNaN(lng)) {
      return { isServiceable: false };
    }

    // Convert to Turf Point [lng, lat]
    const pt = point([lng, lat]);

    for (const zoneItem of this.zones) {
      if (!zoneItem.isActive) continue;

      try {
        const poly = polygon([zoneItem.polygonCoordinates]);
        const isInside = booleanPointInPolygon(pt, poly);

        if (isInside) {
          return {
            isServiceable: true,
            zone: zoneItem,
            kitchenId: zoneItem.kitchenId,
            kitchenName: zoneItem.kitchenName,
            deliveryFee: zoneItem.deliveryFee,
            etaMinutes: zoneItem.etaMinutes,
          };
        }
      } catch (err) {
        // Fallback to bounding box if polygon parsing fails
        const coords = zoneItem.polygonCoordinates;
        const minLng = Math.min(...coords.map((c) => c[0]));
        const maxLng = Math.max(...coords.map((c) => c[0]));
        const minLat = Math.min(...coords.map((c) => c[1]));
        const maxLat = Math.max(...coords.map((c) => c[1]));

        if (lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat) {
          return {
            isServiceable: true,
            zone: zoneItem,
            kitchenId: zoneItem.kitchenId,
            kitchenName: zoneItem.kitchenName,
            deliveryFee: zoneItem.deliveryFee,
            etaMinutes: zoneItem.etaMinutes,
          };
        }
      }
    }

    return {
      isServiceable: false,
      message: 'We do not deliver here yet. Macra is expanding to new zones soon!',
    };
  }

  async isServiceable(latitude, longitude) {
    return this.validateLocationInZone(latitude, longitude);
  }
}

export default new MockZoneService();

