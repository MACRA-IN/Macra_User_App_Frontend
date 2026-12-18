/**
 * Macra Food — Legacy Checkout Route Redirect
 * Basket and order review are consolidated on /cart; redirect /checkout directly there.
 */

import React from 'react';
import { Redirect } from 'expo-router';

export default function CheckoutRedirectScreen() {
  return <Redirect href="/cart" />;
}
