import type { LucideIcon } from 'lucide-react';
import { AlignLeft, AtSign, CalendarDays, CircleDot, Hash, Heading, ListChecks, ListCollapse, Phone, ShieldCheck, Star, ThumbsUp, Type } from 'lucide-react';
import type { FieldType, FormField } from '@/types/api';
import { newId, text } from '@/forms/logic';

export interface FieldKind {
  type: FieldType;
  name: string;
  hint: string;
  icon: LucideIcon;
  /** Tile colour in the palette: background and ink. */
  tint: string;
  group: 'Text' | 'Choice' | 'Feedback' | 'Layout';
}

export const FIELD_KINDS: FieldKind[] = [
  { type: 'SHORT_TEXT', name: 'Short answer', hint: 'A name, a city — one line', icon: Type, tint: 'bg-sand text-umber', group: 'Text' },
  { type: 'LONG_TEXT', name: 'Long answer', hint: 'Room for a paragraph', icon: AlignLeft, tint: 'bg-sand text-umber', group: 'Text' },
  { type: 'EMAIL', name: 'Email', hint: 'Checked for a valid address', icon: AtSign, tint: 'bg-sky text-sky-ink', group: 'Text' },
  { type: 'PHONE', name: 'Phone', hint: 'Indian or international', icon: Phone, tint: 'bg-sky text-sky-ink', group: 'Text' },
  { type: 'NUMBER', name: 'Number', hint: 'With an optional range', icon: Hash, tint: 'bg-sky text-sky-ink', group: 'Text' },
  { type: 'DATE', name: 'Date', hint: 'A calendar picker', icon: CalendarDays, tint: 'bg-sky text-sky-ink', group: 'Text' },
  { type: 'SINGLE_CHOICE', name: 'One choice', hint: 'Radio buttons', icon: CircleDot, tint: 'bg-sage text-moss', group: 'Choice' },
  { type: 'MULTI_CHOICE', name: 'Many choices', hint: 'Tick boxes', icon: ListChecks, tint: 'bg-sage text-moss', group: 'Choice' },
  { type: 'DROPDOWN', name: 'Dropdown', hint: 'Long lists, tidy', icon: ListCollapse, tint: 'bg-sage text-moss', group: 'Choice' },
  { type: 'YES_NO', name: 'Yes / No', hint: 'Two big buttons', icon: ThumbsUp, tint: 'bg-sage text-moss', group: 'Choice' },
  { type: 'RATING', name: 'Rating', hint: 'Stars, or 1 to 10', icon: Star, tint: 'bg-amber text-amber-ink', group: 'Feedback' },
  { type: 'CONSENT', name: 'Agreement', hint: 'A box to tick', icon: ShieldCheck, tint: 'bg-amber text-amber-ink', group: 'Feedback' },
  { type: 'STATEMENT', name: 'Heading or note', hint: 'Break the form into parts', icon: Heading, tint: 'bg-blush text-rust', group: 'Layout' },
];

export const kindOf = (type: FieldType) => FIELD_KINDS.find((k) => k.type === type) ?? FIELD_KINDS[0];

/** A fresh question of a kind, with sensible starting wording. */
export function makeField(type: FieldType): FormField {
  const id = newId();
  switch (type) {
    case 'SINGLE_CHOICE':
    case 'MULTI_CHOICE':
    case 'DROPDOWN':
      return {
        id,
        type,
        label: text('Which one is it?'),
        options: [
          { id: newId('o'), label: text('First choice') },
          { id: newId('o'), label: text('Second choice') },
        ],
      };
    case 'RATING':
      return { id, type, label: text('How would you rate it?'), max: 5 };
    case 'YES_NO':
      return { id, type, label: text('Is that right?') };
    case 'CONSENT':
      return { id, type, label: text('I agree to be contacted about this.'), required: true };
    case 'STATEMENT':
      return { id, type, label: text('A few more details') };
    case 'EMAIL':
      return { id, type, label: text('Your email') };
    case 'PHONE':
      return { id, type, label: text('Your phone number') };
    case 'NUMBER':
      return { id, type, label: text('How many?') };
    case 'DATE':
      return { id, type, label: text('Which date?') };
    case 'LONG_TEXT':
      return { id, type, label: text('Tell us more') };
    default:
      return { id, type, label: text('Your question') };
  }
}

/** Names of a placed form's built-in fields, as the builder shows them. */
export const SYSTEM_NAMES: Record<string, string> = {
  name: 'Name',
  fullName: 'Full name',
  email: 'Email',
  phone: 'Phone',
  message: 'Message',
  password: 'Password',
};

/** Built-in fields that are always shown and required. */
export const LOCKED = new Set(['name', 'fullName', 'email', 'password']);

export const PLACEMENTS = {
  CALLBACK: { name: 'Request a call', where: 'Home page · contact section', path: '/#contact' },
  SIGNUP: { name: 'Sign up', where: 'Create-account page', path: '/signup' },
} as const;
