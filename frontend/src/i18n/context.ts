import { createContext, useContext } from 'react';
import { dictionaries, type Locale } from './locales';
import type { Messages } from './messages/en';

export interface I18nValue {
  locale: Locale;
  m: Messages;
}

export const I18nContext = createContext<I18nValue>({ locale: 'en', m: dictionaries.en });

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}

/** Typed access to the current dictionary: `const m = useMessages(); m.hero.explore`. */
export function useMessages(): Messages {
  return useContext(I18nContext).m;
}
