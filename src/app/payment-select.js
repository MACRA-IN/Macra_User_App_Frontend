/**
 * The separate "Payment Options" page was removed: Review Order's "Proceed to Pay" opens the Razorpay gateway
 * directly (useOnlineCheckout), and the payment method (UPI, cards, netbanking, wallets) is chosen inside the
 * gateway. This route only exists so old links and back-stack entries land on Review Order.
 */
import { Redirect } from 'expo-router';

export default function PaymentSelectRedirect() {
  return <Redirect href="/cart" />;
}
