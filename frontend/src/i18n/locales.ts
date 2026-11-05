import { en, type Messages } from './messages/en';
import { hi } from './messages/hi';

export type Locale = 'en' | 'hi';

export const dictionaries: Record<Locale, Messages> = { en, hi };

export const LOCALES: Locale[] = ['en', 'hi'];
