import type { AnalyticsEventType } from '@/types/api';

/** "45s", "3m 12s", "1h 05m". */
export function duration(seconds: number | null | undefined): string {
  const s = Math.max(0, Math.round(seconds ?? 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}

const PAGES: [RegExp, string][] = [
  [/^\/$/, 'Home'],
  [/^\/properties\/?$/, 'All offerings'],
  [/^\/login/, 'Sign in'],
  [/^\/signup/, 'Sign up'],
  [/^\/account/, 'Account'],
  [/^\/app\/?$/, 'Investor dashboard'],
  [/^\/app\/portfolio/, 'Portfolio'],
  [/^\/app\/earnings/, 'Returns'],
  [/^\/app\/discover/, 'Discover'],
  [/^\/app\/activity/, 'Activity'],
  [/^\/app\/onboarding/, 'Investor profile'],
];

/** A readable name for a page: the offering's name on its pages, otherwise what the page is. */
export function pageLabel(path: string, propertyName?: string | null): string {
  if (propertyName) return path.startsWith('/app/invest/') ? `Investing · ${propertyName}` : propertyName;
  return PAGES.find(([pattern]) => pattern.test(path))?.[1] ?? path;
}

export const EVENT_LABEL: Record<AnalyticsEventType, string> = {
  PAGE_VIEW: 'Viewed',
  CALCULATOR_USED: 'Ran the returns calculator',
  INVEST_START: 'Opened the invest flow',
  LEAD_SUBMITTED: 'Sent an enquiry',
  SIGN_UP: 'Created an account',
};

export const DEVICE_LABEL = { MOBILE: 'Mobile', TABLET: 'Tablet', DESKTOP: 'Desktop' } as const;

export const LANGUAGE_LABEL: Record<string, string> = { en: 'English', hi: 'हिन्दी' };

/** Change against the previous period, as a fraction (0.25 = +25 %); null when there was nothing before. */
export function change(current: number, previous: number): number | null {
  if (!previous) return current ? null : 0;
  return (current - previous) / previous;
}

/** Theme colours for charts drawn with CSS (`style`), so they follow the admin's theme. */
export const CHART = {
  brass: 'var(--color-brass)',
  terra: 'var(--color-terra)',
  moss: 'var(--color-moss)',
  ink: 'var(--color-ink)',
  umber: 'var(--color-umber)',
  light: 'var(--color-brass-light)',
  sand: 'var(--color-dune)',
};

export const SERIES_COLORS = [CHART.brass, CHART.terra, CHART.moss, CHART.umber, CHART.light, 'var(--color-brass-deep)', 'var(--color-mute)'];
