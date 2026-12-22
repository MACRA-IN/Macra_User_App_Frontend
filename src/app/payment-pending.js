/**
 * Macra Food — Payment Pending & Recovery Screen
 * Never falsely confirms an order until the backend reports paymentStatus === 'CAPTURED'.
 * Polls GET /api/v1/payments/:orderId/status and allows retrying Razorpay Checkout for the same order.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScreenContainer, AppIcon, AppText, PrimaryButton } from '../components';
import { colors, shadows, spacing } from '../theme';
import paymentService from '../services/api/paymentService';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import RazorpayCheckout from '../components/payment/RazorpayCheckout';

export default function PaymentPendingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const orderId = typeof params.orderId === 'string' ? params.orderId : '';
  const { customer } = useCustomerStore();
  const clearCart = useCartStore((s) => s.clearCart);

  const [statusData, setStatusData] = useState(null);
  const [checking, setChecking] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState('');
  const [intent, setIntent] = useState(null);
  const navigatedRef = useRef(false);
  const inFlightRef = useRef(false);

  const navigateToSuccess = useCallback(
    (data) => {
      if (navigatedRef.current) return;
      navigatedRef.current = true;
      clearCart();
      router.replace({
        pathname: '/payment-success',
        params: {
          orderId: data?.orderId || orderId,
          method: 'ONLINE',
          amount: String(data?.amount ?? ''),
          fromCheckout: '1',
        },
      });
    },
    [clearCart, orderId, router]
  );

  const checkStatus = useCallback(async () => {
    if (!orderId || inFlightRef.current || navigatedRef.current) return;
    inFlightRef.current = true;
    setError('');
    setChecking(true);
    try {
      const res = await paymentService.getPaymentStatus(orderId);
      const data = res?.data || res;
      setStatusData(data);
      const pStatus = String(data?.paymentStatus || '').toUpperCase();
      if (pStatus === 'CAPTURED' || data?.orderStatus === 'CONFIRMED') {
        navigateToSuccess(data);
      } else if (
        data?.orderStatus === 'PAYMENT_FAILED' ||
        pStatus === 'FAILED' ||
        pStatus === 'REFUND_REQUIRED' ||
        pStatus === 'REFUND_PENDING'
      ) {
        router.replace({
          pathname: '/payment-failed',
          params: {
            orderId: data?.orderId || orderId,
            reason:
              pStatus === 'REFUND_REQUIRED' || pStatus === 'REFUND_PENDING'
                ? 'Your payment was captured after the reservation expired. A refund is being processed.'
                : '',
          },
        });
      }
    } catch (err) {
      setError(err?.message || 'Could not check payment status right now. Please try again.');
    } finally {
      inFlightRef.current = false;
      setChecking(false);
    }
  }, [navigateToSuccess, orderId, router]);

  useEffect(() => {
    if (!orderId) {
      router.replace('/orders');
      return undefined;
    }
    checkStatus();
    const timer = setInterval(checkStatus, 4000);
    return () => clearInterval(timer);
  }, [checkStatus, orderId, router]);

  const handleRetryCheckout = async () => {
    if (!orderId || retrying) return;
    setError('');
    setRetrying(true);
    try {
      const res = await paymentService.retryPayment(orderId);
      const payIntent = res?.data || res?.paymentIntent || res;
      if (!payIntent?.orderId || !payIntent?.keyId) {
        throw new Error('Could not start payment checkout. Please check Your Orders.');
      }
      setIntent(payIntent);
    } catch (err) {
      setError(err?.message || 'Unable to reopen payment right now. Check status in a moment.');
      setRetrying(false);
    }
  };

  const onCheckoutSuccess = async (response) => {
    setIntent(null);
    try {
      const verifyRes = await paymentService.verifyPayment({
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });
      if (verifyRes?.verified || verifyRes?.order?.paymentStatus === 'CAPTURED') {
        navigateToSuccess({ orderId, amount: verifyRes?.order?.total });
        return;
      }
      await checkStatus();
    } catch {
      await checkStatus();
    } finally {
      setRetrying(false);
    }
  };

  const onCheckoutDismiss = () => {
    setIntent(null);
    setRetrying(false);
    setError('Payment was cancelled. Your order has not been confirmed yet.');
  };

  const onCheckoutFailure = (msg) => {
    setIntent(null);
    setRetrying(false);
    setError(msg || 'Payment could not be completed. Please try again.');
  };

  return (
    <ScreenContainer safeArea contentContainerStyle={styles.container}>
      <StatusBar style="dark" backgroundColor="#FFFBFC" />
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          {checking && !statusData ? (
            <ActivityIndicator size="large" color="#B45309" />
          ) : (
            <AppIcon name="clock" size={32} color="#B45309" />
          )}
        </View>

        <AppText variant="title" weight="bold" color="#0F172A" align="center" style={styles.title}>
          We're confirming your payment
        </AppText>
        <AppText variant="body" color="#475569" align="center" style={styles.subtitle}>
          If money was deducted, please wait while we verify your transaction. Your order will be sent to the kitchen only after confirmation.
        </AppText>

        {statusData?.orderCode ? (
          <View style={styles.metaPill}>
            <AppText variant="caption" weight="bold" color="#334155">
              Order #{statusData.orderCode} • ₹{statusData.amount}
            </AppText>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <AppText variant="caption" weight="semibold" color="#B91C1C" align="center">
              {error}
            </AppText>
          </View>
        ) : null}

        <View style={styles.actions}>
          <PrimaryButton
            title={checking ? 'Checking status...' : 'Check Payment Status'}
            onPress={checkStatus}
            loading={checking}
            disabled={checking || retrying}
            size="large"
          />

          <Pressable
            onPress={handleRetryCheckout}
            disabled={retrying || checking}
            style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.85 }]}
          >
            <AppText variant="bodySmall" weight="bold" color={colors.primary}>
              {retrying ? 'Opening Razorpay...' : 'Complete Payment Now'}
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => router.replace({ pathname: '/order-tracking', params: { orderId } })}
            style={styles.linkBtn}
          >
            <AppText variant="bodySmall" weight="semibold" color="#475569">
              View Order Details
            </AppText>
          </Pressable>

          <Pressable onPress={() => router.push('/support')} style={styles.linkBtn}>
            <AppText variant="caption" weight="semibold" color={colors.primary}>
              Need Help? Contact Support
            </AppText>
          </Pressable>
        </View>
      </View>

      <RazorpayCheckout
        intent={intent}
        prefill={{
          name: customer?.name || undefined,
          email: customer?.email || undefined,
          contact: customer?.phone || undefined,
        }}
        onSuccess={onCheckoutSuccess}
        onDismiss={onCheckoutDismiss}
        onFailure={onCheckoutFailure}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: '#FFFBFC',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#F3E1EA',
    alignItems: 'center',
    ...shadows.subtle,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    lineHeight: 21,
    marginBottom: 16,
  },
  metaPill: {
    backgroundColor: '#F8FAFC',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  errorBox: {
    width: '100%',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 10,
    marginBottom: 14,
  },
  actions: {
    width: '100%',
    gap: 10,
    marginTop: 4,
  },
  secondaryBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFF5F9',
    borderWidth: 1,
    borderColor: '#FFCAE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkBtn: {
    alignSelf: 'center',
    paddingVertical: Platform.OS === 'ios' ? 8 : 6,
  },
});
