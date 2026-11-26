// Formatting helpers shared by every view: money, dates and safe text.

// Whole dollars with a thousands separator, e.g. 1450 -> "$1,450".
// Cents appear only when the amount has them, e.g. 82.4 -> "$82.40".
export function money(amount) {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const rounded = Math.round(abs * 100) / 100;
  const text = Number.isInteger(rounded)
    ? rounded.toLocaleString('en-US')
    : rounded.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${sign}$${text}`;
}

// Signed money for transaction rows: income reads "+$2,450", spending "-$86".
export function signedMoney(amount) {
  return amount < 0 ? `-${money(-amount)}` : `+${money(amount)}`;
}

// A share as a whole percent, e.g. 0.236 -> "24%".
export function percent(share) {
  if (!Number.isFinite(share)) return '0%';
  return `${Math.round(share * 100)}%`;
}

// "2026-11-04" -> "Tue 4 Nov". Parsed by hand so no timezone can shift the day.
export function prettyDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getUTCDay()];
  const monthName = MONTH_NAMES[month - 1].slice(0, 3);
  return `${weekday} ${day} ${monthName}`;
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// "2026-11" -> "November 2026".
export function monthLabel(key) {
  const [year, month] = key.split('-').map(Number);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

// Escape text a visitor typed before it goes into the page.
export function esc(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Parse a typed amount: accepts "82", "82.4", "82.40", "$82.40", "1,250".
// Returns NaN for anything that is not a plain amount.
export function parseAmount(raw) {
  const cleaned = String(raw).replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return NaN;
  return Number(cleaned);
}
