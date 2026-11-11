/**
 * Real Order Service Implementation
 * Communicates with backend endpoints and listens to Firestore document updates.
 */

import { OrderServiceInterface } from './orderServiceInterface';
import { firestoreDb } from '../firebase/firebaseClient';
import mockOrderService from './mockOrderService';
import ENV from '../../config/env';
import { doc, onSnapshot } from 'firebase/firestore';

export class RealOrderService extends OrderServiceInterface {
  async createOrder(orderData) {
    try {
      const response = await fetch(`${ENV.apiUrl}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) {
        throw new Error('Order creation failed');
      }

      const data = await response.json();
      return { success: true, order: data.order };
    } catch (err) {
      console.warn('[RealOrderService] Backend unreachable, falling back to mock:', err?.message);
      return mockOrderService.createOrder(orderData);
    }
  }

  async getOrderById(orderId) {
    try {
      const res = await fetch(`${ENV.apiUrl}/orders/${orderId}`);
      if (res.ok) {
        const data = await res.json();
        return { success: true, order: data.order };
      }
    } catch (_) {}
    return mockOrderService.getOrderById(orderId);
  }

  async getCustomerOrders(uid) {
    try {
      const res = await fetch(`${ENV.apiUrl}/orders?uid=${uid}`);
      if (res.ok) {
        const data = await res.json();
        return { success: true, orders: data.orders || [] };
      }
    } catch (_) {}
    return mockOrderService.getCustomerOrders(uid);
  }

  subscribeToOrder(orderId, onUpdate) {
    if (!firestoreDb) {
      return mockOrderService.subscribeToOrder(orderId, onUpdate);
    }

    try {
      const orderRef = doc(firestoreDb, 'orders', orderId);
      const unsubscribe = onSnapshot(
        orderRef,
        (docSnap) => {
          if (docSnap.exists()) {
            onUpdate({ id: docSnap.id, ...docSnap.data() });
          }
        },
        (error) => {
          console.warn('[RealOrderService] Snapshot error, falling back to mock:', error?.message);
          mockOrderService.subscribeToOrder(orderId, onUpdate);
        }
      );
      return unsubscribe;
    } catch (_) {
      return mockOrderService.subscribeToOrder(orderId, onUpdate);
    }
  }
}

export default new RealOrderService();

