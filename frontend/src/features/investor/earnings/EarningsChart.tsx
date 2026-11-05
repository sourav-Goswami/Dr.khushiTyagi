import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Tabs } from '@/components/ui/Tabs';
import { compactRupees, dayMonth, rupees, shortMonth } from '@/lib/format';
import { useMessages } from '@/i18n';
import type { EarningsSummary } from '@/types/api';
import { usePalette } from '@/site/useTheme';

type Range = 'days' | 'months';

const tooltipShadow = '0 12px 40px -12px color-mix(in srgb, var(--color-ink) 25%, transparent)';

/**
 * Last 30 days as the lifetime total climbing night by night (the daily credit itself is steady, so the
 * running total is what shows the growth), or the last 12 months as monthly bars.
 */
export function EarningsChart({ summary, layoutId = 'earnings-range' }: { summary: EarningsSummary; layoutId?: string }) {
  const t = useMessages().dashboard;
  const c = usePalette();
  const tooltipStyle = { borderRadius: 14, border: 'none', boxShadow: tooltipShadow, background: c.paper, color: c.ink };
  const [range, setRange] = useState<Range>('days');

  const days = summary.recentDays.slice().reverse();
  const before = summary.totalEarned - days.reduce((sum, d) => sum + d.amount, 0);
  const cumulative = days.reduce<{ label: string; total: number; credit: number }[]>((rows, d) => {
    const total = (rows.at(-1)?.total ?? before) + d.amount;
    return [...rows, { label: dayMonth(d.day), total, credit: d.amount }];
  }, []);
  const months = summary.byMonth.map((m) => ({ label: shortMonth(m.month), amount: m.amount }));

  return (
    <div>
      <div className="px-6">
        <Tabs
          value={range}
          onChange={setRange}
          layoutId={layoutId}
          items={[
            { value: 'days', label: t.range30 },
            { value: 'months', label: t.range12 },
          ]}
        />
      </div>
      <div className="h-60 px-3 pt-5 pb-4">
        <ResponsiveContainer>
          {range === 'days' ? (
            <AreaChart data={cumulative} margin={{ left: 8, right: 8 }}>
              <defs>
                <linearGradient id="earnArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={c.moss} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={c.moss} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke={c.mute} interval="preserveStartEnd" minTickGap={24} />
              <YAxis hide domain={['dataMin', 'dataMax']} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value, _name, item) => [`${rupees(Number(value), true)} (+${rupees(item.payload.credit, true)})`, t.returnsEarned]}
              />
              <Area type="monotone" dataKey="total" stroke={c.moss} strokeWidth={2.5} fill="url(#earnArea)" animationDuration={900} />
            </AreaChart>
          ) : (
            <BarChart data={months}>
              <defs>
                <linearGradient id="earnFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={c.moss} />
                  <stop offset="100%" stopColor={c.brass} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke={c.mute} />
              <Tooltip cursor={{ fill: c.brass, fillOpacity: 0.08 }} formatter={(v) => [compactRupees(Number(v)), t.income]} contentStyle={tooltipStyle} />
              <Bar dataKey="amount" fill="url(#earnFill)" radius={[10, 10, 4, 4]} maxBarSize={44} animationDuration={700} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
