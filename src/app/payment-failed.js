/**
 * Macra Food — Payment Failed Screen
 * Offers safe Retry Payment (same order), Change Payment Method, or Back to Checkout.
 */

import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScreenContainer, AppIcon, AppText, PrimaryButton } from '../components';
import { colors, shadows, spacing } from '../theme';
import paymentService from '../services/api/paymentService';
import useCustomerStore from '../store/useCustomerStore';
import useCartStore from '../store/useCartStore';
import RazorpayCheckout from '../components/payment/RazorpayCheckout';

export default function PaymentFailedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const orderId = typeof params.orderId === 'string' ? params.orderId : '';
  const reason = typeof params.reason === 'string' ? params.reason : '';
  const { customer } = useCustomerStore();
  const clearCart = useCartStore((s) => s.clearCart);

  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState('');
  const [intent, setIntent] = useState(null);

  const handleRetry = async () => {
    if (!orderId) {
      router.replace('/payment-select');
      return;
    }
    setError('');
    setRetrying(true);
    try {
      const res = await paymentService.retryPayment(orderId);
      const payIntent = res?.data || res?.paymentIntent || res;
      if (!payIntent?.orderId || !payIntent?.keyId) {
        throw new Error('Could not restart payment. Please try choosing another method.');
      }
      setIntent(payIntent);
    } catch (err) {
      setError(err?.message || 'Unable to retry payment right now. Please choose another payment method.');
      setRetrying(false);
    }
  };

  const onSuccess = async (response) => {
    setIntent(null);
    try {
      const verifyRes = await paymentService.verifyPayment({
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });
      if (verifyRes?.verified || verifyRes?.order?.paymentStatus === 'CAPTURED') {
        clearCart();
        router.replace({
          pathname: '/payment-success',
          params: {
            orderId,
            method: 'ONLINE',
            amount: String(verifyRes?.order?.total ?? ''),
            fromCheckout: '1',
          },
        });
        return;
      }
      router.replace({ pathname: '/payment-pending', params: { orderId, fromCheckout: '1' } });
    } catch {
      router.replace({ pathname: '/payment-pending', params: { orderId, fromCheckout: '1' } });
    } finally {
      setRetrying(false);
    }
  };

  return (
    <ScreenContainer safeArea contentContainerStyle={styles.container}>
      <StatusBar style="dark" backgroundColor="#FFFBFC" />
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <AppIcon name="x-circle" size={34} color="#DC2626" />
        </View>

        <AppText variant="title" weight="bold" color="#0F172A" align="center" style={styles.title}>
          Payment couldn't be completed
        </AppText>
        <AppText variant="body" color="#475569" align="center" style={styles.subtitle}>
          {reason || 'Your order has not been confirmed and was not sent to the kitchen. No duplicate order was created.'}
        </AppText>

        {error ? (
          <View style={styles.errorBox}>
            <AppText variant="caption" weight="semibold" color="#B91C1C" align="center">
              {error}
            </AppText>
          </View>
        ) : null}

        <View style={styles.actions}>
          <PrimaryButton
            title={retrying ? 'Opening checkout...' : 'Retry Payment'}
            onPress={handleRetry}
            loading={retrying}
            disabled={retrying}
            size="large"
          />

          <Pressable
            onPress={() => router.replace('/payment-select')}
            style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.85 }]}
          >
            <AppText variant="bodySmall" weight="bold" color={colors.primary}>
              Change Payment Method
            </AppText>
          </Pressable>

          <Pressable onPress={() => router.replace('/cart')} style={styles.linkBtn}>
            <AppText variant="bodySmall" weight="semibold" color="#475569">
              Back to Checkout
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
        onSuccess={onSuccess}
        onDismiss={() => {
          setIntent(null);
          setRetrying(false);
        }}
        onFailure={(msg) => {
          setIntent(null);
          setRetrying(false);
          setError(msg || 'Payment failed. Please try again.');
        }}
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
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    lineHeight: 21,
    marginBottom: 18,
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
    paddingVertical: 8,
  },
});
