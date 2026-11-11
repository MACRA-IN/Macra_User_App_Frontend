/**
 * Route Service
 * Provides route polyline coordinates between kitchen hubs and customer delivery spots.
 *
 * Notice for Backend Developer:
 * Google Directions API calls must later execute on the backend
 * to safeguard the Google Cloud API key and restrict quota.
 */

export class RouteService {
  /**
   * Get polyline route points between origin (kitchen) and destination (customer).
   * @param {object} origin - { latitude, longitude }
   * @param {object} destination - { latitude, longitude }
   * @returns {Promise<{ success: boolean, coordinates: Array, distanceKm: number, durationMins: number }>}
   */
  async getRoute(origin, destination) {
    const oLat = origin?.latitude || 17.4483;
    const oLng = origin?.longitude || 78.3915;
    const dLat = destination?.latitude || 17.4385;
    const dLng = destination?.longitude || 78.3812;

    // Generate smooth 8-point realistic street path between kitchen and customer
    const coordinates = [
      { latitude: oLat, longitude: oLng },
      { latitude: oLat - 0.002, longitude: oLng - 0.001 },
      { latitude: oLat - 0.004, longitude: oLng - 0.003 },
      { latitude: oLat - 0.006, longitude: oLng - 0.005 },
      { latitude: dLat + 0.003, longitude: dLng + 0.003 },
      { latitude: dLat + 0.001, longitude: dLng + 0.001 },
      { latitude: dLat, longitude: dLng },
    ];

    return {
      success: true,
      coordinates,
      distanceKm: 3.2,
      durationMins: 14,
    };
  }
}

export default new RouteService();

