/**
 * Order Repository
 * Orders management, creation, reviews, and live reorder price revalidation.
 */

import orderService from '../services/api/orderService';
import catalogueRepository from './catalogueRepository';

export const ORDER_LIFECYCLE_STEPS = [
  { status: 'CONFIRMED', label: 'Payment Captured', iconName: 'credit-card', icon: 'credit-card' },
  { status: 'ACCEPTED', label: 'Kitchen Accepted', iconName: 'utensils', icon: 'utensils' },
  { status: 'PREPARING', label: 'Cooking Fresh', iconName: 'fire', icon: 'fire' },
  { status: 'READY_FOR_PICKUP', label: 'Packed', iconName: 'package', icon: 'package' },
  { status: 'OUT_FOR_DELIVERY', label: 'Rider En Route', iconName: 'truck', icon: 'truck' },
  { status: 'DELIVERED', label: 'Delivered Fresh', iconName: 'check-circle', icon: 'check-circle' },
];

export const orderRepository = {
  createOrder: async (orderPayload) => {
    return orderService.createOrder(orderPayload);
  },

  getOrderHistory: async () => {
    return orderService.fetchOrderHistory();
  },

  getOrderById: async (orderId) => {
    return orderService.fetchOrderDetails(orderId);
  },

  submitOrderReview: async (orderId, reviewData) => {
    return orderService.submitOrderReview(orderId, reviewData);
  },

  getOrderReview: async (orderId) => {
    const res = await orderService.fetchOrderDetails(orderId);
    return { success: true, review: res?.order?.review || null };
  },

  /**
   * Revalidates product availability and current active catalogue pricing before adding a past order to cart.
   */
  revalidateAndPrepareReorder: async (orderId) => {
    const orderRes = await orderService.fetchOrderDetails(orderId);
    const order = orderRes?.order;
    if (!order) {
      return { success: false, error: 'Order not found.' };
    }

    const revalidatedItems = [];
    let priceChangesDetected = false;
    const kitchenId = order.kitchenId || order.kitchen?.id || null;

    for (const item of order.items || []) {
      // item.id is the order line id; the catalogue needs the product id.
      const productId = item.productId || item.product?.id || item.itemSnapshot?.productId;
      if (!productId) continue;
      try {
        const liveProductRes = await catalogueRepository.getProductById(productId, kitchenId);
        const liveProduct = liveProductRes?.product;

        if (liveProduct && liveProduct.availability?.isAvailable !== false && liveProduct.isAvailable !== false) {
          const currentBasePrice =
            typeof liveProduct.basePrice?.amount === 'number'
              ? liveProduct.basePrice.amount
              : typeof liveProduct.price === 'number'
              ? liveProduct.price
              : 0;
          // Customizations as the cart stores them: { groupId, id, name, price }.
          const pastCustomizations = (item.itemSnapshot?.customizations || item.customizations || [])
            .map((c) => ({
              groupId: c.groupId,
              id: c.id || c.optionId,
              name: c.name || c.optionName || '',
              price: Number(c.price ?? c.priceDelta ?? 0) || 0,
            }))
            .filter((c) => c.groupId && c.id);
          const customizationDelta = pastCustomizations.reduce(
            (acc, opt) => acc + (opt.price || opt.priceDelta || 0),
            0
          );
          const currentUnitPrice = currentBasePrice + customizationDelta;

          if (currentUnitPrice !== item.unitPrice && currentUnitPrice !== item.price) {
            priceChangesDetected = true;
          }

          revalidatedItems.push({
            product: liveProduct,
            quantity: item.quantity || 1,
            unitPrice: currentUnitPrice,
            customizations: pastCustomizations,
            customizationDelta,
            kitchenId,
          });
        }
      } catch {
        // Product no longer in active catalogue
      }
    }

    if (revalidatedItems.length === 0) {
      return {
        success: false,
        error: 'None of the dishes from this past order are currently available in the active menu.',
      };
    }

    return {
      success: true,
      revalidatedItems,
      items: revalidatedItems,
      priceChangesDetected,
      kitchenId,
      kitchenName: order.kitchenName || order.kitchen?.name || null,
    };
  },
};

export default orderRepository;
