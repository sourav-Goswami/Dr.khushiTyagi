import {
  BookOpen,
  Calculator,
  HelpCircle,
  LayoutGrid,
  Megaphone,
  MessageSquare,
  Milestone,
  Navigation,
  PanelBottom,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
  Workflow,
} from 'lucide-react';
import type { CopySectionId } from '@/site/copySchema';
import type { LayoutSectionId } from '@/site/useSite';
import type { SiteContent } from '@/types/api';

export interface LandingSectionMeta {
  label: string;
  description: string;
  icon: LucideIcon;
  copy: CopySectionId;
  /** Where the section starts on the page, to open it from the editor. */
  anchor?: string;
}

/** Landing sections an admin can reorder, with how they're described in the editor. */
export const LANDING: Record<LayoutSectionId, LandingSectionMeta> = {
  manifesto: { label: 'Manifesto', description: 'The statement that lights up word by word.', icon: Megaphone, copy: 'manifesto', anchor: 'manifesto' },
  showcase: { label: 'The book', description: 'Live offerings in a sliding gallery.', icon: LayoutGrid, copy: 'showcase', anchor: 'book' },
  how: { label: 'How it works', description: 'Four steps, with the animated SPV illustration.', icon: Workflow, copy: 'how', anchor: 'how-it-works' },
  calculator: { label: 'Returns calculator', description: 'Pick an asset and amount, watch it grow.', icon: Calculator, copy: 'calculator', anchor: 'returns' },
  why: { label: 'Why MittiMoney', description: 'Five reasons, in the bento grid.', icon: ShieldCheck, copy: 'why', anchor: 'why' },
  story: { label: 'Our story', description: 'The company timeline.', icon: Milestone, copy: 'story', anchor: 'story' },
  faq: { label: 'FAQ', description: 'Questions and answers.', icon: HelpCircle, copy: 'faq', anchor: 'faq' },
  contact: { label: 'Talk to the desk', description: 'Contact cards and the callback form.', icon: MessageSquare, copy: 'contact', anchor: 'contact' },
};

/** Fixed parts of the page that aren't reorderable. */
export const FIXED = {
  nav: { label: 'Navigation', description: 'Header links and buttons.', icon: Navigation },
  hero: { label: 'Hero', description: 'The first screen.', icon: Sparkles },
  footer: { label: 'Footer & social', description: 'Columns, legal links with text or PDFs, small print and social icons.', icon: PanelBottom },
  book: { label: 'Book', description: '', icon: BookOpen },
};

/** How many lines of a section an admin has changed from the built-in copy. */
export function editedCount(draft: SiteContent, section: CopySectionId): number {
  return Object.keys((draft.copy?.[section] ?? {}) as Record<string, unknown>).length;
}
