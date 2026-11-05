import { useEffect, type ReactNode } from 'react';
import { I18nContext } from './context';
import { dictionaries, type Locale } from './locales';
import { useLocaleStore } from './localeStore';
import { setActiveLocale } from './runtime';

/**
 * Provides a locale to a subtree. The root scope follows the visitor's choice; nested scopes can pin a
 * locale (the staff consoles are always English).
 */
export function LocaleScope({ locale, children }: { locale: Locale; children: ReactNode }) {
  setActiveLocale(locale);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = dictionaries[locale].meta.htmlLang;
    setActiveLocale(locale);
    return () => {
      root.lang = previous;
    };
  }, [locale]);

  return <I18nContext.Provider value={{ locale, m: dictionaries[locale] }}>{children}</I18nContext.Provider>;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useLocaleStore((s) => s.locale);
  return <LocaleScope locale={locale}>{children}</LocaleScope>;
}
