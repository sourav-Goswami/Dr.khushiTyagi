import { useEffect, useMemo, useRef } from 'react';
import { create } from 'zustand';
import { useSiteContent } from '@/api/public';
import { applyPalette, resolvePalette, samePalette, type Palette } from './theme';

interface ThemePreview {
  /** A palette being tried out in the theme editor; it repaints the whole app until cleared. */
  preview: Palette | null;
  setPreview: (palette: Palette | null) => void;
}

export const useThemePreview = create<ThemePreview>((set) => ({
  preview: null,
  setPreview: (preview) => set({ preview }),
}));

interface FestivalAccent {
  /** Accent colours a festival look lays over the theme while it shows (src/festivals). */
  accent: Partial<Palette> | null;
  setAccent: (accent: Partial<Palette> | null) => void;
}

export const useFestivalAccent = create<FestivalAccent>((set) => ({
  accent: null,
  setAccent: (accent) => set({ accent }),
}));

/** The published theme, before any preview or festival. */
export function usePublishedPalette(): Palette {
  const { data: site } = useSiteContent();
  return useMemo(() => resolvePalette(site?.theme), [site?.theme]);
}

/** The palette on screen right now: the one being previewed, else the published theme with any festival accents. */
export function usePalette(): Palette {
  const preview = useThemePreview((s) => s.preview);
  const accent = useFestivalAccent((s) => s.accent);
  const published = usePublishedPalette();
  const festive = useMemo(() => (accent ? { ...published, ...accent } : published), [published, accent]);
  return preview ?? festive;
}

/** Keeps `<html>` painted with the current palette; mounted once at the app root. */
export function ThemeSync() {
  const { data: site } = useSiteContent();
  const palette = usePalette();
  // Neither a preview nor a festival is remembered for the next page load's first paint.
  const themePreview = useThemePreview((s) => s.preview !== null);
  const festive = useFestivalAccent((s) => s.accent !== null);
  const previewing = themePreview || festive;
  const shown = useRef<Palette | null>(null);

  useEffect(() => {
    if (!site) return;
    const first = shown.current === null;
    if (!first && samePalette(shown.current!, palette)) return;
    applyPalette(palette, { remember: !previewing, morph: !first });
    shown.current = palette;
  }, [site, palette, previewing]);

  return null;
}
