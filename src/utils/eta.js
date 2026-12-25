/**
 * Delivery-time display. The server calculates the estimate (see macra-server docs/eta-design.md) and sends
 * etaRange { lo, hi, confidence }; the app only formats and smooths it. No imports: shared by screens and node tests.
 */

export const ZONE_DEFAULT_ETA_MINUTES = 30;
export const DEFAULT_BAND_MINUTES = 5;
// Changes smaller than this are not shown, so the number does not flicker on every refresh.
export const MIN_VISIBLE_CHANGE_MINUTES = 2;

const toInt = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : null;
};

/** A range from the server's etaRange, or from a single minutes value plus the default band. */
export function rangeFrom(source, { band = DEFAULT_BAND_MINUTES } = {}) {
  if (!source) return null;
  const lo = toInt(source.etaRange?.lo ?? source.lo);
  const hi = toInt(source.etaRange?.hi ?? source.hi);
  if (lo != null && hi != null && hi >= lo) return { lo: Math.max(1, lo), hi: Math.max(1, hi) };
  const minutes = toInt(source.estimatedDeliveryMinutes ?? source.minutes);
  if (minutes == null) return null;
  const from = Math.max(1, minutes);
  return { lo: from, hi: from + band };
}

/**
 * Delivery-time range, e.g. "18–23 min" (or "18 min" when lo === hi).
 */
export function formatEtaRange(range) {
  if (!range) return null;
  const lo = Math.max(1, Math.round(Number(range.lo)));
  const hi = Math.max(lo, Math.round(Number(range.hi ?? lo)));
  return hi > lo ? `${lo}–${hi} min` : `${lo} min`;
}

/**
 * Keep the shown range steady: ignore changes under MIN_VISIBLE_CHANGE_MINUTES, never go below 1 minute
 * (an ETA in the past is never shown).
 */
export function smoothRange(previous, next) {
  if (!next) return previous || null;
  const safe = { lo: Math.max(1, next.lo), hi: Math.max(1, next.hi) };
  if (!previous) return safe;
  if (Math.abs(safe.lo - previous.lo) < MIN_VISIBLE_CHANGE_MINUTES && Math.abs(safe.hi - previous.hi) < MIN_VISIBLE_CHANGE_MINUTES) {
    return previous;
  }
  return safe;
}

/**
 * What the home header shows, never the words "Live ETA":
 *  - an active order -> its live range
 *  - otherwise the address-level estimate range
 *  - while loading -> { skeleton: true }
 *  - when the calculation failed -> the zone default (ServiceZone.etaMinutes, default 30) as a range
 */
export function homeEtaDisplay({ activeOrder = null, kitchen = null, status = 'ready', zoneEtaMinutes = null } = {}) {
  const orderRange = activeOrder ? rangeFrom(activeOrder) : null;
  if (orderRange) return { text: formatEtaRange(orderRange), range: orderRange, source: 'ACTIVE_ORDER' };
  const kitchenRange = kitchen ? rangeFrom(kitchen) : null;
  if (kitchenRange) return { text: formatEtaRange(kitchenRange), range: kitchenRange, source: 'ESTIMATE' };
  if (status === 'loading') return { text: null, skeleton: true, source: 'LOADING' };
  const zone = toInt(zoneEtaMinutes ?? kitchen?.zoneEtaMinutes) ?? ZONE_DEFAULT_ETA_MINUTES;
  const fallback = rangeFrom({ minutes: zone });
  return { text: formatEtaRange(fallback), range: fallback, source: 'ZONE_DEFAULT' };
}
