/**
 * Orders API Service Abstraction
 * Handles order placement, history, and live tracking.
 *
 * NOTE: Macra operates exclusively on 100% online payments.
 * Cash on Delivery (COD) is strictly unsupported.
 *
 * Server orders are normalised to the shape the screens render: the delivery address snapshot is a
 * JSON object on the server and a display string in the UI (rendering the object would crash).
 */

import apiClient from './apiClient';

export function formatDeliveryAddress(address) {
  if (!address) return '';
  if (typeof address === 'string') return address;
  const line = [
    address.addressLine1,
    address.addressLine2,
    address.landmark,
    address.city,
    address.postalCode,
  ]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(', ');
  return address.label ? `${address.label} · ${line}` : line;
}

export function normalizeOrder(order) {
  if (!order || typeof order !== 'object') return order;
  return {
    ...order,
    deliveryAddressDetails: typeof order.deliveryAddress === 'object' ? order.deliveryAddress : null,
    deliveryAddress: formatDeliveryAddress(order.deliveryAddress),
    kitchenName: order.kitchenName || order.kitchen?.name || null,
    displayCode: order.orderCode || order.id,
  };
}

const withOrder = (res) => (res && res.order ? { ...res, order: normalizeOrder(res.order) } : res);

export const orderService = {
  createOrder: (orderPayload) => {
    return apiClient.post('/orders', orderPayload).then(withOrder);
  },

  fetchOrderHistory: () => {
    return apiClient.get('/orders').then((res) => ({
      ...res,
      success: res?.success ?? true,
      orders: Array.isArray(res?.orders) ? res.orders.map(normalizeOrder) : [],
    }));
  },

  fetchOrderDetails: (orderId) => {
    return apiClient.get(`/orders/${orderId}`).then(withOrder);
  },

  /** { order, tracking: { currentStatus, steps, rider, deliveryCode, ... } } */
  trackOrder: (orderId) => {
    return apiClient.get(`/orders/${orderId}/track`).then(withOrder);
  },

  /** Customer <-> rider chat: { chat: { open, rider, messages: [{ id, from: 'me'|'rider', text, createdAt }] } } */
  getRiderChat: (orderId) => apiClient.get(`/orders/${orderId}/messages`),

  sendRiderMessage: (orderId, text) => apiClient.post(`/orders/${orderId}/messages`, { text }),

  /** Food and rider ratings may be sent separately; the server merges them. */
  submitOrderReview: (orderId, review) => {
    return apiClient.post(`/orders/${orderId}/review`, review).then((res) => ({
      ...res,
      success: res?.success ?? true,
    }));
  },
};

export default orderService;
