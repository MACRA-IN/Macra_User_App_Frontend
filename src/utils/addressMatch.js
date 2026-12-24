/**
 * Matching a guest's delivery spot to the account's saved addresses after sign-in.
 *
 * A guest browses with a location picked on the map or from GPS (id "loc_..."), which is not an
 * address saved on the server. Orders need a saved address, so after sign-in the app looks for a
 * saved address at the same place; if there is none, the customer picks or adds one.
 */
import { distanceMeters } from './mapGeo.js';

/** Saved addresses come from the server with numeric ids; guest/GPS spots do not. */
export const isSavedAddressId = (id) => id != null && /^[1-9]\d*$/.test(String(id));

/** Same building or gate: within this distance the saved address is the same place. */
export const SAME_PLACE_METERS = 150;

/** The saved address (with a pin) closest to `point`, if it is within `maxMeters`. */
export function savedAddressNear(addresses, point, maxMeters = SAME_PLACE_METERS) {
  if (!Array.isArray(addresses) || point?.latitude == null || point?.longitude == null) return null;
  let best = null;
  let bestDistance = Infinity;
  for (const address of addresses) {
    if (!address || address.latitude == null || address.longitude == null) continue;
    if (!isSavedAddressId(address.addressId || address.id)) continue;
    const distance = distanceMeters(point, address);
    if (distance < bestDistance) {
      best = address;
      bestDistance = distance;
    }
  }
  return bestDistance <= maxMeters ? best : null;
}

/**
 * Which saved address the Delivery Address screen highlights first: the current one if it is saved,
 * else a saved address at the current spot, else the default, else the first.
 */
export function initialSavedAddress(selected, addresses) {
  const list = Array.isArray(addresses) ? addresses : [];
  const selectedId = selected?.addressId || selected?.id;
  if (isSavedAddressId(selectedId)) {
    const same = list.find((a) => String(a.id) === String(selectedId));
    if (same) return same;
  }
  return savedAddressNear(list, selected) || list.find((a) => a.isDefault) || list[0] || null;
}
