/**
 * Checkout fee rules.
 *
 * The live values come from the server (GET /pricing/config, set by admins in Settings > Taxes &
 * Delivery) and are loaded into the cart store at startup. The values below are only used until
 * that first response arrives, and in mock mode; they match the server's defaults.
 * The server recomputes every amount when the order is placed.
 */

export const DEFAULT_BILLING_CONFIG = {
  deliveryFee: 35,
  freeDeliveryThreshold: 299,
  packagingFee: 15,
  gstRate: 0.05,
  currencySymbol: '₹',
};

/** Bill estimate for a list of cart items, using the given fee rules. */
export function calculateBill(items = [], config = DEFAULT_BILLING_CONFIG) {
  const subtotal = items.reduce(
    (sum, item) => sum + (item.unitPrice ?? item.product?.price ?? item.price ?? 0) * (item.quantity || 1),
    0
  );
  const deliveryFee = subtotal === 0 || subtotal >= config.freeDeliveryThreshold ? 0 : config.deliveryFee;
  const packagingFee = items.length > 0 ? config.packagingFee : 0;
  const taxes = Math.round(subtotal * config.gstRate * 100) / 100;
  return {
    subtotal,
    deliveryFee,
    packagingFee,
    taxes,
    grandTotal: subtotal + deliveryFee + packagingFee + taxes,
    currency: config.currencySymbol || '₹',
  };
}

export default DEFAULT_BILLING_CONFIG;
