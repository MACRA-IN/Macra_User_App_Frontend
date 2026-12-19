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
  const addrObj = typeof order.deliveryAddress === 'object' ? order.deliveryAddress : null;
  const items = Array.isArray(order.items)
    ? order.items.map((item) => {
        const img =
          item.image ||
          item.imageUrl ||
          item.itemSnapshot?.imageUrl ||
          item.itemSnapshot?.image ||
          item.product?.imageUrl ||
          item.product?.image ||
          null;
        return {
          ...item,
          image: img,
          imageUrl: img,
          isVeg: item.isVeg ?? item.itemSnapshot?.isVeg ?? item.product?.isVeg ?? null,
        };
      })
    : [];
  const discountAmount = Number(order.discountAmount ?? order.discount ?? 0) || 0;
  return {
    ...order,
    items,
    discountAmount,
    receiverName: order.receiverName || addrObj?.recipientName || null,
    receiverPhone: order.receiverPhone || addrObj?.recipientPhone || null,
    deliveryAddressDetails: addrObj,
    deliveryAddress: formatDeliveryAddress(order.deliveryAddress),
    kitchenName: order.kitchenName || order.kitchen?.name || null,
    displayCode: order.orderCode || order.id,
  };
}

const withOrder = (res) => (res && res.order ? { ...res, order: normalizeOrder(res.order) } : res);

export const orderService = {
  createOrder: (orderPayload) => {
    return apiClient.post('/orders', orderPayload, { timeout: 35000 }).then(withOrder);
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

  /** Cancels a COD order before the kitchen accepts it (server returns 409 afterwards). */
  cancelOrder: (orderId, reason) => {
    return apiClient.post(`/orders/${orderId}/cancel`, reason ? { reason } : {}).then(withOrder);
  },

  /** { order, tracking: { currentStatus, steps, rider, deliveryCode, ... } } */
  trackOrder: (orderId) => {
    return apiClient.get(`/orders/${orderId}/track`).then(withOrder);
  },

  /** Customer <-> rider chat: { chat: { open, reason, reasonMessage, rider, hasMore, nextBefore, messages } } */
  getRiderChat: (orderId, { limit = 40, before } = {}) => {
    const qs = new URLSearchParams();
    if (limit) qs.set('limit', String(limit));
    if (before) qs.set('before', String(before));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiClient.get(`/orders/${orderId}/messages${suffix}`);
  },

  sendRiderMessage: (orderId, text, clientMessageId = null) =>
    apiClient.post(`/orders/${orderId}/messages`, {
      text,
      ...(clientMessageId ? { clientMessageId } : {}),
    }),

  /** Food and rider ratings may be sent separately; the server merges them. */
  submitOrderReview: (orderId, review) => {
    return apiClient.post(`/orders/${orderId}/review`, review).then((res) => ({
      ...res,
      success: res?.success ?? true,
    }));
  },
};

export default orderService;
