import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, Info } from 'lucide-react';
import { useProperties } from '@/api/public';
import { Button } from '@/components/ui/Button';
import { compactRupees, percent, rupees } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { PropertySummary } from '@/types/api';
import { useMessages } from '@/i18n';
import { useSection } from '@/site/useSite';
import { usePalette } from '@/site/useTheme';
import { mix } from '@/site/theme';
import { track } from '@/analytics/tracker';
import { plain, rich } from '@/lib/rich';

interface Projection {
  units: number;
  invested: number;
  income: number;
  capital: number;
  total: number;
  multiple: number;
  series: { year: string; capital: number; income: number }[];
}

/**
 * Projection model:
 *  • units = ⌊amount ÷ unit price⌋, invested = units × unit price
 *  • each term earns invested × promised return × term ÷ 12 (credited daily during the term)
 *  • at the end of each term the whole amount is assumed to be reinvested at the same rate
 */
function project(property: PropertySummary, amount: number, years: number, labels = { today: 'Today', year: (t: number) => `Y${t}` }): Projection {
  const units = Math.max(property.minUnits, Math.floor(amount / property.unitPrice));
  const invested = units * property.unitPrice;
  const perTerm = (property.promisedReturn / 100) * (property.termMonths / 12);
  const termsPerYear = 12 / property.termMonths;
  const series = Array.from({ length: years + 1 }, (_, t) => ({
    year: t === 0 ? labels.today : labels.year(t),
    capital: invested,
    income: Math.round(invested * Math.pow(1 + perTerm, t * termsPerYear) - invested),
  }));
  const last = series[series.length - 1];
  const total = last.capital + last.income;
  return { units, invested, income: last.income, capital: last.capital, total, multiple: total / invested, series };
}

export function ReturnsCalculator() {
  const messages = useMessages();
  const t = useSection('calculator');
  const c = usePalette();
  const unitsLabel = messages.common.units;
  const yearsLabel = messages.common.years;
  const { data } = useProperties({ size: 20 });
  const candidates = (data?.content ?? []).filter((p) => p.status !== 'EXITED');
  const [selectedId, setSelectedId] = useState<string>();
  const property = candidates.find((p) => p.id === selectedId) ?? candidates.find((p) => p.status === 'OPEN') ?? candidates[0];

  // Counted once per offering per visit, however much the sliders move.
  const counted = useRef(new Set<string>());
  const used = (slug: string | undefined) => {
    if (slug && !counted.current.has(slug)) {
      counted.current.add(slug);
      track('CALCULATOR_USED', slug);
    }
  };

  const [amountState, setAmount] = useState<number>();
  const [years, setYears] = useState(5);
  const min = property?.minInvestment ?? 500000;
  const max = Math.max(min * 10, 10000000);
  const amount = Math.min(Math.max(amountState ?? min * 2, min), max);

  // A few years of arithmetic: cheap enough to recompute on every render.
  const result = property ? project(property, amount, years, { today: t.today, year: t.yearTick }) : null;

  return (
    <section id="returns" className="relative overflow-hidden bg-cream px-6 py-16 md:px-10 md:py-24">
      <div className="absolute top-20 -right-40 size-[520px] rounded-full bg-brass/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl">
        <div className="eyebrow text-brass-deep">{rich(t.eyebrow)}</div>
        <h2 className="mt-4 max-w-3xl font-display text-[clamp(32px,4vw,56px)] leading-[1] text-ink">
          {rich(t.titleBefore)}
          <em className="text-brass-deep">{rich(t.titleEm)}</em>
          {rich(t.titleAfter)}
        </h2>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.35fr]">
          <div className="rounded-[32px] bg-paper p-7 shadow-[0_30px_60px_-40px_color-mix(in_srgb,var(--color-ink-soft)_40%,transparent)] ring-1 ring-ink/[0.06] md:p-9">
            <div className="text-[13px] font-medium text-umber">{rich(t.chooseAsset)}</div>
            <div className="no-scrollbar mt-3 flex flex-wrap gap-2">
              {candidates.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedId(p.id);
                    setAmount(undefined);
                    used(p.slug);
                  }}
                  className={cn(
                    'rounded-full border px-3.5 py-2 text-[12.5px] font-medium transition-all',
                    p.id === property?.id ? 'border-ink bg-ink text-paper' : 'border-ink/12 text-mute hover:border-ink/40 hover:text-ink',
                  )}
                >
                  {p.name.split('·')[0].trim()}
                </button>
              ))}
            </div>

            <div className="mt-10">
              <div className="flex items-end justify-between">
                <span className="text-[13px] font-medium text-umber">{rich(t.youInvest)}</span>
                <span className="font-display text-3xl text-ink">{compactRupees(result?.invested ?? amount)}</span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={property?.unitPrice ?? 100000}
                value={amount}
                onChange={(e) => {
                  setAmount(Number(e.target.value));
                  used(property?.slug);
                }}
                className="mt-4 w-full"
                aria-label={plain(t.amountLabel)}
              />
              <div className="mt-1 flex justify-between text-[11.5px] text-mute">
                <span>{compactRupees(min)}</span>
                <span>{unitsLabel(result?.units ?? 0)}</span>
                <span>{compactRupees(max)}</span>
              </div>
            </div>

            <div className="mt-8">
              <div className="flex items-end justify-between">
                <span className="text-[13px] font-medium text-umber">{rich(t.holdFor)}</span>
                <span className="font-display text-3xl text-ink">{yearsLabel(years)}</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={years}
                onChange={(e) => {
                  setYears(Number(e.target.value));
                  used(property?.slug);
                }}
                className="mt-4 w-full"
                aria-label={plain(t.periodLabel)}
              />
            </div>

            {property && (
              <div className="mt-8 grid grid-cols-2 gap-3 rounded-3xl bg-sand/70 p-4 text-[13px]">
                <div>
                  <div className="text-mute">{rich(t.promisedReturn)}</div>
                  <div className="mt-0.5 font-display text-lg">{percent(property.promisedReturn)}</div>
                </div>
                <div>
                  <div className="text-mute">{rich(t.term)}</div>
                  <div className="mt-0.5 font-display text-lg">{messages.common.months(property.termMonths)}</div>
                </div>
              </div>
            )}
          </div>

          <div className="grain relative overflow-hidden rounded-[32px] bg-ink p-7 text-paper md:p-9">
            <div className="relative z-10 grid gap-6 sm:grid-cols-3">
              <Stat label={t.projectedValue} value={result ? compactRupees(result.total) : '—'} big />
              <Stat label={t.returnsEarned} value={result ? compactRupees(result.income) : '—'} />
              <Stat label={t.multiple} value={result ? `${result.multiple.toFixed(2)}×` : '—'} />
            </div>
            <div className="relative z-10 mt-8 h-[280px]">
              {result && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.series} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="capitalFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={c.brass} stopOpacity={0.55} />
                        <stop offset="100%" stopColor={c.brass} stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={c.terra} stopOpacity={0.9} />
                        <stop offset="100%" stopColor={c.terra} stopOpacity={0.2} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={c.cream} strokeOpacity={0.06} vertical={false} />
                    <XAxis dataKey="year" stroke={mix(c.ink, c.cream, 0.4)} tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis
                      stroke={mix(c.ink, c.cream, 0.4)}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      width={64}
                      tickFormatter={(v: number) => compactRupees(v)}
                    />
                    <Tooltip
                      contentStyle={{
                        background: mix(c.ink, c.cream, 0.05),
                        border: `1px solid ${mix(c.ink, c.cream, 0.12)}`,
                        borderRadius: 16,
                        color: c.cream,
                      }}
                      formatter={(value, name) => [rupees(Number(value)), plain(name === 'capital' ? t.invested : t.cumulativeReturns)]}
                    />
                    <Area
                      type="monotone"
                      dataKey="capital"
                      stackId="1"
                      stroke={c['brass-light']}
                      strokeWidth={2}
                      fill="url(#capitalFill)"
                      animationDuration={900}
                    />
                    <Area type="monotone" dataKey="income" stackId="1" stroke={c.terra} strokeWidth={2} fill="url(#incomeFill)" animationDuration={900} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="relative z-10 mt-6 flex flex-col justify-between gap-4 border-t border-paper/10 pt-6 sm:flex-row sm:items-center">
              <p className="flex max-w-md gap-2 text-[12px] leading-relaxed text-paper/50">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                {rich(t.disclaimer)}
              </p>
              {property && (
                <Link to={`/properties/${property.slug}`}>
                  <Button variant="brass" iconRight={<ArrowUpRight className="size-4" />}>
                    {rich(t.see(property.name.split('·')[0].trim()), { links: false })}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div>
      <div className="text-[12px] text-paper/50">{rich(label)}</div>
      <motion.div
        key={value}
        initial={{ opacity: 0.4, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn('mt-1 font-display leading-none', big ? 'text-[34px] text-brass-light' : 'text-[24px]')}
      >
        {value}
      </motion.div>
    </div>
  );
}
