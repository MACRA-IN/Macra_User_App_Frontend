/**
 * Rider Service Interface
 * Defines contract for Delivery Partner information, live GPS tracking, calling, and messaging.
 */

export class RiderServiceInterface {
  /**
   * Fetch assigned delivery partner details.
   * @param {string} riderId - Delivery partner ID
   * @returns {Promise<{ success: boolean, rider?: object }>}
   */
  async getRiderDetails(riderId) {
    throw new Error('Method not implemented.');
  }

  /**
   * Subscribe to live rider GPS coordinates as they navigate to the customer's doorstep.
   * @param {string} orderId - Order ID
   * @param {function} onLocationUpdate - Callback receiving { latitude, longitude, bearing, speed }
   * @returns {function} Unsubscribe callback
   */
  subscribeToRiderLocation(orderId, onLocationUpdate) {
    throw new Error('Method not implemented.');
  }

  /**
   * Open phone dialer to call rider.
   * Note for Backend Developer: Masked/proxy calling (e.g. Exotel/Twilio) must later route via backend.
   * @param {string} phone - Rider phone number
   */
  async callRider(phone) {
    throw new Error('Method not implemented.');
  }

  /**
   * Send custom instruction / message to rider.
   * @param {string} orderId - Order ID
   * @param {string} message - Message text
   */
  async messageRider(orderId, message) {
    throw new Error('Method not implemented.');
  }
}

