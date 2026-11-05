import { create } from 'zustand';
import type { Locale } from './locales';

const STORAGE_KEY = 'mm.locale';

function savedLocale(): Locale | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi') return saved;
  } catch {
    // storage unavailable (private mode) — treat as a first visit
  }
  return null;
}

/** `?lang=hi` / `?lang=en`: how search results and shared links open a page in a language. */
function urlLocale(): Locale | null {
  const lang = new URLSearchParams(location.search).get('lang');
  return lang === 'en' || lang === 'hi' ? lang : null;
}

/** Search-engine and link-preview crawlers: never stop them with the language picker. */
const CRAWLER = /bot|crawl|spider|slurp|lighthouse|facebookexternalhit|whatsapp|linkedin|embedly|preview|headless/i;

const fromUrl = urlLocale();
const saved = fromUrl ?? savedLocale();
if (fromUrl) {
  try {
    localStorage.setItem(STORAGE_KEY, fromUrl);
  } catch {
    // non-critical
  }
}

interface LocaleState {
  locale: Locale;
  /** False until the visitor picks a language; drives the first-visit language picker. */
  chosen: boolean;
  setLocale: (locale: Locale) => void;
}

/** The visitor's chosen language, remembered on this device. Until they choose, guess from the browser. */
export const useLocaleStore = create<LocaleState>((set) => ({
  locale: saved ?? (navigator.language?.toLowerCase().startsWith('hi') ? 'hi' : 'en'),
  chosen: saved !== null || CRAWLER.test(navigator.userAgent),
  setLocale: (locale) => {
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // non-critical
    }
    set({ locale, chosen: true });
  },
}));
