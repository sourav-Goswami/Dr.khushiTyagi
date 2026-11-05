import { useCallback } from 'react';
import type { LocalizedText } from '@/types/api';
import { useI18n } from './context';

/** Picks the visitor's language from admin-edited copy, falling back to English when the Hindi version is blank. */
export function useLocalized() {
  const { locale } = useI18n();
  return useCallback((text?: LocalizedText) => (!text ? '' : locale === 'hi' && text.hi?.trim() ? text.hi : text.en), [locale]);
}
