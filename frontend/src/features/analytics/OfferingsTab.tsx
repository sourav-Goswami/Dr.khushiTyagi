import { useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Calculator, ExternalLink, Eye, MousePointerClick, Users } from 'lucide-react';
import { usePropertyAnalytics } from '@/api/analytics';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { compactRupees } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { AnalyticsParams, PropertyAnalytics } from '@/types/api';
import { useAnalyticsFilters } from './filters';
import { duration } from './labels';
import { Empty, Funnel, Kpi, Panel, PanelSkeleton, Sparkline } from './parts';

const SORTS: { value: keyof PropertyAnalytics; label: string }[] = [
  { value: 'views', label: 'Most viewed' },
  { value: 'visitors', label: 'Most unique visitors' },
  { value: 'investors', label: 'Most investors viewing' },
  { value: 'investStarts', label: 'Most invest clicks' },
  { value: 'subscriptions', label: 'Most subscriptions' },
  { value: 'avgSeconds', label: 'Longest time spent' },
  { value: 'conversion', label: 'Best conversion' },
];

const RANK = ['from-brass-light to-brass', 'from-dune to-mute/60', 'from-terra/45 to-terra'];

function Metric({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="min-w-[68px]">
      <div className={cn('font-display text-[17px] leading-none tabular-nums', strong ? 'text-ink' : 'text-umber')}>{value}</div>
      <div className="mt-1 text-[10.5px] text-mute">{label}</div>
    </div>
  );
}

function OfferingRow({ p, rank, top, onFocus }: { p: PropertyAnalytics; rank: number; top: number; onFocus: () => void }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(rank, 10) * 0.04, duration: 0.45 }}
      className="group relative overflow-hidden rounded-[22px] border border-ink/[0.06] bg-paper/70 p-4 transition hover:border-brass/40 hover:shadow-[0_18px_40px_-26px_color-mix(in_srgb,var(--color-ink-soft)_50%,transparent)]"
    >
      <motion.div
        className="absolute inset-y-0 left-0 bg-gradient-to-r from-brass/[0.09] to-transparent"
        initial={{ width: 0 }}
        animate={{ width: `${top ? (p.views / top) * 100 : 0}%` }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
      />
      <div className="relative flex flex-wrap items-center gap-4">
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-full font-display text-[15px]',
            rank < 3 ? `bg-gradient-to-br ${RANK[rank]} text-ink shadow-sm` : 'bg-sand text-mute',
          )}
        >
          {rank + 1}
        </span>
        {p.imageUrl ? (
          <img src={p.imageUrl} alt="" className="h-14 w-20 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="h-14 w-20 shrink-0 rounded-xl bg-sand" />
        )}
        <button type="button" onClick={onFocus} className="min-w-[160px] flex-1 text-left" title="Show only this offering">
          <div className="flex items-center gap-2">
            <span className="font-display text-[17px] text-ink">{p.name}</span>
            <StatusBadge status={p.status} />
          </div>
          <div className="mt-0.5 text-[12px] text-mute">
            {p.locality}, {p.city}
          </div>
        </button>
        <Sparkline values={p.trend} />
        <div className="flex flex-wrap gap-4">
          <Metric label="views" value={p.views.toLocaleString('en-IN')} strong />
          <Metric label="unique" value={p.visitors.toLocaleString('en-IN')} />
          <Metric label="investors" value={p.investors.toLocaleString('en-IN')} />
          <Metric label="avg time" value={duration(p.avgSeconds)} />
          <Metric label="invest clicks" value={p.investStarts.toLocaleString('en-IN')} />
          <Metric label="subscribed" value={p.subscriptions.toLocaleString('en-IN')} strong />
          <Metric label="conversion" value={`${(p.conversion * 100).toFixed(p.conversion && p.conversion < 0.1 ? 1 : 0)}%`} />
        </div>
        <Link to={`/properties/${p.slug}`} target="_blank" className="text-mute transition hover:text-ink" aria-label={`Open ${p.name}`}>
          <ExternalLink className="size-4" />
        </Link>
      </div>
      {p.confirmedAmount > 0 && (
        <div className="relative mt-2 pl-[52px] text-[11.5px] text-moss">{compactRupees(p.confirmedAmount)} confirmed in this period</div>
      )}
    </motion.li>
  );
}

/** Which offerings draw attention and which turn it into subscriptions. */
export function OfferingsTab({ params }: { params: AnalyticsParams }) {
  const { data, isLoading } = usePropertyAnalytics(params);
  const { update } = useAnalyticsFilters();
  const [sort, setSort] = useState<keyof PropertyAnalytics>('views');
  const rows = [...(data?.properties ?? [])].sort((a, b) => Number(b[sort]) - Number(a[sort]) || b.views - a.views);
  const top = Math.max(0, ...rows.map((r) => r.views));
  const sum = (key: 'views' | 'investStarts' | 'subscriptions' | 'calculatorUses') => rows.reduce((total, r) => total + r[key], 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Offering views" value={sum('views')} icon={Eye} index={0} dark />
        <Kpi label="Unique visitors" value={data?.funnel.propertyViewers ?? 0} icon={Users} index={1} />
        <Kpi label="Calculator runs" value={sum('calculatorUses')} icon={Calculator} index={2} />
        <Kpi label="Invest clicks" value={sum('investStarts')} icon={MousePointerClick} index={3} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Panel
          title="Offering leaderboard"
          subtitle="Click an offering to focus every chart on it"
          action={
            <select
              aria-label="Sort offerings"
              value={sort}
              onChange={(e) => setSort(e.target.value as keyof PropertyAnalytics)}
              className="h-9 rounded-full border border-ink/10 bg-paper px-3 text-[12.5px] outline-none focus:border-brass"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          }
        >
          {isLoading ? (
            <PanelSkeleton rows={5} />
          ) : rows.length ? (
            <ul className="space-y-2.5">
              {rows.map((p, i) => (
                <OfferingRow key={p.id} p={p} rank={i} top={top} onFocus={() => update({ propertyId: p.id })} />
              ))}
            </ul>
          ) : (
            <Empty>No offering views in this period yet.</Empty>
          )}
        </Panel>
        <Panel title="From visit to investment" subtitle="People at each step in this period">
          {data ? (
            <Funnel
              steps={[
                { label: 'Visited the site', value: data.funnel.visitors },
                { label: 'Viewed an offering', value: data.funnel.propertyViewers },
                { label: 'Opened the invest flow', value: data.funnel.investStarters },
                { label: 'Subscribed', value: data.funnel.subscribers, hint: 'From subscriptions, whatever the device or audience filter' },
                { label: 'Payment confirmed', value: data.funnel.confirmedInvestors },
              ]}
            />
          ) : (
            <PanelSkeleton rows={5} />
          )}
        </Panel>
      </div>
    </div>
  );
}
