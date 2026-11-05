import { activeMessages } from '@/i18n/runtime';

/**
 * Indian-style money and number formatting (lakh / crore). Digits always use Indian grouping;
 * unit words ("Cr" / "करोड़") and date wording follow the active locale.
 */

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inrPrecise = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ₹4,61,00,000 */
export function rupees(value: number | null | undefined, precise = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `₹${(precise ? inrPrecise : inr).format(value)}`;
}

/** ₹4.61 Cr · ₹15 L · ₹82,000 */
export function compactRupees(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  const { crore, lakh } = activeMessages().format;
  if (abs >= 1e7) return `${sign}₹${trim(abs / 1e7)} ${crore}`;
  if (abs >= 1e5) return `${sign}₹${trim(abs / 1e5)} ${lakh}`;
  return `${sign}₹${inr.format(abs)}`;
}

function trim(n: number): string {
  return n >= 100 ? n.toFixed(0) : n.toFixed(2).replace(/\.?0+$/, '');
}

export function percent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined) return '—';
  return `${value.toFixed(digits)}%`;
}

export function number(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : inr.format(value);
}

export function date(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

export function dateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString(intlLocale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function relativeTime(value: string): string {
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(intlLocale(), { numeric: 'auto' });
  if (Math.abs(diff) < 60) return activeMessages().format.justNow;
  if (Math.abs(diff) < 3600) return rtf.format(-Math.round(diff / 60), 'minute');
  if (Math.abs(diff) < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
  if (Math.abs(diff) < 86400 * 30) return rtf.format(-Math.round(diff / 86400), 'day');
  return date(value);
}

/** Month + year label, e.g. "October 2026" / "अक्तूबर 2026". */
export function monthYear(value: string): string {
  return new Date(value).toLocaleDateString(intlLocale(), { month: 'long', year: 'numeric' });
}

/** "22 Oct" for a day, "Oct" for a `YYYY-MM` month. */
export function dayMonth(value: string): string {
  return new Date(value).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'short' });
}

export function shortMonth(yearMonth: string): string {
  return new Date(`${yearMonth}-01T00:00:00`).toLocaleDateString(intlLocale(), { month: 'short' });
}

function intlLocale(): string {
  return activeMessages().meta.intlLocale;
}

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function titleCase(enumValue: string): string {
  return enumValue
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function sqft(value?: number): string {
  if (!value) return '—';
  if (value >= 43560) return `${(value / 43560).toFixed(1)} acre`;
  return `${inr.format(value)} sq.ft`;
}
