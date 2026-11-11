/**
 * Order Service Interface
 * Defines contract for Customer Order lifecycle progression and live tracking.
 */

export class OrderServiceInterface {
  /**
   * Submit new order basket.
   * @param {object} orderData - Basket, address, payment details
   * @returns {Promise<{ success: boolean, order?: object, error?: string }>}
   */
  async createOrder(orderData) {
    throw new Error('Method not implemented.');
  }

  /**
   * Retrieve order by ID.
   * @param {string} orderId - Unique order ID
   * @returns {Promise<{ success: boolean, order?: object }>}
   */
  async getOrderById(orderId) {
    throw new Error('Method not implemented.');
  }

  /**
   * Fetch customer past and active order history.
   * @param {string} uid - Customer ID
   * @returns {Promise<{ success: boolean, orders: Array }>}
   */
  async getCustomerOrders(uid) {
    throw new Error('Method not implemented.');
  }

  /**
   * Subscribe to real-time status updates for an active order ticket.
   * @param {string} orderId - Unique order ID
   * @param {function} onUpdate - Callback invoked with fresh order object
   * @returns {function} Unsubscribe callback
   */
  subscribeToOrder(orderId, onUpdate) {
    throw new Error('Method not implemented.');
  }
}

