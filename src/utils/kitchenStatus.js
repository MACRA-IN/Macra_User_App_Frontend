/**
 * Customer-facing kitchen open/closed text. The server decides whether the kitchen is open
 * (GET /kitchens/:id/status -> isOpen, closedReason, opensAt; or a KITCHEN_CLOSED error with details.opensAt).
 * No imports: shared by screens and node tests.
 */

export const KITCHEN_CLOSED_TITLE = 'Kitchen is currently closed';

/** "8:00 am" -> "8:00 AM". Returns null for anything that is not a clock label. */
export function formatOpensAt(opensAt) {
  const text = String(opensAt || '').trim();
  const match = /^(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/i.exec(text);
  if (!match) return null;
  return `${Number(match[1])}:${match[2]} ${match[3].toUpperCase()}M`;
}

/** "Kitchen is currently closed" or "Kitchen is currently closed. Opens at 8:00 AM". */
export function kitchenClosedMessage(opensAt) {
  const at = formatOpensAt(opensAt);
  return at ? `${KITCHEN_CLOSED_TITLE}. Opens at ${at}` : KITCHEN_CLOSED_TITLE;
}

/** Status payload from /kitchens/:id/status (or null while unknown). Unknown counts as open: the server re-checks. */
export function isKitchenClosed(status) {
  return Boolean(status) && status.isOpen === false;
}

/** The app's normalized API error (apiClient) for a closed kitchen. */
export function isKitchenClosedError(err) {
  return err?.code === 'KITCHEN_CLOSED';
}

export function kitchenClosedErrorMessage(err) {
  return kitchenClosedMessage(err?.details?.opensAt);
}
