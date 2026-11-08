import { useCallback } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { http } from '@/lib/http';
import { keys } from './keys';
import { useI18n } from '@/i18n/context';
import { useLocalizedProperty } from '@/site/propertyText';
import type {
  FestivalSettings,
  LeadType,
  Page,
  PropertyDetail,
  PropertyHindiName,
  PropertyStatus,
  PropertySummary,
  PropertyType,
  PublicStats,
  SiteContent,
} from '@/types/api';

export interface PropertyFilters {
  status?: PropertyStatus;
  type?: PropertyType;
  city?: string;
  q?: string;
  size?: number;
}

export interface BuildInfo {
  number: string;
  sha: string;
  time: string;
}

/** The build the API is running, to compare with the one this page was served from. */
export function useServerBuild() {
  return useQuery({
    queryKey: keys.build,
    queryFn: async () => (await http.get<BuildInfo>('/public/build')).data,
    staleTime: 60_000,
    retry: false,
  });
}

/** Which festival looks are switched on, and their dates. */
export function useFestivalSettings() {
  return useQuery({
    queryKey: keys.festivals,
    queryFn: async () => (await http.get<FestivalSettings>('/public/festivals')).data,
    staleTime: 10 * 60_000,
    retry: false,
  });
}

/** Offerings in the visitor's language (Hindi text an admin entered replaces the English where present). */
export function useProperties(filters: PropertyFilters = {}) {
  const localize = useLocalizedProperty();
  const select = useCallback((page: Page<PropertySummary>) => ({ ...page, content: page.content.map(localize) }), [localize]);
  return useQuery({
    queryKey: keys.properties(filters),
    queryFn: async () => (await http.get<Page<PropertySummary>>('/public/properties', { params: { size: 24, ...filters } })).data,
    select,
  });
}

/** One offering in the visitor's language, including its description, tenant and highlights. */
export function useProperty(slug: string) {
  const localize = useLocalizedProperty();
  const { locale } = useI18n();
  const select = useCallback(
    (detail: PropertyDetail): PropertyDetail => {
      const hi = locale === 'hi' ? detail.hi : undefined;
      return {
        ...detail,
        summary: localize(detail.summary),
        description: hi?.description?.trim() ? hi.description : detail.description,
        tenant: hi?.tenant?.trim() ? hi.tenant : detail.tenant,
        highlights: hi?.highlights?.length ? hi.highlights : detail.highlights,
      };
    },
    [localize, locale],
  );
  return useQuery({
    queryKey: keys.property(slug),
    queryFn: async () => (await http.get<PropertyDetail>(`/public/properties/${slug}`)).data,
    enabled: !!slug,
    select,
  });
}

export function usePublicStats() {
  return useQuery({ queryKey: keys.stats, queryFn: async () => (await http.get<PublicStats>('/public/stats')).data, staleTime: 5 * 60_000 });
}

/** Hindi names of public offerings (only those that have one), for screens that show a property by name only. */
export function usePropertyHindiNames(enabled = true) {
  return useQuery({
    queryKey: keys.hindiNames,
    queryFn: async () => (await http.get<PropertyHindiName[]>('/public/properties/hindi-names')).data,
    staleTime: 5 * 60_000,
    enabled,
  });
}

/** Contact details, hero, footer, story and FAQ — edited by admins in the console. */
export function useSiteContent() {
  return useQuery({ queryKey: keys.site, queryFn: async () => (await http.get<SiteContent>('/public/site')).data, staleTime: 5 * 60_000 });
}

export function useCaptureLead() {
  return useMutation({
    mutationFn: async (input: { name: string; email: string; phone?: string; message?: string; type: LeadType }) => {
      await http.post('/public/leads', { ...input, phone: input.phone || undefined });
    },
  });
}
