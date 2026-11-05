import { Link, useParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, BadgeCheck, Calculator, Clock, Eye, Mail, MapPin, MousePointerClick, Phone, Radio } from 'lucide-react';
import { useInvestorAnalyticsDetail } from '@/api/analytics';
import { compactRupees, date, dateTime, relativeTime } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import type { AnalyticsSession, PropertyInterest } from '@/types/api';
import { RangePicker } from './FilterBar';
import { useAnalyticsFilters } from './filters';
import { DEVICE_LABEL, duration, pageLabel } from './labels';
import { Avatar, DeviceIcon, Empty, Kpi, Panel, PanelSkeleton, SignalPill } from './parts';
import { Timeline } from './Timeline';

function InterestCard({ item, index }: { item: PropertyInterest; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group overflow-hidden rounded-[22px] border border-ink/[0.07] bg-paper/80 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-28px_color-mix(in_srgb,var(--color-ink-soft)_60%,transparent)]"
    >
      <div className="relative h-28 overflow-hidden bg-sand">
        {item.imageUrl && <img src={item.imageUrl} alt="" className="size-full object-cover transition duration-700 group-hover:scale-105" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
        <div className="absolute right-3 bottom-2.5 left-3 flex items-end justify-between gap-2 text-paper">
          <span className="font-display text-[17px] leading-tight">{item.name}</span>
          {item.invested > 0 ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-moss px-2 py-0.5 text-[10.5px] font-semibold">
              <BadgeCheck className="size-3" /> {compactRupees(item.invested)}
            </span>
          ) : item.investStarts > 0 ? (
            <span className="shrink-0 rounded-full bg-terra px-2 py-0.5 text-[10.5px] font-semibold">Started investing</span>
          ) : null}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2 p-3.5 text-center">
        {[
          [item.views, 'views'],
          [duration(item.seconds), 'time'],
          [item.calculatorUses, 'calculator'],
          [item.investStarts, 'invest'],
        ].map(([value, label]) => (
          <div key={label}>
            <div className="font-display text-[16px] text-ink tabular-nums">{value}</div>
            <div className="text-[10.5px] text-mute">{label}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-ink/[0.05] px-3.5 py-2 text-[11px] text-mute">Last looked {relativeTime(item.lastAt)}</div>
    </motion.div>
  );
}

function SessionRow({ s, admin }: { s: AnalyticsSession; admin: boolean }) {
  const seconds = (new Date(s.lastSeenAt).getTime() - new Date(s.startedAt).getTime()) / 1000;
  return (
    <li className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-sand/50">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sand text-brass-deep">
        <DeviceIcon device={s.deviceType} className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] text-ink">{dateTime(s.startedAt)}</div>
        <div className="truncate text-[11.5px] text-mute">
          {[admin ? s.deviceModel : null, DEVICE_LABEL[s.deviceType], admin ? s.browser : null, s.city].filter(Boolean).join(' · ')}
          {admin && s.source ? ` · via ${s.source}` : ''}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="font-display text-[15px] text-ink tabular-nums">{s.pageViews} pages</div>
        <div className="text-[11px] text-mute">{duration(seconds)}</div>
      </div>
    </li>
  );
}

/** One investor's interest: what they looked at, how much, when — the brief before a call. */
export function InvestorAnalyticsPage() {
  const { userId = '' } = useParams();
  const admin = useAuthStore((s) => s.user?.role === 'ADMIN');
  const { params } = useAnalyticsFilters('all');
  const { data, isLoading } = useInvestorAnalyticsDetail(userId, { from: params.from, to: params.to });

  if (isLoading || !data) return <PanelSkeleton rows={8} />;
  const { person, stats } = data;
  const cities = [...new Set(data.sessions.map((s) => s.city).filter(Boolean))];
  const devices = [...new Set(data.sessions.map((s) => s.deviceType))];

  return (
    <div className="space-y-6">
      <Link to="/manage/analytics?tab=investors" className="inline-flex items-center gap-1.5 text-[13px] text-mute transition hover:text-ink">
        <ArrowLeft className="size-4" /> All investors
      </Link>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="grain relative overflow-hidden rounded-[32px] bg-ink px-6 py-7 text-paper md:px-9"
      >
        <div className="pointer-events-none absolute -top-28 -right-16 size-80 rounded-full bg-brass/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <Avatar name={person.name} online={data.online} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-[28px] leading-tight md:text-[34px]">{person.name}</h1>
              {stats && <SignalPill signal={stats.signal} />}
              {stats?.invested && (
                <span className="inline-flex items-center gap-1 rounded-full bg-moss/80 px-2.5 py-1 text-[11px] font-semibold">
                  <BadgeCheck className="size-3" /> Investor
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-paper/70">
              <a href={`mailto:${person.email}`} className="inline-flex items-center gap-1.5 hover:text-brass-light">
                <Mail className="size-3.5" /> {person.email}
              </a>
              {person.phone && (
                <a href={`tel:${person.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-brass-light">
                  <Phone className="size-3.5" /> {person.phone}
                </a>
              )}
              {cities.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5" /> {cities.slice(0, 3).join(', ')}
                </span>
              )}
              {devices.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  {devices.map((d) => (
                    <DeviceIcon key={d} device={d} />
                  ))}
                  {devices.map((d) => DEVICE_LABEL[d]).join(' & ')}
                </span>
              )}
            </div>
            <div className="mt-1.5 text-[12px] text-paper/45">
              Joined {date(person.joinedAt)}
              {person.lastLoginAt ? ` · last signed in ${relativeTime(person.lastLoginAt)}` : ''}
            </div>
          </div>
        </div>
        {data.online && data.currentPath && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-moss/60 px-4 py-2 text-[13px] ring-1 ring-glow/40"
          >
            <Radio className="size-3.5 text-glow" />
            On the site right now ·{' '}
            <span className="font-medium">{pageLabel(data.currentPath, data.interests.find((i) => data.currentPath?.endsWith(i.slug))?.name)}</span>
          </motion.div>
        )}
      </motion.section>

      <RangePicker defaultRange="all" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Offering views" value={stats?.propertyViews ?? 0} icon={Eye} index={0} dark />
        <Kpi label="Time on offerings" value={stats?.propertySeconds ?? 0} format={duration} icon={Clock} index={1} />
        <Kpi label="Calculator runs" value={stats?.calculatorUses ?? 0} icon={Calculator} index={2} />
        <Kpi label="Invest clicks" value={stats?.investStarts ?? 0} icon={MousePointerClick} index={3} />
      </div>

      <Panel title="Interested in" subtitle="Every offering they looked at, most viewed first">
        {data.interests.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.interests.map((item, i) => (
              <InterestCard key={item.propertyId} item={item} index={i} />
            ))}
          </div>
        ) : (
          <Empty>They haven't opened an offering in this period.</Empty>
        )}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Timeline" subtitle="Newest first">
          <div className="max-h-[640px] overflow-y-auto pr-1">
            <Timeline events={data.timeline} />
          </div>
        </Panel>
        <Panel title="Visits" subtitle={`${data.sessions.length} in this period`}>
          {data.sessions.length ? (
            <ul className="-mx-3">
              {data.sessions.map((s) => (
                <SessionRow key={s.id} s={s} admin={admin} />
              ))}
            </ul>
          ) : (
            <Empty>No visits in this period.</Empty>
          )}
        </Panel>
      </div>
    </div>
  );
}
