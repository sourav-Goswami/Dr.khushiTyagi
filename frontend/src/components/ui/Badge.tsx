import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type Tone = 'neutral' | 'brass' | 'success' | 'warning' | 'danger' | 'ink' | 'info';

const tones: Record<Tone, string> = {
  neutral: 'bg-ink/[0.06] text-umber',
  brass: 'bg-brass/15 text-brass-deep',
  success: 'bg-sage text-moss',
  warning: 'bg-amber text-amber-ink',
  danger: 'bg-blush text-rust',
  ink: 'bg-ink text-paper',
  info: 'bg-sky text-sky-ink',
};

export function Badge({ tone = 'neutral', children, dot, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold tracking-wide', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
