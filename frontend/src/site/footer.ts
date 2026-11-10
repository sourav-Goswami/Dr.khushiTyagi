import { useMemo } from 'react';
import { useSiteContent } from '@/api/public';
import { dictionaries } from '@/i18n/locales';
import type { FooterLink, LocalizedText, SiteContent, SiteFooter } from '@/types/api';
import { isLocalized, type LayoutSectionId } from './useSite';

type FooterKey = keyof (typeof dictionaries)['en']['footer'];

/** A footer phrase in both languages: an admin's edit from the old "Columns & links" copy, else the built-in text. */
function phrase(site: SiteContent | undefined, key: FooterKey): LocalizedText {
  const stored = (site?.copy?.footer as Record<string, unknown> | undefined)?.[key];
  if (isLocalized(stored) && stored.en?.trim()) return { en: stored.en, hi: stored.hi ?? '' };
  return { en: dictionaries.en.footer[key], hi: dictionaries.hi.footer[key] };
}

const page = (id: string, label: LocalizedText, href: string): FooterLink => ({ id, label, kind: 'PAGE', href, hidden: false });
const label = (id: string, text: LocalizedText): FooterLink => ({ id, label: text, kind: 'NONE', hidden: false });

/** The footer as it was before it became configurable — what Site content starts from. */
export function builtInFooter(site?: SiteContent): SiteFooter {
  const p = (key: FooterKey) => phrase(site, key);
  const risk = p('riskNote');
  return {
    smallPrint: { en: `© {year} {company} · ${risk.en}`, hi: risk.hi ? `© {year} {company} · ${risk.hi}` : '' },
    contactTitle: p('contact'),
    showContact: true,
    columns: [
      {
        id: 'invest',
        title: p('invest'),
        links: [
          page('offerings', p('offerings'), '/properties'),
          page('how', p('howFractions'), '/#how-it-works'),
          page('calculator', p('calculator'), '/#returns'),
        ],
      },
      {
        id: 'company',
        title: p('company'),
        links: [
          page('about', p('about'), '/#story'),
          page('faq', p('faq'), '/#faq'),
          page('desk', p('talkToDesk'), '/#contact'),
          page('signin', p('signIn'), '/login'),
        ],
      },
    ],
    legal: [label('privacy', p('privacy')), label('risk', p('riskDisclosure')), label('terms', p('terms'))],
  };
}

/** The footer to show: the configured one, or the built-in. */
export function useFooter(): SiteFooter {
  const { data: site } = useSiteContent();
  return useMemo(() => site?.footer ?? builtInFooter(site), [site]);
}

/** Home-page anchors and the section that owns them: a link to a hidden section is left out. */
export const ANCHOR_SECTIONS: Record<string, LayoutSectionId> = {
  '/#how-it-works': 'how',
  '/#returns': 'calculator',
  '/#story': 'story',
  '/#faq': 'faq',
  '/#contact': 'contact',
  '/#why': 'why',
  '/#manifesto': 'manifesto',
};

/** The bottom-left line with its placeholders filled in. */
export const fillSmallPrint = (text: string, company: string) => text.split('{year}').join(String(new Date().getFullYear())).split('{company}').join(company);
