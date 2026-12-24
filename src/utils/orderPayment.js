/**
 * Customer-facing payment and status labels from server order fields
 * (paymentMethod, paymentStatus, cashToCollect, status). No defaults are invented.
 */

export const TERMINAL_ORDER_STATUSES = ['DELIVERED', 'CANCELLED', 'REFUNDED', 'DELIVERY_FAILED', 'PAYMENT_FAILED'];

/** Statuses of an order that is really on its way (paid online, or a COD order the kitchen has). */
export const LIVE_ORDER_STATUSES = ['CONFIRMED', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'];

/**
 * The server auto-cancels an order not delivered within 2 hours. Anything older than this is never
 * shown as "in progress", even if the server has not caught up yet.
 */
export const LIVE_ORDER_MAX_AGE_MS = 3 * 60 * 60 * 1000;

/**
 * Is this order in progress for the customer? Unpaid or failed payment attempts (PENDING_PAYMENT,
 * PAYMENT_FAILED) are never live: the order only exists once payment is confirmed.
 */
export function isLiveOrder(order, now = Date.now()) {
  if (!order || !LIVE_ORDER_STATUSES.includes(order.status)) return false;
  const created = Date.parse(order.createdAt || order.placedAt || '');
  if (Number.isFinite(created) && now - created > LIVE_ORDER_MAX_AGE_MS) return false;
  return true;
}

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
  const via = order.paymentInstrument ? `Paid via ${order.paymentInstrument}` : 'Paid online';
  if (status === 'CAPTURED') return via;
  if (status === 'REFUNDED') return 'Refunded';
  if (status === 'PARTIALLY_REFUNDED') return 'Partly refunded';
  if (REFUND_IN_PROGRESS.includes(status)) return 'Refund in progress';
  return status ? `Online payment • ${String(status).toLowerCase().replace(/_/g, ' ')}` : '';
}

const REFUND_IN_PROGRESS = ['REFUND_PENDING', 'REFUND_REQUIRED'];
const rupees = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;
};

/**
 * The line under "Order Cancelled", from how the order was actually paid:
 *  - Cash on Delivery: nothing to pay.
 *  - Online, refunded / refund under way: where the money goes back ("your UPI", "your Net banking · HDFC Bank").
 *  - Online, payment captured but no refund recorded yet: the refund is being started.
 *  - Online, never paid: not charged.
 */
export function cancellationMessage(order) {
  if (!order) return '';
  if (isCodOrder(order)) return 'This was a Cash on Delivery order, so you have nothing to pay.';
  const status = order.paymentStatus;
  const amount = rupees(order.totalAmount ?? order.total);
  const to = order.paymentInstrument ? `your ${order.paymentInstrument}` : 'your original payment method';
  if (status === 'REFUNDED') return `${amount} has been refunded to ${to}.`;
  if (status === 'PARTIALLY_REFUNDED') return `Part of your payment has been refunded to ${to}.`;
  if (REFUND_IN_PROGRESS.includes(status) || status === 'CAPTURED') {
    return `Refund of ${amount} to ${to} has been initiated. It usually arrives in 5-7 working days.`;
  }
  return 'You were not charged for this order.';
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
