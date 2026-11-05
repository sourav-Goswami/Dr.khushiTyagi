import { useAnalyticsBreakdown } from '@/api/analytics';
import type { AnalyticsParams } from '@/types/api';
import { CHART, DEVICE_LABEL, LANGUAGE_LABEL, pageLabel } from './labels';
import { BarList, Donut, Empty, Panel, PanelSkeleton } from './parts';

/** Visitors grouped by one dimension, as ranked bars. */
function Breakdown({
  title,
  subtitle,
  dimension,
  params,
  label = (v) => v || 'Unknown',
  limit,
}: {
  title: string;
  subtitle?: string;
  dimension: string;
  params: AnalyticsParams;
  label?: (value: string) => string;
  limit?: number;
}) {
  const { data } = useAnalyticsBreakdown(dimension, params);
  return (
    <Panel title={title} subtitle={subtitle ?? 'Unique visitors'}>
      {data ? (
        <BarList
          limit={limit}
          items={data.map((s) => ({
            key: s.value,
            label: label(s.value),
            value: s.visitors,
            hint: `${s.pageViews.toLocaleString('en-IN')} views`,
          }))}
        />
      ) : (
        <PanelSkeleton />
      )}
    </Panel>
  );
}

/** Who the visitors are: devices, systems, browsers, languages and where they are. */
export function AudienceTab({ params }: { params: AnalyticsParams }) {
  const { data: devices } = useAnalyticsBreakdown('device', params);
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      <Panel title="Devices" subtitle="Unique visitors">
        {devices ? (
          devices.length ? (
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
            <Empty>No visits yet</Empty>
          )
        ) : (
          <PanelSkeleton rows={3} />
        )}
      </Panel>
      <Breakdown title="Operating systems" dimension="os" params={params} />
      <Breakdown title="Browsers" dimension="browser" params={params} />
      <Breakdown title="States" subtitle="Approximate, from IP · unique visitors" dimension="region" params={params} />
      <Breakdown title="Cities" subtitle="Approximate — mobile networks often show their hub city" dimension="city" params={params} />
      <Breakdown title="Site language" dimension="language" params={params} label={(v) => LANGUAGE_LABEL[v] ?? (v || 'Unknown')} />
      <Breakdown title="Countries" dimension="country" params={params} />
    </div>
  );
}

/** How people arrive: sources, campaigns, first pages. */
export function SourcesTab({ params }: { params: AnalyticsParams }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Breakdown title="Sources" subtitle="Search, social, WhatsApp, direct… · unique visitors" dimension="source" params={params} />
      <Breakdown title="Campaigns" subtitle="From utm_campaign on shared links" dimension="campaign" params={params} label={(v) => v || 'No campaign'} />
      <Breakdown title="Landing pages" subtitle="The first page of each visit" dimension="landing" params={params} label={(v) => pageLabel(v)} />
      <Breakdown title="Most viewed pages" dimension="page" params={params} label={(v) => pageLabel(v)} limit={10} />
    </div>
  );
}
