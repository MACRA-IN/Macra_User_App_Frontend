/**
 * Mock Order Service Implementation
 * Simulates order creation and automated lifecycle progression for testing and demoing.
 */

import { OrderServiceInterface } from './orderServiceInterface';

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

const ORDER_LIFECYCLE_STAGES = [
  'CONFIRMED',
  'COOKING',
  'PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export class MockOrderService extends OrderServiceInterface {
  constructor() {
    super();
    this.orders = new Map();
    this.subscriptions = new Map();
  }

  async createOrder(orderData) {
    await delay(350);
    const orderId = `ORD_${Date.now().toString().slice(-6)}`;

    const newOrder = {
      id: orderId,
      orderNumber: `MAC-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
      status: 'CONFIRMED',
      stageIndex: 0,
      stage: 'CONFIRMED',
      stageKey: 'CONFIRMED',
      customer: orderData.customer || { name: 'Rohan Sharma', phone: '+91 98765 43210' },
      deliveryAddress: orderData.deliveryAddress || {
        area: 'Madhapur',
        street: 'Flat 402, My Home Bhooja',
        city: 'Hyderabad',
        pincode: '500081',
        latitude: 17.4385,
        longitude: 78.3812,
      },
      kitchen: orderData.kitchen || {
        id: 'kitchen_hyd_madhapur_01',
        name: 'Macra Cloud Kitchen 01 (Madhapur Hub)',
        latitude: 17.4483,
        longitude: 78.3915,
      },
      rider: {
        id: 'rdr_rohan_01',
        name: 'Rohan Kumar',
        phone: '+91 98765 12345',
        rating: 4.9,
        vehicleType: 'EV Bike',
        vehicleNumber: 'TS 09 EA 4521',
        latitude: 17.4483,
        longitude: 78.3915,
      },
      items: orderData.items || [],
      pricing: orderData.pricing || {
        subtotal: 399,
        discount: 50,
        deliveryFee: 35,
        packagingFee: 20,
        taxes: 18.2,
        grandTotal: 422.2,
      },
      etaMinutes: 25,
      deliveryPin: '4821',
    };

    this.orders.set(orderId, newOrder);

    // Auto-advance lifecycle timer for realistic customer experience simulation
    this._startMockLifecycle(orderId);

    return {
      success: true,
      order: newOrder,
    };
  }

  async getOrderById(orderId) {
    await delay(150);
    const order = this.orders.get(orderId);
    if (!order) {
      // Generate a realistic fallback for deep-linking directly to tracking screen
      return this.createOrder({ id: orderId });
    }
    return { success: true, order };
  }

  async getCustomerOrders(uid) {
    await delay(200);
    const list = Array.from(this.orders.values()).reverse();
    return { success: true, orders: list };
  }

  subscribeToOrder(orderId, onUpdate) {
    if (!this.subscriptions.has(orderId)) {
      this.subscriptions.set(orderId, new Set());
    }
    const set = this.subscriptions.get(orderId);
    set.add(onUpdate);

    // Immediately emit current state
    const current = this.orders.get(orderId);
    if (current) {
      onUpdate(current);
    }

    return () => {
      set.delete(onUpdate);
    };
  }

  _startMockLifecycle(orderId) {
    let currentIdx = 0;
    const interval = setInterval(() => {
      currentIdx += 1;
      const order = this.orders.get(orderId);

      if (!order || currentIdx >= ORDER_LIFECYCLE_STAGES.length) {
        clearInterval(interval);
        return;
      }

      const nextStage = ORDER_LIFECYCLE_STAGES[currentIdx];
      const updatedOrder = {
        ...order,
        status: nextStage,
        stage: nextStage,
        stageKey: nextStage,
        stageIndex: currentIdx,
        etaMinutes: Math.max(0, 25 - currentIdx * 6),
      };

      this.orders.set(orderId, updatedOrder);

      // Notify subscribers
      const subscribers = this.subscriptions.get(orderId);
      if (subscribers) {
        subscribers.forEach((cb) => {
          try {
            cb(updatedOrder);
          } catch (_) {}
        });
      }

      if (currentIdx === ORDER_LIFECYCLE_STAGES.length - 1) {
        clearInterval(interval);
      }
    }, 6000); // Advances stage every 6 seconds for demo purposes
  }
}

export default new MockOrderService();

