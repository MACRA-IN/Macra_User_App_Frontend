/**
 * Zone Service Interface
 * Defines contract for delivery zone geofencing and kitchen assignment.
 */

export class ZoneServiceInterface {
  /**
   * Fetch all active delivery zones with polygon boundaries.
   * @returns {Promise<{ success: boolean, zones: Array }>}
   */
  async getActiveZones() {
    throw new Error('Method not implemented.');
  }

  /**
   * Validate whether a coordinate point (lat, lng) falls within an active delivery zone.
   * Uses Turf.js boolean-point-in-polygon algorithm.
   * @param {number} latitude - Pin latitude
   * @param {number} longitude - Pin longitude
   * @returns {Promise<{ isServiceable: boolean, zone?: object, kitchenId?: string }>}
   */
  async validateLocationInZone(latitude, longitude) {
    throw new Error('Method not implemented.');
  }

  /**
   * Convenience alias for validateLocationInZone
   */
  async isServiceable(latitude, longitude) {
    return this.validateLocationInZone(latitude, longitude);
  }
}

