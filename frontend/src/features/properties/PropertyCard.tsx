import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { compactRupees, percent } from '@/lib/format';
import { useMessages } from '@/i18n';
import { cn } from '@/lib/cn';
import type { PropertySummary } from '@/types/api';

interface PropertyCardProps {
  property: PropertySummary;
  to?: string;
  index?: number;
  className?: string;
}

export function PropertyCard({ property: p, to, index = 0, className }: PropertyCardProps) {
  const m = useMessages();
  const t = m.card;
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, delay: (index % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      <Link
        to={to ?? `/properties/${p.slug}`}
        className="group block overflow-hidden rounded-[28px] bg-paper shadow-[0_30px_60px_-40px_color-mix(in_srgb,var(--color-ink-soft)_50%,transparent)] ring-1 ring-ink/[0.06] transition-shadow duration-500 hover:shadow-[0_40px_80px_-40px_color-mix(in_srgb,var(--color-ink-soft)_65%,transparent)]"
      >
        <div className="relative aspect-[4/3] overflow-hidden">
          {p.coverImageUrl && (
            <img
              src={p.coverImageUrl}
              alt={p.name}
              loading="lazy"
              className="size-full object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.07]"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/0 to-ink/10" />
          <div className="absolute top-4 left-4 flex gap-2">
            <StatusBadge status={p.status} className="shadow-sm" />
            {p.tag && (
              <span className="rounded-full bg-ink/60 px-2.5 py-1 text-[11.5px] font-semibold text-paper backdrop-blur">{m.propertyTag[p.tag] ?? p.tag}</span>
            )}
          </div>
          <div className="absolute top-4 right-4 grid size-10 translate-y-2 place-items-center rounded-full bg-paper text-ink opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight className="size-4" />
          </div>
          <div className="absolute right-5 bottom-4 left-5 text-paper">
            <div className="flex items-center gap-1.5 text-[12.5px] text-paper/80">
              <MapPin className="size-3.5" /> {p.locality}, {p.city}
            </div>
            <h3 className="mt-1 font-display text-[21px] leading-tight">{p.name}</h3>
          </div>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-3 gap-3">
            <Metric label={t.investFrom} value={compactRupees(p.minInvestment)} />
            <Metric label={t.promisedReturn} value={percent(p.promisedReturn)} highlight />
            <Metric label={t.term} value={m.common.months(p.termMonths)} />
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-[12px] text-mute">
              <span>
                {m.propertyType[p.type]} · {compactRupees(p.currentValuation)}
              </span>
              <span className="font-medium text-ink">{p.status === 'COMING_SOON' ? t.openingSoon : t.subscribed(Math.round(p.subscribedPercent))}</span>
            </div>
            <ProgressBar value={p.fundedPercent} reserved={p.subscribedPercent} />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function Metric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={cn('rounded-2xl px-3 py-2.5', highlight ? 'bg-ink text-paper' : 'bg-sand/70')}>
      <div className={cn('text-[10px] font-semibold tracking-[0.14em] uppercase', highlight ? 'text-brass-light' : 'text-mute')}>{label}</div>
      <div className="mt-1 font-display text-[18px] leading-none">{value}</div>
    </div>
  );
}

export function PropertyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[28px] bg-paper ring-1 ring-ink/[0.06]">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-14 rounded-2xl" />
        <div className="skeleton h-2 rounded-full" />
      </div>
    </div>
  );
}
