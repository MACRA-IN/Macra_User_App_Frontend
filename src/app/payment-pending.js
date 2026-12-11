/**
 * Online payment gateway screens are disabled: Macra launches with Cash on Delivery only.
 * (The previous version simulated a bank gateway on the client.) Any link here goes back
 * to the Cash on Delivery step. Restore a real gateway flow when ONLINE_PAYMENTS_ENABLED
 * is switched on in macra-server.
 */
import { Redirect } from 'expo-router';

export default function DisabledOnlinePaymentScreen() {
  return <Redirect href="/payment-select" />;
}
