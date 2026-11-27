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

// A share to one decimal place, e.g. 0.4396 -> "44.0%".
export function percent1(share) {
  if (!Number.isFinite(share)) return '0.0%';
  return `${(share * 100).toFixed(1)}%`;
}

// Signed percentage-point difference, e.g. +0.0728 -> "+7.3 pts".
export function signedPoints(deltaShare) {
  if (!Number.isFinite(deltaShare)) return '0.0 pts';
  const pts = Math.round(deltaShare * 1000) / 10;
  const sign = pts > 0 ? '+' : pts < 0 ? '-' : '';
  return `${sign}${Math.abs(pts).toFixed(1)} pts`;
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

// "2026-11" -> "Nov".
export function shortMonthName(key) {
  const [, month] = key.split('-').map(Number);
  return MONTH_NAMES[month - 1].slice(0, 3);
}

// "2026-11" -> "Nov 2026".
export function shortMonthLabel(key) {
  const [year, month] = key.split('-').map(Number);
  return `${MONTH_NAMES[month - 1].slice(0, 3)} ${year}`;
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

// Signed percentage change from previous to current, e.g. "+6.3%" or "-5.9%".
// Returns null when previous is zero or non-positive.
export function signedPercentDelta(current, previous) {
  if (!Number.isFinite(previous) || previous <= 0) return null;
  const pct = Math.round(((current - previous) / previous) * 1000) / 10;
  const sign = pct > 0 ? '+' : pct < 0 ? '-' : '';
  return `${sign}${Math.abs(pct).toFixed(1)}%`;
}

// Escape a single CSV cell per RFC 4180.
export function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
