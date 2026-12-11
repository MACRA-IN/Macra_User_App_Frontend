/**
 * After sign-in (and after a restored session), load the account's own data from the backend so a
 * returning customer gets their saved addresses and default address on any device. The backend
 * identifies the customer from the access token; no user id is sent from the app.
 */
import addressRepository from '../../repositories/addressRepository';
import useCustomerStore from '../../store/useCustomerStore';
import useLocationStore from '../../store/useLocationStore';

let inFlight = null;

export function syncAccountData({ applyDefaultAddress = true } = {}) {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    if (!useCustomerStore.getState().isAuthenticated) return { addresses: [], defaultAddress: null };
    try {
      const addresses = await addressRepository.getAddresses();
      useCustomerStore.getState().setSavedAddresses(addresses);
      const defaultAddress = addresses.find((a) => a.isDefault) || null;
      const hasDelivery = Boolean(useLocationStore.getState().deliveryLocation);
      if (applyDefaultAddress && defaultAddress && !hasDelivery && defaultAddress.latitude != null) {
        useLocationStore.getState().setDeliveryFromSaved(defaultAddress);
        useCustomerStore.getState().setSelectedAddress(defaultAddress);
      }
      return { addresses, defaultAddress };
    } catch (error) {
      // Offline or server error: keep what is on screen; screens that need addresses reload them.
      return { addresses: useCustomerStore.getState().savedAddresses || [], defaultAddress: null, error };
    }
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
