import { useCallback } from 'react';
import { useI18n } from '@/i18n';
import type { PropertySummary } from '@/types/api';

const filled = (value?: string) => (value?.trim() ? value : undefined);

/**
 * Shows an offering in the visitor's language: in Hindi, each field an admin translated replaces the English one;
 * untranslated fields (and everything in English) stay as they are.
 */
export function useLocalizedProperty() {
  const { locale } = useI18n();
  return useCallback(
    <T extends PropertySummary>(p: T): T =>
      locale !== 'hi' || !p.hi
        ? p
        : {
            ...p,
            name: filled(p.hi.name) ?? p.name,
            tagline: filled(p.hi.tagline) ?? p.tagline,
            locality: filled(p.hi.locality) ?? p.locality,
            city: filled(p.hi.city) ?? p.city,
            state: filled(p.hi.state) ?? p.state,
          },
    [locale],
  );
}
