import {
  BadgeCheck,
  CalendarClock,
  Handshake,
  Mail,
  MessageCircle,
  MessageCircleMore,
  Phone,
  PhoneMissed,
  ThumbsDown,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import type { LeadChannel, LeadOutcome } from '@/types/api';

export interface OutcomeMeta {
  label: string;
  stamp: string;
  icon: LucideIcon;
  /** The outcome's ink, for the glow and the stamp. */
  color: string;
  /** Classes for a selected tile. Spelled out so Tailwind sees them. */
  tile: string;
  ink: string;
  prompt: string;
}

export const OUTCOMES: Record<LeadOutcome, OutcomeMeta> = {
  INVESTED: {
    label: 'Became an investor',
    stamp: 'Investor',
    icon: BadgeCheck,
    color: 'var(--color-moss)',
    tile: 'bg-sage text-moss ring-moss/50',
    ink: 'text-moss',
    prompt: 'Which property did they pick, and how much did they invest?',
  },
  INTERESTED_LATER: {
    label: 'Interested, but later',
    stamp: 'Later',
    icon: CalendarClock,
    color: 'var(--color-amber-ink)',
    tile: 'bg-amber text-amber-ink ring-amber-ink/50',
    ink: 'text-amber-ink',
    prompt: 'What are they waiting for? What should we say when we call back?',
  },
  NOT_INTERESTED: {
    label: 'Not interested',
    stamp: 'Not interested',
    icon: ThumbsDown,
    color: 'var(--color-sky-ink)',
    tile: 'bg-sky text-sky-ink ring-sky-ink/50',
    ink: 'text-sky-ink',
    prompt: 'What put them off: the amount, the term, the location?',
  },
  NOT_REACHABLE: {
    label: "Couldn't reach them",
    stamp: 'No answer',
    icon: PhoneMissed,
    color: 'var(--color-rust)',
    tile: 'bg-blush text-rust ring-rust/50',
    ink: 'text-rust',
    prompt: 'How many times did you try, and when?',
  },
  WRONG_DETAILS: {
    label: 'Spam or wrong details',
    stamp: 'Invalid',
    icon: UserX,
    color: 'var(--color-umber)',
    tile: 'bg-dune text-umber ring-umber/50',
    ink: 'text-umber',
    prompt: 'What was wrong: the number, the email, or was it spam?',
  },
  OTHER: {
    label: 'Something else',
    stamp: 'Closed',
    icon: MessageCircleMore,
    color: 'var(--color-brass-deep)',
    tile: 'bg-sand text-brass-deep ring-brass-deep/50',
    ink: 'text-brass-deep',
    prompt: 'What happened when you spoke to them?',
  },
};

export const OUTCOME_ORDER = Object.keys(OUTCOMES) as LeadOutcome[];

export const CHANNELS: Record<LeadChannel, { label: string; icon: LucideIcon }> = {
  PHONE: { label: 'Phone', icon: Phone },
  WHATSAPP: { label: 'WhatsApp', icon: MessageCircle },
  EMAIL: { label: 'Email', icon: Mail },
  IN_PERSON: { label: 'In person', icon: Handshake },
};

export const CHANNEL_ORDER = Object.keys(CHANNELS) as LeadChannel[];

function isoDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): string {
  return isoDay(new Date());
}

export function monthsFromNow(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return isoDay(d);
}

/** "Call back in 12 days", plus whether the date has already passed. */
export function followUpLabel(on: string): { text: string; overdue: boolean } {
  const days = Math.round((new Date(`${on}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86_400_000);
  if (days === 0) return { text: 'Call back today', overdue: false };
  if (days === 1) return { text: 'Call back tomorrow', overdue: false };
  if (days > 1) return { text: `Call back in ${days} days`, overdue: false };
  return { text: `Call-back overdue by ${-days} day${days === -1 ? '' : 's'}`, overdue: true };
}
