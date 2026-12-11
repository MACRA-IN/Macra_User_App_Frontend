/**
 * Customer-facing payment and status labels from server order fields
 * (paymentMethod, paymentStatus, cashToCollect, status). No defaults are invented.
 */

export const TERMINAL_ORDER_STATUSES = ['DELIVERED', 'CANCELLED', 'REFUNDED', 'DELIVERY_FAILED', 'PAYMENT_FAILED'];

export const isCodOrder = (order) => String(order?.paymentMethod || '').toUpperCase() === 'COD';

export function paymentLabel(order) {
  if (!order) return '';
  const status = order.paymentStatus;
  if (isCodOrder(order)) {
    if (status === 'COLLECTED') return 'Cash on Delivery • Paid';
    if (status === 'CANCELLED') return 'Cash on Delivery • Not charged';
    if (status === 'COLLECTION_FAILED') return 'Cash on Delivery • Not collected';
    const due = order.cashToCollect ?? order.totalAmount;
    return due != null ? `Cash on Delivery • ₹${due} due at delivery` : 'Cash on Delivery';
  }
  if (status === 'CAPTURED') return 'Paid online';
  if (status === 'REFUNDED') return 'Refunded';
  return status ? `Online payment • ${String(status).toLowerCase().replace(/_/g, ' ')}` : '';
}

const STATUS_LABELS = {
  PENDING_PAYMENT: 'Awaiting payment',
  CONFIRMED: 'Placed',
  ACCEPTED: 'Accepted by kitchen',
  PREPARING: 'Preparing',
  READY_FOR_PICKUP: 'Ready for pickup',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  DELIVERY_FAILED: 'Delivery unsuccessful',
  PAYMENT_FAILED: 'Payment failed',
  REFUNDED: 'Refunded',
};

export const orderStatusLabel = (status) =>
  STATUS_LABELS[status] || String(status || '').replace(/_/g, ' ').toLowerCase();
