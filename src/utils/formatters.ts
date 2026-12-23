import type { Locale } from '../types/database';

const EN_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function parseDateSafe(input: string | Date): Date {
  if (input instanceof Date) return input;
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

/**
 * Formats numbers cleanly using Intl.NumberFormat per locale:
 * - VI: 1.280
 * - EN: 1,280
 */
export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions
): string {
  const safeVal = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', options).format(safeVal);
}

/**
 * Standardizes full date display across all screens:
 * - VI: DD thg MM, YYYY (e.g. 17 thg 02, 2027)
 * - EN: MMM D, YYYY (e.g. Feb 17, 2027)
 */
export function formatDisplayDate(input: string | Date, locale: Locale): string {
  const d = parseDateSafe(input);
  const year = d.getFullYear();
  const monthIndex = d.getMonth();
  const day = d.getDate();

  if (locale === 'vi') {
    const dd = String(day).padStart(2, '0');
    const mm = String(monthIndex + 1).padStart(2, '0');
    return `${dd} thg ${mm}, ${year}`;
  }

  return `${EN_SHORT_MONTHS[monthIndex]} ${day}, ${year}`;
}

/**
 * Compact date for chart axis ticks (DD/MM in VI, MMM D in EN)
 */
export function formatShortAxisDate(input: string | Date, locale: Locale): string {
  const d = parseDateSafe(input);
  const day = d.getDate();
  const monthIndex = d.getMonth();
  if (locale === 'vi') {
    return `${String(day).padStart(2, '0')}/${String(monthIndex + 1).padStart(2, '0')}`;
  }
  return `${EN_SHORT_MONTHS[monthIndex]} ${day}`;
}
