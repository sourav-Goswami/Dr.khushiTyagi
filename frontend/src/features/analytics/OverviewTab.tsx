import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarClock, Clock, Eye, LogOut, MousePointerClick, Send, UserCheck, Users } from 'lucide-react';
import { useAnalyticsBreakdown, useAnalyticsOverview } from '@/api/analytics';
import { Tabs } from '@/components/ui/Tabs';
import { compactRupees } from '@/lib/format';
import type { AnalyticsOverview, AnalyticsParams } from '@/types/api';
import { CHART, DEVICE_LABEL, duration } from './labels';
import { BarList, Donut, Funnel, Kpi, Panel, PanelSkeleton } from './parts';
import { mix, type ThemeToken } from '@/site/theme';
import { usePalette } from '@/site/useTheme';

type Metric = 'visitors' | 'pageViews' | 'investors';

const METRICS: { value: Metric; label: string; token: ThemeToken }[] = [
  { value: 'visitors', label: 'Visitors', token: 'brass' },
  { value: 'pageViews', label: 'Page views', token: 'terra' },
  { value: 'investors', label: 'Investors', token: 'moss' },
];

/** Chart labels: "14:00" within a day, "31 Oct" for days and weeks, "Oct 26" for months. */
function tick(bucket: string, unit: AnalyticsOverview['unit']): string {
  const date = new Date(unit === 'hour' ? `${bucket}:00` : `${bucket}T00:00:00`);
  if (unit === 'hour') return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (unit === 'month') return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function Traffic({ data }: { data: AnalyticsOverview }) {
  const [metric, setMetric] = useState<Metric>('visitors');
  const c = usePalette();
  const color = c[METRICS.find((m) => m.value === metric)!.token];
  const tooltipStyle = { borderRadius: 14, border: `1px solid ${mix(c.paper, c.ink, 0.08)}`, background: c.paper, color: c.ink, fontSize: 12 };
  const points = data.series.map((p) => ({ ...p, label: tick(p.bucket, data.unit) }));
  return (
    <Panel
      title="Traffic"
      subtitle={`Per ${data.unit}, India time`}
      action={<Tabs value={metric} onChange={setMetric} items={METRICS} layoutId="overview-metric" />}
    >
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ left: 0, right: 8, top: 8 }}>
            <defs>
              <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={c.ink} strokeOpacity={0.06} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke={c.mute} interval="preserveStartEnd" minTickGap={28} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} stroke={c.mute} width={34} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [Number(v).toLocaleString('en-IN'), METRICS.find((m) => m.value === metric)!.label]} />
            <Area key={metric} type="monotone" dataKey={metric} stroke={color} strokeWidth={2.5} fill="url(#trafficFill)" animationDuration={900} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

/** Admin's at-a-glance: headline numbers against the previous period, traffic, the funnel, devices and sources. */
export function OverviewTab({ params }: { params: AnalyticsParams }) {
  const { data, isLoading } = useAnalyticsOverview(params);
  const { data: devices } = useAnalyticsBreakdown('device', params);
  const { data: sources } = useAnalyticsBreakdown('source', params);

  if (isLoading || !data) return <PanelSkeleton rows={8} />;
  const { current: c, previous: p } = data;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Visitors" value={c.visitors} previous={p.visitors} icon={Users} index={0} dark />
        <Kpi label="Page views" value={c.pageViews} previous={p.pageViews} icon={Eye} index={1} />
        <Kpi label="Signed-in investors" value={c.investors} previous={p.investors} icon={UserCheck} index={2} />
        <Kpi label="Invest clicks" value={c.investStarts} previous={p.investStarts} icon={MousePointerClick} index={3} />
        <Kpi label="Avg time on a page" value={c.avgPageSeconds} previous={p.avgPageSeconds} format={duration} icon={Clock} index={4} />
        <Kpi label="Avg visit length" value={c.avgSessionSeconds} previous={p.avgSessionSeconds} format={duration} icon={CalendarClock} index={5} />
        <Kpi
          label="Left after one page"
          value={c.bounceRate * 100}
          previous={p.bounceRate * 100}
          format={(n) => `${Math.round(n)}%`}
          icon={LogOut}
          invert
          index={6}
        />
        <Kpi label="Enquiries + sign-ups" value={c.leads + c.signUps} previous={p.leads + p.signUps} icon={Send} index={7} />
      </div>

      <Traffic data={data} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel
          title="From visit to investment"
          subtitle={`${data.subscriptions.count} subscriptions · ${compactRupees(data.subscriptions.confirmedAmount)} confirmed`}
        >
          <Funnel
            steps={[
              { label: 'Visited', value: data.funnel.visitors },
              { label: 'Viewed an offering', value: data.funnel.propertyViewers },
              { label: 'Opened invest', value: data.funnel.investStarters },
              { label: 'Subscribed', value: data.funnel.subscribers },
              { label: 'Confirmed', value: data.funnel.confirmedInvestors },
            ]}
          />
        </Panel>
        <Panel title="Devices" subtitle="Unique visitors">
          {devices ? (
            <Donut
              centre={devices.reduce((s, d) => s + d.visitors, 0).toLocaleString('en-IN')}
              label="visitors"
              slices={devices.map((d, i) => ({
                label: DEVICE_LABEL[d.value as keyof typeof DEVICE_LABEL] ?? d.value,
                value: d.visitors,
                color: [CHART.brass, CHART.terra, CHART.moss][i % 3],
              }))}
            />
          ) : (
            <PanelSkeleton rows={3} />
          )}
        </Panel>
        <Panel title="Where they came from" subtitle="Unique visitors by source">
          {sources ? <BarList items={sources.map((s) => ({ label: s.value || 'Unknown', value: s.visitors }))} /> : <PanelSkeleton rows={4} />}
        </Panel>
      </div>
    </div>
  );
}
