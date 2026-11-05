import { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Flame, Monitor, Smartphone, Sparkles, Tablet, type LucideIcon } from 'lucide-react';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import type { AnalyticsDevice, InterestSignal } from '@/types/api';
import { change, CHART } from './labels';

/** A card with a title row; the dashboard's basic container. */
export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('p-5 md:p-6', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[19px] text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-mute">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

/** Up / down against the previous period of the same length. {@code invert} for metrics where lower is better. */
export function Delta({ current, previous, invert }: { current: number; previous: number; invert?: boolean }) {
  const delta = change(current, previous);
  if (delta === null) return <span className="rounded-full bg-sage px-2 py-0.5 text-[11px] font-semibold text-moss">New</span>;
  if (Math.abs(delta) < 0.005) return <span className="text-[11px] text-mute">no change</span>;
  const good = invert ? delta < 0 : delta > 0;
  const Arrow = delta > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn('inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold', good ? 'bg-sage text-moss' : 'bg-blush text-rust')}
    >
      <Arrow className="size-3" />
      {Math.abs(delta * 100).toFixed(Math.abs(delta) < 0.1 ? 1 : 0)}%
    </span>
  );
}

/** One headline number that counts up, with its change against the previous period. */
export function Kpi({
  label,
  value,
  previous,
  format = (n) => Math.round(n).toLocaleString('en-IN'),
  icon: Icon,
  invert,
  index = 0,
  dark,
}: {
  label: string;
  value: number;
  previous?: number;
  format?: (n: number) => string;
  icon: LucideIcon;
  invert?: boolean;
  index?: number;
  dark?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'group relative overflow-hidden rounded-[24px] p-5 ring-1 transition-transform duration-500 hover:-translate-y-0.5',
        dark ? 'grain bg-ink text-paper ring-brass-light/10' : 'bg-paper/80 ring-ink/[0.07]',
      )}
    >
      <div
        className={cn(
          'absolute -top-10 -right-10 size-28 rounded-full blur-2xl transition-opacity duration-500 group-hover:opacity-100',
          dark ? 'bg-brass/25 opacity-70' : 'bg-brass/15 opacity-0',
        )}
      />
      <div className="relative flex items-center justify-between">
        <span className={cn('text-[12px] font-medium', dark ? 'text-paper/60' : 'text-mute')}>{label}</span>
        <span className={cn('grid size-8 place-items-center rounded-xl', dark ? 'bg-paper/10 text-brass-light' : 'bg-sand text-brass-deep')}>
          <Icon className="size-4" />
        </span>
      </div>
      <div className={cn('relative mt-3 font-display text-[30px] leading-none', dark && 'text-paper')}>
        <AnimatedNumber value={value} format={format} />
      </div>
      {previous !== undefined && (
        <div className="relative mt-2.5 flex items-center gap-1.5 text-[11px] text-mute">
          <Delta current={value} previous={previous} invert={invert} />
          <span className={dark ? 'text-paper/40' : undefined}>vs previous</span>
        </div>
      )}
    </motion.div>
  );
}

/** A tiny area chart that draws itself in. */
export function Sparkline({ values, className, color = CHART.brass }: { values: number[]; className?: string; color?: string }) {
  const id = useId();
  const width = 120;
  const height = 36;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values.map((v, i) => [i * step, height - 3 - (v / max) * (height - 6)] as const);
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={cn('h-9 w-28', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.35 }} />
          <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <motion.path d={area} fill={`url(#${id})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 0.6 }} />
      <motion.path
        d={line}
        fill="none"
        style={{ stroke: color }}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

/** Ranked horizontal bars that grow in, largest first. */
export function BarList({
  items,
  format = (n) => n.toLocaleString('en-IN'),
  empty = 'Nothing recorded yet',
  limit = 8,
}: {
  items: { label: ReactNode; value: number; hint?: ReactNode; key?: string }[];
  format?: (n: number) => string;
  empty?: string;
  limit?: number;
}) {
  const shown = items.slice(0, limit);
  const max = Math.max(1, ...shown.map((i) => i.value));
  if (!shown.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="space-y-2">
      {shown.map((item, i) => (
        <li key={item.key ?? String(item.label) + i} className="relative overflow-hidden rounded-xl">
          <motion.div
            className="absolute inset-y-0 left-0 rounded-xl bg-gradient-to-r from-brass/25 to-brass/10"
            initial={{ width: 0 }}
            animate={{ width: `${(item.value / max) * 100}%` }}
            transition={{ delay: i * 0.05, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          />
          <div className="relative flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
            <span className="flex min-w-0 items-center gap-2 truncate text-ink">{item.label}</span>
            <span className="flex shrink-0 items-center gap-2">
              {item.hint && <span className="text-[11.5px] text-mute">{item.hint}</span>}
              <span className="font-display text-[15px] text-ink tabular-nums">{format(item.value)}</span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A ring split into slices, with the total in the middle. */
export function Donut({ slices, centre, label }: { slices: { label: string; value: number; color: string }[]; centre: string; label: string }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const arcs = slices.reduce<{ label: string; color: string; length: number; start: number }[]>((all, s) => {
    const previous = all.at(-1);
    const start = previous ? previous.start + previous.length : 0;
    return [...all, { label: s.label, color: s.color, length: total ? (s.value / total) * circumference : 0, start }];
  }, []);
  return (
    <div className="flex items-center gap-5">
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" style={{ stroke: CHART.sand }} strokeWidth="11" />
          {total > 0 &&
            arcs.map((arc, i) => (
              <motion.circle
                key={arc.label}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                style={{ stroke: arc.color }}
                strokeWidth="11"
                strokeDasharray={`${arc.length} ${circumference - arc.length}`}
                initial={{ strokeDashoffset: circumference, opacity: 0 }}
                animate={{ strokeDashoffset: -arc.start, opacity: 1 }}
                transition={{ delay: 0.1 + i * 0.12, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
            ))}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="font-display text-[24px] leading-none text-ink">{centre}</div>
            <div className="mt-1 text-[10.5px] tracking-wide text-mute uppercase">{label}</div>
          </div>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex items-center gap-2 text-ink">
              <span className="size-2.5 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="text-mute tabular-nums">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const DEVICE_ICON: Record<AnalyticsDevice, LucideIcon> = { MOBILE: Smartphone, TABLET: Tablet, DESKTOP: Monitor };

export function DeviceIcon({ device, className }: { device: AnalyticsDevice; className?: string }) {
  const Icon = DEVICE_ICON[device] ?? Monitor;
  return <Icon className={cn('size-3.5', className)} aria-label={device.toLowerCase()} />;
}

/** How warm an investor's interest is. */
export function SignalPill({ signal }: { signal: InterestSignal }) {
  if (signal === 'HOT')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-terra to-rust px-2.5 py-1 text-[11px] font-semibold text-paper shadow-[0_6px_16px_-6px_color-mix(in_srgb,var(--color-rust)_60%,transparent)]">
        <motion.span animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 1.4, repeat: Infinity }}>
          <Flame className="size-3" />
        </motion.span>
        Hot
      </span>
    );
  if (signal === 'WARM')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brass/20 px-2.5 py-1 text-[11px] font-semibold text-brass-deep">
        <Sparkles className="size-3" />
        Warm
      </span>
    );
  return <span className="inline-flex rounded-full bg-ink/[0.06] px-2.5 py-1 text-[11px] font-medium text-mute">Browsing</span>;
}

/** Initials on a warm gradient; a green ring and dot when they're online right now. */
export function Avatar({ name, online, guest, size = 'md' }: { name?: string | null; online?: boolean; guest?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const initials = guest
    ? '?'
    : (name ?? '?')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase())
        .join('');
  const dims = size === 'lg' ? 'size-16 text-[22px]' : size === 'sm' ? 'size-8 text-[12px]' : 'size-10 text-[14px]';
  return (
    <span className="relative inline-flex shrink-0">
      <span
        className={cn(
          'grid place-items-center rounded-full font-display',
          dims,
          guest ? 'bg-ink/[0.06] text-mute' : 'bg-gradient-to-br from-brass-light to-terra text-ink',
          online && 'ring-2 ring-glow ring-offset-2 ring-offset-paper',
        )}
      >
        {initials}
      </span>
      {online && (
        <span className="absolute -right-0.5 -bottom-0.5 flex size-3">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-glow opacity-75" />
          <span className="relative inline-flex size-3 rounded-full border-2 border-paper bg-[color-mix(in_srgb,var(--color-glow)_65%,var(--color-moss))]" />
        </span>
      )}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="grid place-items-center rounded-2xl border border-dashed border-ink/10 px-4 py-10 text-center text-[13px] text-mute">{children}</div>;
}

export function PanelSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-full rounded-xl" />
      ))}
    </div>
  );
}

/** Visitors narrowing down to investors: each step's bar shrinks with the share that made it. */
export function Funnel({ steps }: { steps: { label: string; value: number; hint?: string }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="space-y-2.5">
      {steps.map((step, i) => {
        const share = step.value / top;
        const fromPrevious = i > 0 && steps[i - 1].value ? step.value / steps[i - 1].value : null;
        return (
          <li key={step.label} className="relative">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-ink">{step.label}</span>
              <span className="text-mute">
                {fromPrevious !== null && <span className="mr-2 text-[11px]">{Math.round(fromPrevious * 100)}% of previous</span>}
                <span className="font-display text-[15px] text-ink tabular-nums">{step.value.toLocaleString('en-IN')}</span>
              </span>
            </div>
            <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-sand">
              <motion.div
                className="h-full rounded-full"
                style={{ background: `linear-gradient(90deg, ${CHART.brass}, ${i === steps.length - 1 ? CHART.moss : CHART.terra})` }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(step.value ? 2 : 0, share * 100)}%` }}
                transition={{ delay: 0.1 + i * 0.1, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            {step.hint && <p className="mt-1 text-[11px] text-mute">{step.hint}</p>}
          </li>
        );
      })}
    </ol>
  );
}
