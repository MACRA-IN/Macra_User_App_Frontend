/** Price formatting shared by PriceText (pure; amounts always come from the server). */

/** 120 -> '₹120', 99.5 -> '₹99.50', invalid -> '' */
export function formatRupees(amount) {
  const n = typeof amount === 'string' && amount.trim() !== '' ? Number(amount) : amount;
  if (typeof n !== 'number' || !Number.isFinite(n)) return '';
  const abs = Math.abs(n);
  const text = Number.isInteger(abs) ? String(abs) : abs.toFixed(2);
  return `${n < 0 ? '-' : ''}₹${text}`;
}

/** True when an old price should be shown struck through next to the current one. */
export function showsOriginal(amount, originalAmount) {
  if (originalAmount == null || originalAmount === '' || amount == null || amount === '') return false;
  const a = Number(amount);
  const o = Number(originalAmount);
  return Number.isFinite(a) && Number.isFinite(o) && o > a;
}
