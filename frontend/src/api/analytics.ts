import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { http } from '@/lib/http';
import { keys } from './keys';
import type {
  AnalyticsEvent,
  AnalyticsOptions,
  AnalyticsOverview,
  AnalyticsParams,
  AnalyticsSession,
  AnalyticsSlice,
  AnalyticsFunnel,
  InvestorAnalytics,
  InvestorAnalyticsDetail,
  LiveAnalytics,
  Page,
  PropertyAnalytics,
} from '@/types/api';

/** Query parameters without the empty ones, so the cache key and the URL stay clean. */
const clean = (params: AnalyticsParams) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));

const get = async <T>(url: string, params?: AnalyticsParams & { page?: number; size?: number }) =>
  (await http.get<T>(url, { params: params ? clean(params) : undefined })).data;

/** Who is online right now; refreshed every 5 seconds while the view is open. */
export function useLiveAnalytics() {
  return useQuery({ queryKey: keys.analytics.live, queryFn: () => get<LiveAnalytics>('/manage/analytics/live'), refetchInterval: 5_000 });
}

export function usePropertyAnalytics(params: AnalyticsParams) {
  return useQuery({
    queryKey: keys.analytics.properties(clean(params)),
    queryFn: () => get<{ properties: PropertyAnalytics[]; funnel: AnalyticsFunnel }>('/manage/analytics/properties', params),
    placeholderData: keepPreviousData,
  });
}

export function useInvestorAnalytics(params: AnalyticsParams) {
  return useQuery({
    queryKey: keys.analytics.investors(clean(params)),
    queryFn: () => get<InvestorAnalytics[]>('/manage/analytics/investors', params),
    placeholderData: keepPreviousData,
  });
}

export function useInvestorAnalyticsDetail(userId: string, params: AnalyticsParams) {
  return useQuery({
    queryKey: keys.analytics.investor(userId, clean(params)),
    queryFn: () => get<InvestorAnalyticsDetail>(`/manage/analytics/investors/${userId}`, params),
    placeholderData: keepPreviousData,
    refetchInterval: 15_000,
  });
}

// ---------------------------------------------------------------- admin only

export function useAnalyticsOverview(params: AnalyticsParams) {
  return useQuery({
    queryKey: keys.analytics.overview(clean(params)),
    queryFn: () => get<AnalyticsOverview>('/admin/analytics/overview', params),
    placeholderData: keepPreviousData,
  });
}

export function useAnalyticsBreakdown(dimension: string, params: AnalyticsParams, enabled = true) {
  return useQuery({
    queryKey: keys.analytics.breakdown(dimension, clean(params)),
    queryFn: async () => (await get<{ dimension: string; slices: AnalyticsSlice[] }>(`/admin/analytics/breakdown/${dimension}`, params)).slices,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useAnalyticsSessions(params: AnalyticsParams, page: number) {
  return useQuery({
    queryKey: keys.analytics.sessions(clean(params), page),
    queryFn: () => get<Page<AnalyticsSession>>('/admin/analytics/sessions', { ...params, page, size: 25 }),
    placeholderData: keepPreviousData,
  });
}

export function useAnalyticsSession(id: string | null) {
  return useQuery({
    queryKey: keys.analytics.session(id ?? ''),
    queryFn: () => get<{ session: AnalyticsSession; events: AnalyticsEvent[] }>(`/admin/analytics/sessions/${id}`),
    enabled: !!id,
  });
}

export function useAnalyticsOptions(enabled: boolean) {
  return useQuery({
    queryKey: keys.analytics.options,
    queryFn: () => get<AnalyticsOptions>('/admin/analytics/options', { from: '2020-01-01' }),
    staleTime: 5 * 60_000,
    enabled,
  });
}
