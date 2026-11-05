import { useState } from 'react';
import { ChevronLeft, ChevronRight, Globe2, MapPin } from 'lucide-react';
import { useAnalyticsSession, useAnalyticsSessions } from '@/api/analytics';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyRow, Table, Td, Th, Tr } from '@/components/ui/Table';
import { dateTime } from '@/lib/format';
import type { AnalyticsParams, AnalyticsSession } from '@/types/api';
import { DEVICE_LABEL, duration, LANGUAGE_LABEL, pageLabel } from './labels';
import { Avatar, DeviceIcon, PanelSkeleton } from './parts';
import { Timeline } from './Timeline';

const length = (s: AnalyticsSession) => (new Date(s.lastSeenAt).getTime() - new Date(s.startedAt).getTime()) / 1000;
const place = (s: AnalyticsSession) => [s.city, s.region, s.country].filter((v, i, all) => v && all.indexOf(v) === i).join(', ');

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-[11.5px] text-umber">{children}</span>;
}

function SessionDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data } = useAnalyticsSession(id);
  const s = data?.session;
  return (
    <Dialog
      open={!!id}
      onClose={onClose}
      title={s ? (s.userName ?? 'Guest visit') : 'Visit'}
      description={s ? dateTime(s.startedAt) : undefined}
      className="max-w-2xl"
    >
      {!data || !s ? (
        <PanelSkeleton rows={6} />
      ) : (
        <div>
          <div className="flex flex-wrap gap-1.5">
            <Chip>
              <DeviceIcon device={s.deviceType} /> {s.deviceModel ?? DEVICE_LABEL[s.deviceType]}
            </Chip>
            {(s.os || s.browser) && (
              <Chip>
                {[s.os && `${s.os}${s.osVersion ? ` ${s.osVersion}` : ''}`, s.browser && `${s.browser}${s.browserVersion ? ` ${s.browserVersion}` : ''}`]
                  .filter(Boolean)
                  .join(' · ')}
              </Chip>
            )}
            {place(s) && (
              <Chip>
                <MapPin className="size-3" /> {place(s)}
              </Chip>
            )}
            {s.source && (
              <Chip>
                <Globe2 className="size-3" /> {s.source}
                {s.utmCampaign ? ` · ${s.utmCampaign}` : ''}
              </Chip>
            )}
            {s.language && <Chip>{LANGUAGE_LABEL[s.language] ?? s.language}</Chip>}
            {s.screen && <Chip>{s.screen}</Chip>}
            <Chip>{duration(length(s))} visit</Chip>
          </div>
          <div className="mt-5 max-h-[55vh] overflow-y-auto pr-1">
            <Timeline events={data.events} />
          </div>
        </div>
      )}
    </Dialog>
  );
}

/** Every visit matching the filters, newest first, with its device, place and source; open one to replay it. */
export function SessionsTab({ params }: { params: AnalyticsParams }) {
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const { data, isLoading } = useAnalyticsSessions(params, page);

  return (
    <div className="space-y-4">
      <Table minWidth={1040}>
        <thead>
          <tr>
            <Th>Visitor</Th>
            <Th>Started</Th>
            <Th className="text-right">Pages</Th>
            <Th className="text-right">Length</Th>
            <Th>Device</Th>
            <Th>Place</Th>
            <Th>Source</Th>
            <Th>First page</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={8}>Loading…</EmptyRow>
          ) : !data?.content.length ? (
            <EmptyRow colSpan={8}>No visits match these filters.</EmptyRow>
          ) : (
            data.content.map((s) => (
              <Tr key={s.id} className="cursor-pointer" onClick={() => setOpen(s.id)}>
                <Td>
                  <div className="flex items-center gap-2.5">
                    <Avatar name={s.userName} guest={!s.userId} size="sm" />
                    <div>
                      <div className="text-[13.5px] font-medium text-ink">{s.userName ?? 'Guest'}</div>
                      <div className="font-mono text-[10.5px] text-mute">{s.visitorId?.slice(0, 8)}</div>
                    </div>
                  </div>
                </Td>
                <Td className="text-[12.5px] text-umber">{dateTime(s.startedAt)}</Td>
                <Td className="text-right font-display text-[15px] tabular-nums">{s.pageViews}</Td>
                <Td className="text-right text-[12.5px] text-umber tabular-nums">{duration(length(s))}</Td>
                <Td>
                  <div className="flex items-center gap-1.5 text-[12.5px] text-ink">
                    <DeviceIcon device={s.deviceType} /> {s.deviceModel ?? DEVICE_LABEL[s.deviceType]}
                  </div>
                  <div className="text-[11px] text-mute">{[s.os, s.browser].filter(Boolean).join(' · ')}</div>
                </Td>
                <Td className="text-[12.5px] text-umber">{place(s) || '—'}</Td>
                <Td className="text-[12.5px] text-umber">{s.source ?? '—'}</Td>
                <Td className="max-w-[180px] truncate text-[12.5px] text-umber">{s.landingPath ? pageLabel(s.landingPath) : '—'}</Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-[12.5px] text-mute">
          {data.totalElements.toLocaleString('en-IN')} visits · page {page + 1} of {data.totalPages}
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)} icon={<ChevronLeft className="size-4" />}>
            Newer
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= data.totalPages}
            onClick={() => setPage((p) => p + 1)}
            iconRight={<ChevronRight className="size-4" />}
          >
            Older
          </Button>
        </div>
      )}
      <SessionDialog id={open} onClose={() => setOpen(null)} />
    </div>
  );
}
