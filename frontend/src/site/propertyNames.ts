import { useCallback, useMemo } from 'react';
import { usePropertyHindiNames } from '@/api/public';
import { useI18n } from '@/i18n';

const filled = (value?: string) => (value?.trim() ? value : undefined);

/**
 * Translates a property name (or locality / city) on screens that only know the property by id, slug or English
 * name —
 * portfolio, activity, withdrawals, the exchange. Falls back to the text the API sent.
 */
export function usePropertyNames() {
  const { locale } = useI18n();
  const { data } = usePropertyHindiNames(locale === 'hi');
  const index = useMemo(() => {
    const map = new Map<string, { name?: string; locality?: string; city?: string }>();
    for (const entry of data ?? []) {
      map.set(entry.id, entry);
      map.set(entry.slug, entry);
      map.set(entry.englishName, entry);
    }
    return map;
  }, [data]);
  return useCallback(
    (key: string | undefined, fallback: string, field: 'name' | 'locality' | 'city' = 'name') =>
      (locale === 'hi' && key ? filled(index.get(key)?.[field]) : undefined) ?? fallback,
    [index, locale],
  );
}
