/**
 * Legacy route: online payment runs inside the Razorpay gateway opened from Review Order ("Proceed to Pay").
 * Any link here goes back to Review Order.
 */
import { Redirect } from 'expo-router';

export default function PaymentProcessingRedirect() {
  return <Redirect href="/cart" />;
}
