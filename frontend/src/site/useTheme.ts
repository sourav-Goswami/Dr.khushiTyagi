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

/** The palette on screen right now: the one being previewed, else the published theme. */
export function usePalette(): Palette {
  const { data: site } = useSiteContent();
  const preview = useThemePreview((s) => s.preview);
  const published = useMemo(() => resolvePalette(site?.theme), [site?.theme]);
  return preview ?? published;
}

/** Keeps `<html>` painted with the current palette; mounted once at the app root. */
export function ThemeSync() {
  const { data: site } = useSiteContent();
  const palette = usePalette();
  const previewing = useThemePreview((s) => s.preview !== null);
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
