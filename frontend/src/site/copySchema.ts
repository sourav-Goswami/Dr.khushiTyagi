import type { Messages } from '@/i18n';

/**
 * Every editable piece of landing-page copy. The built-in English / Hindi dictionaries supply the defaults; admins
 * override any field from Admin → Site content, and overrides are stored in `site.copy[section][field]`.
 *
 *  - `text` / `long`: a short line or a paragraph, in English and Hindi.
 *  - `template`: like `text` but with placeholders such as `{pct}` that the page fills in.
 *  - `plain`: one value for both languages (figures, names).
 */
export type FieldKind = 'text' | 'long' | 'template' | 'plain';

export interface FieldDef {
  key: string;
  label: string;
  kind?: FieldKind;
  /** Placeholder names for `template` fields, in the order the built-in function takes them. */
  params?: string[];
  hint?: string;
}

export interface ListDef {
  key: string;
  label: string;
  itemLabel: string;
  /** A list of bilingual lines (`'text'`) or of records with these fields. */
  item: 'text' | FieldDef[];
  max: number;
  /** Shown under the list's title in the editor. */
  hint?: string;
}

export type CopySectionId = 'nav' | 'hero' | 'manifesto' | 'showcase' | 'how' | 'calculator' | 'why' | 'story' | 'faq' | 'contact' | 'footer';

export interface CopySectionDef {
  id: CopySectionId;
  fields: FieldDef[];
  lists?: ListDef[];
}

const t = (key: string, label: string, hint?: string): FieldDef => ({ key, label, hint });
const long = (key: string, label: string, hint?: string): FieldDef => ({ key, label, kind: 'long', hint });
const tpl = (key: string, label: string, params: string[]): FieldDef => ({
  key,
  label,
  kind: 'template',
  params,
  hint: `Keep ${params.map((p) => `{${p}}`).join(', ')} — the page fills it in.`,
});
const titleBody: FieldDef[] = [t('title', 'Title'), long('body', 'Text')];

export const COPY_SECTIONS: Record<CopySectionId, CopySectionDef> = {
  nav: {
    id: 'nav',
    fields: [
      t('properties', 'Properties link'),
      t('howItWorks', 'How it works link'),
      t('returns', 'Returns link'),
      t('faq', 'FAQ link'),
      t('signIn', 'Sign in'),
      t('startInvesting', 'Start investing button'),
      t('openDashboard', 'Open dashboard button (signed in)'),
    ],
  },
  hero: {
    id: 'hero',
    fields: [
      t('explore', 'Main button'),
      t('howItWorks', 'Second button'),
      t('subscribingNow', 'Carousel badge'),
      t('promisedReturn', 'Return caption on the carousel'),
      tpl('subscribed', 'Subscribed caption', ['pct']),
      tpl('from', 'Minimum ticket caption', ['amount']),
      t('statAum', 'Stat 1 label — assets'),
      t('statOwners', 'Stat 2 label — co-owners'),
      t('statReturns', 'Stat 3 label — returns credited'),
      t('statReturn', 'Stat 4 label — return rate'),
      t('scroll', 'Scroll hint'),
    ],
  },
  manifesto: {
    id: 'manifesto',
    fields: [t('eyebrow', 'Eyebrow'), long('text', 'Statement', 'Words light up one by one as visitors scroll.')],
  },
  showcase: {
    id: 'showcase',
    fields: [
      tpl('eyebrow', 'Eyebrow', ['count']),
      t('titleBefore', 'Title — start'),
      t('titleEm', 'Title — highlighted word'),
      t('titleAfter', 'Title — end'),
      t('viewAll', 'View all button'),
    ],
  },
  how: {
    id: 'how',
    fields: [
      t('eyebrow', 'Eyebrow'),
      t('titleStrong', 'Title — first part'),
      t('titleMuted', 'Title — muted part'),
      t('titleEnd', 'Title — end'),
      t('spvUnits', 'Illustration — SPV label'),
      tpl('allotted', 'Illustration — allotted', ['pct']),
      t('yourUnits', 'Illustration — your units'),
      t('coOwners', 'Illustration — co-owners'),
      t('exampleInvested', 'Illustration — example investment'),
      t('exampleCredit', 'Illustration — credit caption'),
    ],
    lists: [{ key: 'steps', label: 'Steps', itemLabel: 'Step', item: titleBody, max: 4 }],
  },
  calculator: {
    id: 'calculator',
    fields: [
      t('eyebrow', 'Eyebrow'),
      t('titleBefore', 'Title — start'),
      t('titleEm', 'Title — highlighted word'),
      t('titleAfter', 'Title — end'),
      t('chooseAsset', 'Choose an asset'),
      t('youInvest', 'You invest'),
      t('holdFor', 'Grow for'),
      t('promisedReturn', 'Return label'),
      t('term', 'Term label'),
      t('projectedValue', 'Projected value'),
      t('returnsEarned', 'Returns earned'),
      t('multiple', 'Money multiple'),
      t('invested', 'Chart — your investment'),
      t('cumulativeReturns', 'Chart — returns'),
      t('today', 'Chart — today'),
      tpl('yearTick', 'Chart — year tick', ['year']),
      tpl('see', 'Link to the asset', ['name']),
      long('disclaimer', 'Disclaimer'),
    ],
  },
  why: {
    id: 'why',
    fields: [t('eyebrow', 'Eyebrow'), t('title', 'Title'), long('intro', 'Intro')],
    lists: [{ key: 'items', label: 'Reasons', itemLabel: 'Reason', item: titleBody, max: 5 }],
  },
  story: {
    id: 'story',
    fields: [
      t('eyebrow', 'Eyebrow'),
      t('titleBefore', 'Title — start'),
      t('titleEm', 'Title — highlighted word'),
      t('titleAfter', 'Title — end'),
      long('body', 'Text'),
    ],
  },
  faq: {
    id: 'faq',
    fields: [t('eyebrow', 'Eyebrow'), t('title', 'Title')],
  },
  contact: {
    id: 'contact',
    fields: [
      t('titleLine1', 'Title — first line'),
      t('titleLine2', 'Title — second line (gold)'),
      long('body', 'Text'),
      t('cta', 'Button'),
      t('visit', 'Address card label'),
      t('write', 'Email card label'),
      t('call', 'Phone card label'),
      t('whatsapp', 'WhatsApp card label'),
      t('whatsappCta', 'WhatsApp card text'),
      t('formTitle', 'Form title'),
      t('formSubtitle', 'Form subtitle'),
      t('name', 'Name placeholder'),
      t('email', 'Email placeholder'),
      t('phone', 'Phone placeholder'),
      t('message', 'Message placeholder'),
      t('submit', 'Submit button'),
      t('success', 'Thank-you message'),
    ],
  },
  footer: {
    id: 'footer',
    fields: [
      t('invest', 'Column 1 title'),
      t('offerings', 'Column 1 — offerings'),
      t('howFractions', 'Column 1 — how fractions work'),
      t('calculator', 'Column 1 — calculator'),
      t('company', 'Column 2 title'),
      t('about', 'Column 2 — about'),
      t('faq', 'Column 2 — FAQ'),
      t('talkToDesk', 'Column 2 — talk to the desk'),
      t('signIn', 'Column 2 — sign in'),
      t('contact', 'Column 3 title'),
      t('whatsapp', 'WhatsApp link'),
      long('riskNote', 'Risk note'),
      t('privacy', 'Privacy'),
      t('riskDisclosure', 'Risk disclosure'),
      t('terms', 'Terms'),
    ],
  },
};

/** The built-in text of one field, as a string (templates rendered with their `{placeholders}`). */
export function builtIn(messages: Messages, section: CopySectionId, field: FieldDef): string {
  const value = (messages[section] as Record<string, unknown>)[field.key];
  if (typeof value === 'function') return (value as (...args: string[]) => string)(...(field.params ?? []).map((p) => `{${p}}`));
  return typeof value === 'string' ? value : '';
}

/** The built-in items of a list, in the stored shape (bilingual items are filled in by the caller). */
export function builtInList(messages: Messages, section: CopySectionId, list: ListDef): unknown[] {
  const value = (messages[section] as Record<string, unknown>)[list.key];
  return Array.isArray(value) ? value : [];
}
