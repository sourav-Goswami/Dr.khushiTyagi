import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[28px] border border-ink/[0.07] bg-paper/80 shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_20px_50px_-30px_color-mix(in_srgb,var(--color-ink-soft)_35%,transparent)] backdrop-blur',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ title, subtitle, action, className }: { title: string; subtitle?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-6 pt-6 md:px-7 md:pt-7', className)}>
      <div>
        <h3 className="font-display text-xl text-ink">{title}</h3>
        {subtitle && <p className="mt-1 text-sm text-mute">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
