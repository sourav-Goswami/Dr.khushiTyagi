/**
 * The platform's colours. Every colour on every screen comes from one of these tokens (the CSS variables
 * `--color-<token>` that Tailwind's `bg-ink`, `text-brass`, … read), so a theme is just a value per token. Admins
 * pick one in Site content → Theme; only the tokens that differ from the built-in palette are stored.
 */
export const THEME_TOKENS = [
  'cream',
  'paper',
  'sand',
  'dune',
  'ink',
  'ink-soft',
  'umber',
  'mute',
  'brass',
  'brass-deep',
  'brass-light',
  'terra',
  'moss',
  'sage',
  'rust',
  'blush',
  'amber',
  'amber-ink',
  'sky',
  'sky-ink',
  'glow',
] as const;

export type ThemeToken = (typeof THEME_TOKENS)[number];
export type Palette = Record<ThemeToken, string>;

export const DEFAULT_PALETTE: Palette = {
  cream: '#f5f1ea',
  paper: '#faf7f1',
  sand: '#efe9da',
  dune: '#e6dcc8',
  ink: '#15110d',
  'ink-soft': '#2c1e12',
  umber: '#4a3a2a',
  mute: '#6e6558',
  brass: '#b08d57',
  'brass-deep': '#816537',
  'brass-light': '#d9bf8c',
  terra: '#c17b4a',
  moss: '#2d6a4f',
  sage: '#d6eddc',
  rust: '#a8432f',
  blush: '#f6dfd6',
  amber: '#f7e7c6',
  'amber-ink': '#8a5a12',
  sky: '#e3e9f2',
  'sky-ink': '#2f4a6b',
  glow: '#7ee2a8',
};

export interface TokenMeta {
  label: string;
  /** Where the colour shows, in the admin's words. */
  usage: string;
}

export const TOKEN_META: Record<ThemeToken, TokenMeta> = {
  cream: { label: 'Page', usage: 'The background behind every page.' },
  paper: { label: 'Cards', usage: 'Cards, panels, inputs and dialogs.' },
  sand: { label: 'Soft fill', usage: 'Quiet fills, loading shimmer, empty photos.' },
  dune: { label: 'Deep fill', usage: 'Fills one step darker than soft fill.' },
  ink: { label: 'Ink', usage: 'Main text, dark sections, the footer and primary buttons.' },
  'ink-soft': { label: 'Ink, softer', usage: 'Hover on dark buttons and the warm tint in shadows.' },
  umber: { label: 'Secondary text', usage: 'Body copy that sits below headings.' },
  mute: { label: 'Muted text', usage: 'Hints, captions and chart axes.' },
  brass: { label: 'Accent', usage: 'The signature colour: highlights, focus rings, gold buttons.' },
  'brass-deep': { label: 'Accent, deep', usage: 'Accent text on light backgrounds.' },
  'brass-light': { label: 'Accent, light', usage: 'Accent text and lines on dark backgrounds.' },
  terra: { label: 'Second accent', usage: 'Gradients, chart series and the highlighted step.' },
  moss: { label: 'Success', usage: 'Confirmed, paid, earning — and success buttons.' },
  sage: { label: 'Success tint', usage: 'Background behind success labels.' },
  rust: { label: 'Danger', usage: 'Errors, rejections and destructive buttons.' },
  blush: { label: 'Danger tint', usage: 'Background behind error labels.' },
  amber: { label: 'Warning tint', usage: 'Background behind pending and notice labels.' },
  'amber-ink': { label: 'Warning', usage: 'Text of pending and notice labels.' },
  sky: { label: 'Info tint', usage: 'Background behind information labels.' },
  'sky-ink': { label: 'Info', usage: 'Text of information labels.' },
  glow: { label: 'Live', usage: 'The “live” pulse, people online, and the earnings ticker.' },
};

export const TOKEN_GROUPS: { title: string; hint: string; tokens: ThemeToken[] }[] = [
  { title: 'Surfaces', hint: 'What everything sits on.', tokens: ['cream', 'paper', 'sand', 'dune'] },
  { title: 'Ink', hint: 'Text, and the dark bands of the site.', tokens: ['ink', 'ink-soft', 'umber', 'mute'] },
  { title: 'Accents', hint: 'The colours people remember.', tokens: ['brass', 'brass-deep', 'brass-light', 'terra'] },
  {
    title: 'Signals',
    hint: 'Status labels, alerts and the live pulse.',
    tokens: ['moss', 'sage', 'rust', 'blush', 'amber', 'amber-ink', 'sky', 'sky-ink', 'glow'],
  },
];

export interface Preset {
  id: string;
  name: string;
  mood: string;
  palette: Palette;
}

export const PRESETS: Preset[] = [
  { id: 'mitti', name: 'Mitti', mood: 'Cream paper, deep ink and brass. The original.', palette: DEFAULT_PALETTE },
  {
    id: 'monsoon',
    name: 'Monsoon',
    mood: 'Rain-washed slate with a cool teal accent.',
    palette: {
      cream: '#eef1f2',
      paper: '#f7f9f9',
      sand: '#e2e8ea',
      dune: '#d3dcdf',
      ink: '#0f1a20',
      'ink-soft': '#1d2c35',
      umber: '#34474f',
      mute: '#5f7178',
      brass: '#2f8f8a',
      'brass-deep': '#23706c',
      'brass-light': '#8fd3cd',
      terra: '#d08a4e',
      moss: '#276848',
      sage: '#d7ede0',
      rust: '#a33a30',
      blush: '#f6dedb',
      amber: '#f6e8c8',
      'amber-ink': '#80560f',
      sky: '#dfe8f3',
      'sky-ink': '#2b4a6f',
      glow: '#7fe0c4',
    },
  },
  {
    id: 'saffron',
    name: 'Saffron',
    mood: 'Marigold and maroon — festive, warm, unmistakably Indian.',
    palette: {
      cream: '#fbf3e6',
      paper: '#fff9ef',
      sand: '#f5e6cc',
      dune: '#ecd5ae',
      ink: '#2a0f12',
      'ink-soft': '#43181c',
      umber: '#5e2a2a',
      mute: '#7d5f55',
      brass: '#e0912b',
      'brass-deep': '#9c5e10',
      'brass-light': '#f6c977',
      terra: '#c4452f',
      moss: '#3c6e47',
      sage: '#dcebd9',
      rust: '#a32a2a',
      blush: '#f8dcd6',
      amber: '#fbe7bf',
      'amber-ink': '#8a5a12',
      sky: '#e4e8f2',
      'sky-ink': '#33497a',
      glow: '#9be38f',
    },
  },
  {
    id: 'neem',
    name: 'Neem',
    mood: 'Deep forest green with old gold.',
    palette: {
      cream: '#f1f3ec',
      paper: '#f8faf4',
      sand: '#e5ead9',
      dune: '#d6dec4',
      ink: '#0f1d16',
      'ink-soft': '#1b3326',
      umber: '#2f4a3a',
      mute: '#5d6e62',
      brass: '#b8963e',
      'brass-deep': '#836821',
      'brass-light': '#e0c97f',
      terra: '#c0793f',
      moss: '#256b42',
      sage: '#d5ecdc',
      rust: '#a8432f',
      blush: '#f6dfd6',
      amber: '#f3e7c2',
      'amber-ink': '#7a5810',
      sky: '#e0eaee',
      'sky-ink': '#2d5262',
      glow: '#8ff0b4',
    },
  },
  {
    id: 'rosewood',
    name: 'Rosewood',
    mood: 'Dusty rose and plum, soft and couture.',
    palette: {
      cream: '#f6efee',
      paper: '#fcf8f7',
      sand: '#efe2df',
      dune: '#e4d0cb',
      ink: '#1c1016',
      'ink-soft': '#331c26',
      umber: '#553540',
      mute: '#7a6168',
      brass: '#b5677a',
      'brass-deep': '#94505f',
      'brass-light': '#e3b2bd',
      terra: '#c98b5a',
      moss: '#3b6e58',
      sage: '#dcece3',
      rust: '#a83a3a',
      blush: '#f6dbdb',
      amber: '#f6e6c9',
      'amber-ink': '#85571a',
      sky: '#e5e6f3',
      'sky-ink': '#3b3f73',
      glow: '#8fe3b8',
    },
  },
];

const HEX = /^#[0-9a-f]{6}$/;

/** The built-in palette with a stored theme's colours laid over it (anything malformed is ignored). */
export function resolvePalette(theme?: Record<string, string> | null): Palette {
  const out = { ...DEFAULT_PALETTE };
  for (const token of THEME_TOKENS) {
    const value = theme?.[token]?.toLowerCase();
    if (value && HEX.test(value)) out[token] = value;
  }
  return out;
}

/** Only the colours that differ from the built-in palette — what gets stored. */
export function toStored(palette: Palette): Record<string, string> {
  return Object.fromEntries(THEME_TOKENS.filter((t) => palette[t] !== DEFAULT_PALETTE[t]).map((t) => [t, palette[t]]));
}

export function samePalette(a: Palette, b: Palette) {
  return THEME_TOKENS.every((t) => a[t] === b[t]);
}

export function presetOf(palette: Palette): Preset | undefined {
  return PRESETS.find((p) => samePalette(p.palette, palette));
}

/** The CSS variables for a palette, to put on `<html>` or on a preview's wrapper. */
export function cssVars(palette: Palette): Record<string, string> {
  return Object.fromEntries(THEME_TOKENS.map((t) => [`--color-${t}`, palette[t]]));
}

const CACHE_KEY = 'mm.theme';

/**
 * Paints the page with a palette. Built-in colours are left to the stylesheet; the rest go on `<html>`. The last
 * published theme is remembered so `/theme-boot.js` can paint it before the app loads (no flash of the old colours).
 */
export function applyPalette(palette: Palette, { remember = false, morph = false } = {}) {
  const root = document.documentElement;
  if (morph) {
    root.classList.add('theme-morph');
    window.setTimeout(() => root.classList.remove('theme-morph'), 700);
  }
  for (const token of THEME_TOKENS) {
    if (palette[token] === DEFAULT_PALETTE[token]) root.style.removeProperty(`--color-${token}`);
    else root.style.setProperty(`--color-${token}`, palette[token]);
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.ink);
  if (remember) {
    try {
      const stored = toStored(palette);
      if (Object.keys(stored).length) localStorage.setItem(CACHE_KEY, JSON.stringify(stored));
      else localStorage.removeItem(CACHE_KEY);
    } catch {
      // Storage can be blocked; the theme still applies once the site content loads.
    }
  }
}

/** A colour the stylesheet currently resolves to, for places that need a literal (the payment window). */
export function liveColor(token: ThemeToken): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`).trim() || DEFAULT_PALETTE[token];
}

// ------------------------------------------------------------------ colour maths

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: number[]) {
  return `#${[r, g, b]
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** `amount` of `b` mixed into `a`. */
export function mix(a: string, b: string, amount: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return toHex(x.map((v, i) => v + (y[i] - v) * amount));
}

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1–21. */
export function contrast(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * The shades that follow a colour when "keep shades in step" is on: the accent's deep and light versions, and the
 * pale tints behind status labels.
 */
export function linkedShades(token: ThemeToken, value: string, palette: Palette): Partial<Palette> {
  switch (token) {
    case 'brass':
      return { 'brass-deep': mix(value, '#000000', 0.13), 'brass-light': mix(value, '#ffffff', 0.42) };
    case 'moss':
      return { sage: mix(value, palette.paper, 0.84) };
    case 'rust':
      return { blush: mix(value, palette.paper, 0.84) };
    case 'amber-ink':
      return { amber: mix(value, palette.paper, 0.78) };
    case 'sky-ink':
      return { sky: mix(value, palette.paper, 0.86) };
    default:
      return {};
  }
}

/** Pairs that must stay readable, checked live in the theme editor. */
export const READABILITY: { label: string; fg: ThemeToken; bg: ThemeToken; large?: boolean }[] = [
  { label: 'Text on the page', fg: 'ink', bg: 'cream' },
  { label: 'Secondary text on cards', fg: 'umber', bg: 'paper' },
  { label: 'Muted text on cards', fg: 'mute', bg: 'paper' },
  { label: 'Light text on dark bands', fg: 'paper', bg: 'ink' },
  { label: 'Gold button label', fg: 'ink', bg: 'brass' },
  { label: 'Accent on dark', fg: 'brass-light', bg: 'ink', large: true },
  { label: 'Small gold labels on the page', fg: 'brass-deep', bg: 'cream' },
  { label: 'Success label', fg: 'moss', bg: 'sage' },
  { label: 'Danger label', fg: 'rust', bg: 'blush' },
  { label: 'Warning label', fg: 'amber-ink', bg: 'amber' },
  { label: 'Info label', fg: 'sky-ink', bg: 'sky' },
];

function hsl(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

function hueSat(hex: string): [number, number] {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (!d) return [0, 0];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s];
}

/**
 * A whole palette grown from one brand colour: surfaces and ink carry a whisper of its hue, the accent's shades
 * and a neighbouring second accent follow it, and the status tints are re-mixed for the new paper.
 */
export function fromAccent(accent: string): Palette {
  const [h, s] = hueSat(accent);
  const tint = Math.min(s, 0.35);
  const paper = hsl(h, tint * 0.8, 0.97);
  const base = DEFAULT_PALETTE;
  const sage = mix(base.moss, paper, 0.86);
  const blush = mix(base.rust, paper, 0.86);
  const amber = mix(base['amber-ink'], paper, 0.8);
  const sky = mix(base['sky-ink'], paper, 0.88);
  return {
    cream: hsl(h, tint * 0.7, 0.94),
    paper,
    sand: hsl(h, tint * 0.75, 0.9),
    dune: hsl(h, tint * 0.7, 0.84),
    ink: hsl(h, tint, 0.07),
    'ink-soft': hsl(h, tint, 0.13),
    umber: hsl(h, tint * 0.7, 0.24),
    mute: hsl(h, tint * 0.35, 0.4),
    brass: accent,
    'brass-deep': readable(mix(accent, '#000000', 0.13), hsl(h, tint * 0.7, 0.94)),
    'brass-light': mix(accent, '#ffffff', 0.42),
    terra: hsl((h + 28) % 360, Math.max(0.45, Math.min(s, 0.6)), 0.52),
    moss: readable(base.moss, sage),
    sage,
    rust: readable(base.rust, blush),
    blush,
    amber,
    'amber-ink': readable(base['amber-ink'], amber),
    sky,
    'sky-ink': readable(base['sky-ink'], sky),
    glow: base.glow,
  };
}

/** `color`, darkened just enough to read on `background`. */
function readable(color: string, background: string, min = 4.5) {
  let out = color;
  for (let i = 0; i < 12 && contrast(out, background) < min; i++) out = mix(out, '#000000', 0.08);
  return out;
}

/** A pleasing random brand colour for "Surprise me", light enough for dark text on gold buttons. */
export function randomAccent() {
  let accent = '';
  for (let i = 0; i < 20; i++) {
    accent = hsl(Math.floor(Math.random() * 360), 0.45 + Math.random() * 0.25, 0.55 + Math.random() * 0.08);
    if (contrast(fromAccent(accent).ink, accent) >= 4.5) break;
  }
  return accent;
}
