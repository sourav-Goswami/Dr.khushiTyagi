import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Globe2, MapPin, Radio } from 'lucide-react';
import { useLiveAnalytics } from '@/api/analytics';
import { cn } from '@/lib/cn';
import type { LiveAnalytics, LiveVisitor } from '@/types/api';
import { duration, LANGUAGE_LABEL, pageLabel } from './labels';
import { Avatar, BarList, DeviceIcon, Empty, Panel, PanelSkeleton } from './parts';
import { useNow } from './useNow';

function VisitorRow({ v, now, admin }: { v: LiveVisitor; now: number; admin: boolean }) {
  const onPage = (now - new Date(v.pageSince).getTime()) / 1000;
  const body = (
    <>
      <Avatar name={v.name} guest={!v.investor} online />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="truncate font-medium text-ink">{v.investor ? (v.name ?? 'Investor') : 'Guest'}</span>
          {v.investor && <span className="rounded-full bg-moss/10 px-2 py-0.5 text-[10.5px] font-semibold text-moss">Investor</span>}
          {v.language && <span className="text-[11px] text-mute">{LANGUAGE_LABEL[v.language] ?? v.language}</span>}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-umber">
          <span className="relative flex size-1.5 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-terra opacity-70" />
            <span className="relative inline-flex size-1.5 rounded-full bg-terra" />
          </span>
          <span className="truncate">{pageLabel(v.path, v.propertyName)}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-mute">
          <span className="inline-flex items-center gap-1">
            <DeviceIcon device={v.deviceType} />
            {admin && v.deviceModel ? v.deviceModel : v.deviceType.charAt(0) + v.deviceType.slice(1).toLowerCase()}
          </span>
          {v.city && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {v.city}
              {admin && v.region && v.region !== v.city ? `, ${v.region}` : ''}
            </span>
          )}
          {admin && (v.browser || v.os) && <span>{[v.browser, v.os].filter(Boolean).join(' · ')}</span>}
          {admin && v.source && (
            <span className="inline-flex items-center gap-1">
              <Globe2 className="size-3" />
              {v.source}
            </span>
          )}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="font-display text-[17px] text-ink tabular-nums">{duration(onPage)}</div>
        <div className="text-[10.5px] text-mute">on this page</div>
      </div>
      {v.investor && <ArrowUpRight className="size-4 shrink-0 text-mute transition group-hover:text-ink" />}
    </>
  );
  const row = 'group flex items-center gap-3.5 rounded-2xl px-3 py-3 transition-colors';
  return (
    <motion.li layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16, height: 0 }} transition={{ duration: 0.35 }}>
      {v.investor && v.userId ? (
        <Link to={`/manage/analytics/investors/${v.userId}`} className={cn(row, 'hover:bg-sand/70')}>
          {body}
        </Link>
      ) : (
        <div className={row}>{body}</div>
      )}
    </motion.li>
  );
}

/** Page views per minute over the last half hour, as rising bars. */
function Pulse({ pulse }: { pulse: LiveAnalytics['pulse'] }) {
  const max = Math.max(1, ...pulse.map((p) => p.pageViews));
  return (
    <div>
      <div className="flex h-28 items-end gap-[3px]">
        {pulse.map((p, i) => (
          <div key={p.minute} className="group relative flex h-full flex-1 items-end" title={`${p.minute} · ${p.pageViews} page views`}>
            <motion.div
              className={cn('w-full rounded-t-[3px]', i === pulse.length - 1 ? 'bg-terra' : 'bg-brass/60 group-hover:bg-brass')}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(p.pageViews ? 6 : 2, (p.pageViews / max) * 100)}%` }}
              transition={{ duration: 0.6, delay: i * 0.01 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10.5px] text-mute">
        <span>{pulse[0]?.minute}</span>
        <span>now</span>
      </div>
    </div>
  );
}

/** Everyone on the site right now (investors by name, guests anonymous), what they're viewing, and the last 30 minutes. */
export function LiveTab({ admin }: { admin: boolean }) {
  const { data, isLoading } = useLiveAnalytics();
  const now = useNow();

  return (
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <Panel
        title="On the site now"
        subtitle="Updates every few seconds. Click an investor to see everything they've looked at."
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-moss/10 px-2.5 py-1 text-[11px] font-semibold text-moss">
            <Radio className="size-3" /> Live
          </span>
        }
      >
        {isLoading ? (
          <PanelSkeleton rows={5} />
        ) : !data?.visitors.length ? (
          <Empty>Nobody is on the site this minute. Visitors appear here the moment they open a page.</Empty>
        ) : (
          <ul className="-mx-3 divide-y divide-ink/[0.05]">
            <AnimatePresence initial={false}>
              {data.visitors.map((v) => (
                <VisitorRow key={v.sessionId} v={v} now={now} admin={admin} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </Panel>
      <div className="space-y-5">
        <Panel title="Being viewed right now" subtitle="Pages with someone on them this minute">
          {data ? (
            <BarList
              empty="No open pages"
              items={data.pages.map((p) => ({
                key: p.propertyId ?? p.path,
                label: pageLabel(p.path, p.propertyName),
                value: p.viewers,
                hint: p.investors ? `${p.investors} investor${p.investors > 1 ? 's' : ''}` : undefined,
              }))}
            />
          ) : (
            <PanelSkeleton rows={3} />
          )}
        </Panel>
        <Panel title="Last 30 minutes" subtitle="Page views per minute">
          {data ? <Pulse pulse={data.pulse} /> : <PanelSkeleton rows={2} />}
        </Panel>
      </div>
    </div>
  );
}
