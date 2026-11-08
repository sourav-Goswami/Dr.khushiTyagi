import type { FestivalSettings, FestivalWindow } from '@/types/api';

/**
 * India's festival calendar, as the site celebrates it. Festivals on a fixed date recur by themselves; those that
 * follow the lunar calendar carry suggested dates per year, which an admin confirms or corrects in Admin → Festivals
 * (a year with no dates simply shows nothing). Each window is the days the look shows, both included, in IST.
 */
export type FestivalId =
  | 'new-year'
  | 'lohri'
  | 'makar-sankranti'
  | 'vasant-panchami'
  | 'republic-day'
  | 'maha-shivratri'
  | 'holi'
  | 'eid-ul-fitr'
  | 'ram-navami'
  | 'baisakhi'
  | 'independence-day'
  | 'onam'
  | 'raksha-bandhan'
  | 'janmashtami'
  | 'ganesh-chaturthi'
  | 'navratri'
  | 'dussehra'
  | 'dhanteras'
  | 'diwali'
  | 'govardhan-puja'
  | 'bhai-dooj'
  | 'chhath'
  | 'guru-nanak-jayanti'
  | 'christmas';

interface FixedRule {
  kind: 'fixed';
  month: number;
  day: number;
  /** Days shown before the day itself (New Year's Eve, Christmas Eve). */
  before?: number;
  after?: number;
}

interface LunarRule {
  kind: 'lunar';
  /** Suggested dates by year: [first day, last day]. */
  dates: Record<number, [string, string]>;
}

export interface Festival {
  id: FestivalId;
  name: string;
  hindi: string;
  rule: FixedRule | LunarRule;
}

export const FESTIVALS: Festival[] = [
  { id: 'new-year', name: 'New Year', hindi: 'नव वर्ष', rule: { kind: 'fixed', month: 1, day: 1, before: 1 } },
  { id: 'lohri', name: 'Lohri', hindi: 'लोहड़ी', rule: { kind: 'fixed', month: 1, day: 13 } },
  { id: 'makar-sankranti', name: 'Makar Sankranti & Pongal', hindi: 'मकर संक्रांति', rule: { kind: 'fixed', month: 1, day: 14, after: 1 } },
  {
    id: 'vasant-panchami',
    name: 'Vasant Panchami',
    hindi: 'बसंत पंचमी',
    rule: { kind: 'lunar', dates: { 2026: ['2026-01-23', '2026-01-23'], 2027: ['2027-02-11', '2027-02-11'] } },
  },
  { id: 'republic-day', name: 'Republic Day', hindi: 'गणतंत्र दिवस', rule: { kind: 'fixed', month: 1, day: 26 } },
  {
    id: 'maha-shivratri',
    name: 'Maha Shivratri',
    hindi: 'महाशिवरात्रि',
    rule: { kind: 'lunar', dates: { 2026: ['2026-02-15', '2026-02-15'], 2027: ['2027-03-06', '2027-03-06'] } },
  },
  { id: 'holi', name: 'Holi', hindi: 'होली', rule: { kind: 'lunar', dates: { 2026: ['2026-03-03', '2026-03-04'], 2027: ['2027-03-21', '2027-03-22'] } } },
  {
    id: 'eid-ul-fitr',
    name: 'Eid ul-Fitr',
    hindi: 'ईद-उल-फ़ित्र',
    rule: { kind: 'lunar', dates: { 2026: ['2026-03-20', '2026-03-21'], 2027: ['2027-03-09', '2027-03-10'] } },
  },
  {
    id: 'ram-navami',
    name: 'Ram Navami',
    hindi: 'राम नवमी',
    rule: { kind: 'lunar', dates: { 2026: ['2026-03-26', '2026-03-26'], 2027: ['2027-04-15', '2027-04-15'] } },
  },
  { id: 'baisakhi', name: 'Baisakhi', hindi: 'बैसाखी', rule: { kind: 'fixed', month: 4, day: 14 } },
  { id: 'independence-day', name: 'Independence Day', hindi: 'स्वतंत्रता दिवस', rule: { kind: 'fixed', month: 8, day: 15 } },
  { id: 'onam', name: 'Onam', hindi: 'ओणम', rule: { kind: 'lunar', dates: { 2026: ['2026-08-26', '2026-08-26'], 2027: ['2027-09-12', '2027-09-12'] } } },
  {
    id: 'raksha-bandhan',
    name: 'Raksha Bandhan',
    hindi: 'रक्षा बंधन',
    rule: { kind: 'lunar', dates: { 2026: ['2026-08-28', '2026-08-28'], 2027: ['2027-08-17', '2027-08-17'] } },
  },
  {
    id: 'janmashtami',
    name: 'Janmashtami',
    hindi: 'जन्माष्टमी',
    rule: { kind: 'lunar', dates: { 2026: ['2026-09-04', '2026-09-04'], 2027: ['2027-08-25', '2027-08-25'] } },
  },
  {
    id: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi',
    hindi: 'गणेश चतुर्थी',
    rule: { kind: 'lunar', dates: { 2026: ['2026-09-14', '2026-09-14'], 2027: ['2027-09-04', '2027-09-04'] } },
  },
  {
    id: 'navratri',
    name: 'Navratri',
    hindi: 'नवरात्रि',
    rule: { kind: 'lunar', dates: { 2026: ['2026-10-11', '2026-10-19'], 2027: ['2027-09-30', '2027-10-08'] } },
  },
  {
    id: 'dussehra',
    name: 'Dussehra',
    hindi: 'दशहरा',
    rule: { kind: 'lunar', dates: { 2026: ['2026-10-20', '2026-10-20'], 2027: ['2027-10-09', '2027-10-09'] } },
  },
  {
    id: 'dhanteras',
    name: 'Dhanteras',
    hindi: 'धनतेरस',
    rule: { kind: 'lunar', dates: { 2026: ['2026-11-06', '2026-11-07'], 2027: ['2027-10-27', '2027-10-28'] } },
  },
  {
    id: 'diwali',
    name: 'Diwali',
    hindi: 'दीपावली',
    rule: { kind: 'lunar', dates: { 2026: ['2026-11-08', '2026-11-09'], 2027: ['2027-10-29', '2027-10-29'] } },
  },
  {
    id: 'govardhan-puja',
    name: 'Govardhan Puja',
    hindi: 'गोवर्धन पूजा',
    rule: { kind: 'lunar', dates: { 2026: ['2026-11-10', '2026-11-10'], 2027: ['2027-10-30', '2027-10-30'] } },
  },
  {
    id: 'bhai-dooj',
    name: 'Bhai Dooj',
    hindi: 'भाई दूज',
    rule: { kind: 'lunar', dates: { 2026: ['2026-11-11', '2026-11-11'], 2027: ['2027-10-31', '2027-10-31'] } },
  },
  {
    id: 'chhath',
    name: 'Chhath Puja',
    hindi: 'छठ पूजा',
    rule: { kind: 'lunar', dates: { 2026: ['2026-11-15', '2026-11-15'], 2027: ['2027-11-04', '2027-11-04'] } },
  },
  {
    id: 'guru-nanak-jayanti',
    name: 'Guru Nanak Jayanti',
    hindi: 'गुरु नानक जयंती',
    rule: { kind: 'lunar', dates: { 2026: ['2026-11-24', '2026-11-24'], 2027: ['2027-11-14', '2027-11-14'] } },
  },
  { id: 'christmas', name: 'Christmas', hindi: 'क्रिसमस', rule: { kind: 'fixed', month: 12, day: 25, before: 1 } },
];

export const FESTIVAL_BY_ID = Object.fromEntries(FESTIVALS.map((f) => [f.id, f])) as Record<FestivalId, Festival>;

export function isFestivalId(value: string | null | undefined): value is FestivalId {
  return !!value && value in FESTIVAL_BY_ID;
}

const pad = (n: number) => String(n).padStart(2, '0');

function shift(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Today's date in India, YYYY-MM-DD. */
export function todayInIndia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** The built-in dates for a year, or null when a lunar festival has none for it. */
export function suggestedWindow(festival: Festival, year: number): FestivalWindow | null {
  const rule = festival.rule;
  if (rule.kind === 'fixed') {
    const day = `${year}-${pad(rule.month)}-${pad(rule.day)}`;
    return { start: shift(day, -(rule.before ?? 0)), end: shift(day, rule.after ?? 0) };
  }
  const dates = rule.dates[year];
  return dates ? { start: dates[0], end: dates[1] } : null;
}

/** The dates in force for a year: the admin's, else the suggested ones. */
export function windowFor(festival: Festival, year: number, settings?: FestivalSettings): FestivalWindow | null {
  return settings?.festivals[festival.id]?.dates?.[String(year)] ?? suggestedWindow(festival, year);
}

export function isEnabled(festival: Festival, settings?: FestivalSettings): boolean {
  return settings?.festivals[festival.id]?.enabled ?? true;
}

export interface Occurrence {
  festival: Festival;
  year: number;
  window: FestivalWindow | null;
}

/** This year's occurrence, or next year's once this year's has passed. */
export function nextOccurrence(festival: Festival, today: string, settings?: FestivalSettings): Occurrence {
  const year = Number(today.slice(0, 4));
  for (const y of [year, year + 1]) {
    const window = windowFor(festival, y, settings);
    if (window && window.end >= today) return { festival, year: y, window };
    if (!window && y > year) return { festival, year: y, window: null };
  }
  return { festival, year: year + 1, window: null };
}

/** The festival to show today: switched on, today inside its window; the shortest window wins an overlap. */
export function activeFestival(settings: FestivalSettings | undefined, today: string): Festival | null {
  if (!settings?.enabled) return null;
  let best: { festival: Festival; length: number } | null = null;
  for (const festival of FESTIVALS) {
    if (!isEnabled(festival, settings)) continue;
    const window = nextOccurrence(festival, today, settings).window;
    if (!window || window.start > today || window.end < today) continue;
    const length = daysBetween(window.start, window.end);
    if (!best || length < best.length) best = { festival, length };
  }
  return best?.festival ?? null;
}
