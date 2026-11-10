import type { CSSProperties } from 'react';
import type { FormTheme } from '@/types/api';

/**
 * A shared form's colour. `accent` is used for text and fills on paper, so each one keeps at least 4.5:1 contrast
 * there; `soft` and `glow` paint the backdrop.
 */
export const THEMES: Record<FormTheme, { name: string; accent: string; soft: string; glow: string }> = {
  brass: { name: 'Brass', accent: '#816537', soft: '#efe2c6', glow: '#d9bf8c' },
  moss: { name: 'Moss', accent: '#2d6a4f', soft: '#d6eddc', glow: '#7fc59f' },
  terra: { name: 'Terracotta', accent: '#9c5426', soft: '#f6dfd0', glow: '#e3a378' },
  sky: { name: 'Monsoon', accent: '#2f4a6b', soft: '#dfe7f2', glow: '#9db4d3' },
  rose: { name: 'Gulal', accent: '#a3385a', soft: '#f6dbe3', glow: '#e7a1b4' },
  ink: { name: 'Ink', accent: '#15110d', soft: '#e6dcc8', glow: '#a39784' },
};

export const themeOf = (theme?: FormTheme) => THEMES[theme ?? 'brass'] ?? THEMES.brass;

/** Sets the CSS variables the question controls read (`--fa` is the accent). */
export const themeStyle = (theme?: FormTheme) => {
  const t = themeOf(theme);
  return { '--fa': t.accent, '--fs': t.soft, '--fg': t.glow } as CSSProperties;
};
