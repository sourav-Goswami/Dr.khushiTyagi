import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { AnalyticsAudience, AnalyticsDevice, AnalyticsParams } from '@/types/api';

export type RangeKey = 'today' | '7d' | '30d' | '90d' | '12m' | 'all' | 'custom';

export const RANGES: { value: Exclude<RangeKey, 'custom'>; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '12m', label: '12 months' },
  { value: 'all', label: 'All time' },
];

/** Today's date in India time, as the API counts days. */
export function todayIst(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function shift(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function dateWindow(range: RangeKey, from?: string | null, to?: string | null): { from: string; to: string } {
  const today = todayIst();
  switch (range) {
    case 'today':
      return { from: today, to: today };
    case '30d':
      return { from: shift(today, -29), to: today };
    case '90d':
      return { from: shift(today, -89), to: today };
    case '12m':
      return { from: shift(today, -364), to: today };
    case 'all':
      return { from: '2020-01-01', to: today };
    case 'custom':
      return { from: from || shift(today, -6), to: to || today };
    default:
      return { from: shift(today, -6), to: today };
  }
}

/** Filter keys kept in the URL (besides the date range), so a filtered view can be shared or bookmarked. */
const FILTER_KEYS = ['propertyId', 'audience', 'device', 'os', 'browser', 'country', 'region', 'city', 'source', 'language'] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

/** Filters kept in the page URL. {@code defaultRange} applies until the visitor picks one. */
export function useAnalyticsFilters(defaultRange: RangeKey = '7d') {
  const [search, setSearch] = useSearchParams();
  const range = (search.get('range') as RangeKey | null) ?? defaultRange;

  const params = useMemo<AnalyticsParams>(() => {
    const dates = dateWindow(range, search.get('from'), search.get('to'));
    const filters: AnalyticsParams = { ...dates };
    for (const key of FILTER_KEYS) {
      const value = search.get(key);
      if (value) (filters as Record<string, string>)[key] = value;
    }
    filters.audience = (filters.audience as AnalyticsAudience | undefined) ?? undefined;
    filters.device = (filters.device as AnalyticsDevice | undefined) ?? undefined;
    return filters;
  }, [range, search]);

  const update = useCallback(
    (patch: Record<string, string | undefined>) =>
      setSearch(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
          return next;
        },
        { replace: true },
      ),
    [setSearch],
  );

  const active = FILTER_KEYS.filter((k) => search.get(k));
  const clear = () => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])));

  return { params, range, update, active, clear, search };
}
