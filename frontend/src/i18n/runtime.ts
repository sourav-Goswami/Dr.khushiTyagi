import { dictionaries, type Locale } from './locales';

/**
 * The locale of the tree currently rendering. Plain helpers that can't use hooks (number/date formatting,
 * API error messages) read it from here. `LocaleScope` sets it synchronously during render, so every
 * component below a scope formats with that scope's locale.
 */
let active: Locale = 'en';

export function setActiveLocale(locale: Locale): void {
  active = locale;
}

export function activeLocale(): Locale {
  return active;
}

export function activeMessages() {
  return dictionaries[active];
}
