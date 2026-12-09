/**
 * Order Repository
 * Orders management and creation abstraction.
 */

import ENV from '../config/env';
import orderService from '../services/api/orderService';
import catalogueRepository from './catalogueRepository';
import { MOCK_SAMPLE_ORDERS } from './mock/mockData';

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

export const ORDER_LIFECYCLE_STEPS = [
  { status: 'CONFIRMED', label: 'Payment Captured', iconName: 'credit-card', icon: 'credit-card' },
  { status: 'ACCEPTED', label: 'Kitchen Accepted', iconName: 'utensils', icon: 'utensils' },
  { status: 'PREPARING', label: 'Cooking Fresh', iconName: 'fire', icon: 'fire' },
  { status: 'READY_FOR_PICKUP', label: 'Packed & Sealed', iconName: 'package', icon: 'package' },
  { status: 'OUT_FOR_DELIVERY', label: 'Rider En Route', iconName: 'truck', icon: 'truck' },
  { status: 'DELIVERED', label: 'Delivered Fresh', iconName: 'check-circle', icon: 'check-circle' },
];

let runtimeOrders = [...MOCK_SAMPLE_ORDERS];

export const orderRepository = {
  createOrder: async (orderPayload) => {
    if (!ENV.useMocks) {
      return orderService.createOrder(orderPayload);
    }
    await delay(500);

    // Duplicate submission protection: verify if transactionId already has an order
    if (orderPayload.transactionId) {
      const existing = runtimeOrders.find(
        (o) => o.transactionId === orderPayload.transactionId
      );
      if (existing) {
        return {
          success: true,
          order: existing,
          isDuplicateSubmission: true,
        };
      }
    }

    const newOrder = {
      id: 'ORD_MACRA_' + Math.floor(1000 + Math.random() * 9000),
      createdAt: new Date().toISOString(),
      status: 'CONFIRMED',
      kitchenId: orderPayload.kitchenId,
      kitchenName: orderPayload.kitchenName || 'Macra Central Kitchen #1',
      items: orderPayload.items || [],
      subtotal: orderPayload.subtotal || 0,
      discountAmount: orderPayload.discountAmount || 0,
      appliedCoupon: orderPayload.appliedCoupon || null,
      deliveryFee: orderPayload.deliveryFee || 0,
      packagingFee: orderPayload.packagingFee || 0,
      taxes: orderPayload.taxes || 0,
      totalAmount: orderPayload.totalAmount || 0,
      paymentMethod: orderPayload.paymentMethod || 'UPI (Online)',
      paymentStatus: 'CAPTURED',
      transactionId: orderPayload.transactionId,
      deliveryAddress: orderPayload.deliveryAddress,
      estimatedDeliveryMinutes: orderPayload.estimatedDeliveryMinutes || 25,
    };

    runtimeOrders.unshift(newOrder);

    return {
      success: true,
      order: newOrder,
      isDuplicateSubmission: false,
    };
  },

  getOrderHistory: async () => {
    if (!ENV.useMocks) {
      return orderService.fetchOrderHistory();
    }
    await delay(250);
    return {
      success: true,
      orders: runtimeOrders,
    };
  },

  getOrderById: async (orderId) => {
    if (!ENV.useMocks) {
      return orderService.fetchOrderDetails(orderId);
    }
    await delay(150);
    const order = runtimeOrders.find((o) => o.id === orderId);
    if (!order) {
      throw new Error('Order not found.');
    }
    return { success: true, order };
  },

  updateOrderStatus: async (orderId, newStatus) => {
    await delay(100);
    const order = runtimeOrders.find((o) => o.id === orderId);
    if (order) {
      order.status = newStatus;
      return { success: true, order };
    }
    return { success: false, error: 'Order not found.' };
  },

  /**
   * Submit or update review for an order (supports separate food and rider reviews)
   */
  submitOrderReview: async (orderId, reviewData) => {
    if (!ENV.useMocks) {
      return orderService.submitOrderReview(orderId, reviewData);
    }
    await delay(150);
    const order = runtimeOrders.find((o) => o.id === orderId);
    if (!order) {
      return { success: false, error: 'Order not found.' };
    }

    const prevReview = order.review || {};
    const foodRating = reviewData.foodRating !== undefined ? reviewData.foodRating : (prevReview.foodRating || 0);
    const riderRating = reviewData.riderRating !== undefined ? reviewData.riderRating : (prevReview.riderRating || 0);
    const foodSubmitted = reviewData.foodSubmitted !== undefined ? reviewData.foodSubmitted : (prevReview.foodSubmitted || (foodRating > 0));
    const riderSubmitted = reviewData.riderSubmitted !== undefined ? reviewData.riderSubmitted : (prevReview.riderSubmitted || (riderRating > 0));

    let overallRating = foodRating;
    if (foodRating > 0 && riderRating > 0) {
      overallRating = Math.round((foodRating + riderRating) / 2);
    } else if (riderRating > 0) {
      overallRating = riderRating;
    }

    const review = {
      ...prevReview,
      foodRating,
      riderRating,
      overallRating,
      foodTags: reviewData.foodTags !== undefined ? reviewData.foodTags : (prevReview.foodTags || []),
      feedbackMessage: reviewData.feedbackMessage !== undefined ? reviewData.feedbackMessage.trim() : (prevReview.feedbackMessage || ''),
      riderName: reviewData.riderName || prevReview.riderName || 'Rohan Kumar',
      foodSubmitted,
      riderSubmitted,
      reviewedAt: new Date().toISOString(),
    };

    order.review = review;
    return { success: true, order, review };
  },

  /**
   * Get review for an order
   */
  getOrderReview: async (orderId) => {
    if (!ENV.useMocks) {
      const res = await orderService.fetchOrderDetails(orderId);
      return { success: true, review: res?.order?.review || null };
    }
    await delay(80);
    const order = runtimeOrders.find((o) => o.id === orderId);
    if (!order) {
      return { success: false, error: 'Order not found.' };
    }
    return { success: true, review: order.review || null };
  },

  /**
   * Safe Reorder Revalidation
   * CRITICAL BUSINESS RULE: Never blindly reuse historical prices.
   * Revalidates product availability and retrieves current active catalogue pricing.
   */
  revalidateAndPrepareReorder: async (orderId) => {
    await delay(250);
    const order = runtimeOrders.find((o) => o.id === orderId);
    if (!order) {
      return { success: false, error: 'Order not found.' };
    }

    const revalidatedItems = [];
    let priceChangesDetected = false;

    for (const item of order.items) {
      try {
        const liveProductRes = await catalogueRepository.getProductById(item.id || item.productId || 'prod_1');
        const liveProduct = liveProductRes?.product;

        if (liveProduct && liveProduct.isAvailable !== false) {
          const currentBasePrice = liveProduct.price;
          // Calculate customization delta from options
          const customizationDelta = (item.customizations || []).reduce(
            (acc, opt) => acc + (opt.price || 0),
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
            customizations: item.customizations || [],
            customizationDelta,
          });
        }
      } catch (e) {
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
      priceChangesDetected,
      kitchenId: order.kitchenId,
      kitchenName: order.kitchenName,
    };
  },

  _reset: () => {
    runtimeOrders = [...MOCK_SAMPLE_ORDERS];
  },
};

export default orderRepository;

