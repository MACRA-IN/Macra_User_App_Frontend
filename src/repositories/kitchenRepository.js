/**
 * Kitchen Assignment Repository
 * Mock service providing an abstraction layer for automatic kitchen allocation.
 *
 * ARCHITECTURAL NOTICE:
 * In production, kitchen assignment will be handled dynamically by the backend routing
 * engine based on real-time factors (kitchen operational workload, preparation queue,
 * ingredient inventory, and delivery partner radius).
 * Proximity alone is NOT sufficient for production dispatch.
 *
 * Handles three distinct serviceability scenarios:
 * 1. OUT_OF_COVERAGE: No Macra kitchen covers the selected location.
 * 2. TEMPORARILY_UNAVAILABLE: Location is covered but all eligible kitchens are temporarily busy or closed.
 * 3. ASSIGNED: A suitable kitchen is found and allocated.
 */

import ENV from '../config/env';
import kitchenService from '../services/api/kitchenService';
import { MOCK_KITCHENS, MOCK_POPULAR_LOCATIONS } from './mock/mockData';

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

export const kitchenRepository = {
  /**
   * Evaluates serviceability and assigns optimal kitchen based on multi-factor rules.
   * Scenarios:
   * 1. Out of coverage
   * 2. Temporarily unavailable (busy / capacity reached)
   * 3. Assigned
   */
  evaluateKitchenServiceability: async (location) => {
    await delay(450);

    const lat = location?.latitude;
    const lng = location?.longitude;
    const locId = location?.id;
    const area = (location?.area || location?.label || '').toLowerCase();

    // SCENARIO 1: Check coverage bounds
    // Shamshabad, Kompally, or out of bound coordinates
    const isExplicitlyUncovered =
      locId?.includes('uncovered') ||
      area.includes('shamshabad') ||
      area.includes('kompally') ||
      area.includes('airport') ||
      (lat && (lat < 17.3 || lat > 17.52));

    if (isExplicitlyUncovered) {
      return {
        isServiceable: false,
        status: 'OUT_OF_COVERAGE',
        reason: 'UNCOVERED_LOCATION',
        title: 'Delivery Unavailable in this Area',
        message:
          "Macra doesn't deliver to this neighbourhood yet. We are actively expanding across Hyderabad.",
        kitchen: null,
      };
    }

    // SCENARIO 2: Check operational status / capacity load
    // Begumpet / Somajiguda is configured as peak load for demo testing
    const isTemporarilyBusy =
      locId?.includes('busy') ||
      area.includes('busy') ||
      area.includes('somajiguda') ||
      location?.isKitchenBusy === true;

    if (isTemporarilyBusy) {
      return {
        isServiceable: false,
        status: 'TEMPORARILY_UNAVAILABLE',
        reason: 'KITCHEN_BUSY_OR_CLOSED',
        title: 'Kitchens Currently at Peak Capacity',
        message:
          'Macra kitchens servicing this zone are temporarily at maximum cooking capacity to preserve meal quality. Please check back in a few minutes.',
        kitchen: null,
      };
    }

    // SCENARIO 3: Serviceable & eligible kitchen assigned
    let assigned = MOCK_KITCHENS[0]; // Madhapur Hub (Default)

    if (lng && lng < 78.37) {
      assigned = MOCK_KITCHENS[2]; // Gachibowli Hub
    } else if (lat && lat < 17.435) {
      assigned = MOCK_KITCHENS[1]; // Jubilee Hills Hub
    }

    return {
      isServiceable: true,
      status: 'ASSIGNED',
      reason: 'OPTIMAL_ALLOCATION',
      kitchen: assigned,
      estimatedDeliveryMinutes: assigned.estimatedDeliveryMinutes || 25,
      assignmentReason:
        'Mock allocation: Assigned by serviceability routing (evaluating kitchen operational load and delivery radius).',
    };
  },

  /**
   * Compatibility wrapper for resolving kitchen by coordinates
   */
  resolveKitchenForCoordinates: async (latitude, longitude) => {
    if (!ENV.useMocks) {
      return kitchenService.assignKitchenByCoordinates(latitude, longitude);
    }
    const evalRes = await kitchenRepository.evaluateKitchenServiceability({
      latitude,
      longitude,
    });
    return {
      success: evalRes.isServiceable,
      kitchen: evalRes.kitchen || MOCK_KITCHENS[0],
      isServiceable: evalRes.isServiceable,
      status: evalRes.status,
      assignmentReason: evalRes.assignmentReason || evalRes.message,
    };
  },

  /**
   * Convenience alias for kitchen assignment by location object
   */
  assignKitchen: async (location) => {
    const evalRes = await kitchenRepository.evaluateKitchenServiceability(location);
    return {
      success: evalRes.isServiceable,
      assignedKitchen: evalRes.kitchen || MOCK_KITCHENS[0],
      isServiceable: evalRes.isServiceable,
      status: evalRes.status,
      assignmentReason: evalRes.assignmentReason || evalRes.message,
    };
  },

  getKitchenById: async (kitchenId) => {
    if (!ENV.useMocks) {
      return kitchenService.fetchKitchenStatus(kitchenId);
    }
    await delay(150);
    const kitchen = MOCK_KITCHENS.find((k) => k.id === kitchenId) || MOCK_KITCHENS[0];
    return { success: true, kitchen };
  },
};

export default kitchenRepository;
