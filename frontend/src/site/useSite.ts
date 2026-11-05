import { useMemo } from 'react';
import { useSiteContent } from '@/api/public';
import { useI18n, type Messages } from '@/i18n';
import type { LocalizedText, SiteContent } from '@/types/api';
import { COPY_SECTIONS, type CopySectionId, type FieldDef } from './copySchema';

type Override = Record<string, unknown>;

export function isLocalized(value: unknown): value is LocalizedText {
  return !!value && typeof value === 'object' && 'en' in value;
}

/** English, or Hindi when the visitor reads Hindi and a Hindi version exists. */
export function pick(value: unknown, locale: string): string {
  if (typeof value === 'string') return value;
  if (!isLocalized(value)) return '';
  return locale === 'hi' && value.hi?.trim() ? value.hi : value.en;
}

/** Turns stored `"{pct}% subscribed"` back into the `(pct) => …` the page calls. */
function template(text: string, params: string[]) {
  return (...args: unknown[]) => params.reduce((out, p, i) => out.split(`{${p}}`).join(String(args[i] ?? '')), text);
}

function resolveField(field: FieldDef, stored: unknown, locale: string): unknown {
  const text = field.kind === 'plain' ? (typeof stored === 'string' ? stored : pick(stored, locale)) : pick(stored, locale);
  return field.kind === 'template' ? template(text, field.params ?? []) : text;
}

/**
 * One landing section's wording: the built-in dictionary for the visitor's language, with anything an admin
 * edited in Site content laid over it. Same shape as `useMessages()[section]`, so sections read it unchanged.
 */
export function useSection<K extends CopySectionId>(id: K): Messages[K] {
  const { m, locale } = useI18n();
  const { data: site } = useSiteContent();
  const override = site?.copy?.[id] as Override | undefined;

  return useMemo(() => {
    const base = m[id];
    if (!override) return base;
    const def = COPY_SECTIONS[id];
    const merged: Record<string, unknown> = { ...base };
    for (const field of def.fields) {
      const stored = override[field.key];
      if (stored == null || (isLocalized(stored) && !stored.en?.trim()) || stored === '') continue;
      merged[field.key] = resolveField(field, stored, locale);
    }
    for (const list of def.lists ?? []) {
      const stored = override[list.key];
      if (!Array.isArray(stored)) continue;
      merged[list.key] =
        list.item === 'text'
          ? stored.map((item) => pick(item, locale)).filter(Boolean)
          : stored.map((item) => {
              const record = (item ?? {}) as Override;
              return Object.fromEntries((list.item as FieldDef[]).map((f) => [f.key, resolveField(f, record[f.key], locale)]));
            });
    }
    return merged as Messages[K];
  }, [m, id, override, locale]);
}

/** Landing sections an admin can show, hide and reorder (the hero is always first, the footer last). */
export type LayoutSectionId = 'manifesto' | 'showcase' | 'how' | 'calculator' | 'why' | 'story' | 'faq' | 'contact';

export const DEFAULT_LAYOUT: SiteContent['layout'] = (
  ['manifesto', 'showcase', 'how', 'calculator', 'why', 'story', 'faq', 'contact'] as LayoutSectionId[]
).map((id) => ({ id, visible: true }));

/** The stored order, plus any section added in a later release (shown, at the end) so nothing silently vanishes. */
export function completeLayout(layout?: SiteContent['layout']): SiteContent['layout'] {
  const known = (layout ?? []).filter((s) => DEFAULT_LAYOUT.some((d) => d.id === s.id));
  const missing = DEFAULT_LAYOUT.filter((d) => !known.some((s) => s.id === d.id));
  return [...known, ...missing];
}

/** Built-in brand artwork, used wherever an admin hasn't uploaded their own. */
export const DEFAULT_BRAND = {
  logoUrl: '/brand/logo.png',
  logoLightUrl: '/brand/logo-light.png',
  stackedUrl: '/brand/logo-stacked.png',
  stackedLightUrl: '/brand/logo-stacked-light.png',
  markUrl: '/brand/logo-mark.png',
  faviconUrl: '/favicon-32.png',
  wordmark: 'mittimoney',
};

export type BrandAssets = typeof DEFAULT_BRAND;

export function resolveBrand(brand?: Partial<SiteContent['brand']>): BrandAssets {
  const out = { ...DEFAULT_BRAND };
  for (const key of Object.keys(DEFAULT_BRAND) as (keyof BrandAssets)[]) {
    const value = brand?.[key];
    if (typeof value === 'string' && value.trim()) out[key] = value.trim();
  }
  return out;
}

export function useBrand(): BrandAssets {
  const { data: site } = useSiteContent();
  return useMemo(() => resolveBrand(site?.brand), [site?.brand]);
}

/** Whether a landing section is shown — so links to a hidden section (nav, footer) can hide with it. */
export function useSectionVisible() {
  const { data: site } = useSiteContent();
  return useMemo(() => {
    const visible = new Set(
      completeLayout(site?.layout)
        .filter((s) => s.visible)
        .map((s) => s.id),
    );
    return (id: LayoutSectionId) => !site || visible.has(id);
  }, [site]);
}
