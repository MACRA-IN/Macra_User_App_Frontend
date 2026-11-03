/**
 * Demo Billing & Pricing Configuration
 *
 * IMPORTANT ARCHITECTURAL NOTICE:
 * The fee, threshold, and tax rates below are DEMO / SAMPLE values provided for
 * mobile foundation preview and testing. They are NOT finalized business rules.
 *
 * In production:
 * - GST rates, packaging fees, delivery charges, and surge fees are calculated
 *   dynamically and centrally by the Macra Admin backend order pricing engine.
 * - The mobile client must not enforce hardcoded tax or delivery fee business rules.
 */

export const DEMO_BILLING_CONFIG = {
  // Demo estimates (configurable / overridable by backend response)
  demoDeliveryFee: 35,
  demoFreeDeliveryThreshold: 499,
  demoGstRate: 0.05, // 5% sample estimate
  demoPackagingFee: 20,
  currencySymbol: '₹',

  /**
   * Helper to compute demo bill breakdown for preview before backend API is connected.
   */
  calculateDemoBill: (items = []) => {
    const subtotal = items.reduce(
      (sum, item) => sum + (item.product?.price || item.price || 0) * (item.quantity || 1),
      0
    );

    const deliveryFee =
      subtotal === 0 || subtotal >= DEMO_BILLING_CONFIG.demoFreeDeliveryThreshold
        ? 0
        : DEMO_BILLING_CONFIG.demoDeliveryFee;

    const packagingFee = items.length > 0 ? DEMO_BILLING_CONFIG.demoPackagingFee : 0;
    const taxes = Math.round(subtotal * DEMO_BILLING_CONFIG.demoGstRate);
    const grandTotal = subtotal + deliveryFee + packagingFee + taxes;

    return {
      subtotal,
      deliveryFee,
      packagingFee,
      taxes,
      grandTotal,
      currency: DEMO_BILLING_CONFIG.currencySymbol,
      isDemoEstimate: true,
    };
  },
};

export default DEMO_BILLING_CONFIG;

