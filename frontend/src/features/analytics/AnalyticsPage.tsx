import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useLiveAnalytics } from '@/api/analytics';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Tabs } from '@/components/ui/Tabs';
import { useAuthStore } from '@/stores/authStore';
import { AudienceTab, SourcesTab } from './AudienceTab';
import { FilterBar } from './FilterBar';
import { useAnalyticsFilters } from './filters';
import { InvestorsTab } from './InvestorsTab';
import { LiveTab } from './LiveTab';
import { OfferingsTab } from './OfferingsTab';
import { OverviewTab } from './OverviewTab';
import { SessionsTab } from './SessionsTab';

type Tab = 'overview' | 'live' | 'offerings' | 'investors' | 'audience' | 'sources' | 'sessions';

const MANAGER_TABS: { value: Tab; label: string }[] = [
  { value: 'live', label: 'Live' },
  { value: 'offerings', label: 'Offerings' },
  { value: 'investors', label: 'Investors' },
];

const ADMIN_TABS: { value: Tab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  ...MANAGER_TABS,
  { value: 'audience', label: 'Audience' },
  { value: 'sources', label: 'Sources' },
  { value: 'sessions', label: 'Sessions' },
];

/** The "who's here now" orb: a breathing ring around the live count. */
function LiveOrb({ onClick }: { onClick: () => void }) {
  const { data } = useLiveAnalytics();
  const online = data?.online ?? 0;
  return (
    <button type="button" onClick={onClick} className="group relative flex items-center gap-5 text-left" title="Open the live view">
      <span className="relative grid size-28 place-items-center">
        {[0, 1, 2].map((ring) => (
          <motion.span
            key={ring}
            className="absolute inset-0 rounded-full border border-glow/40"
            initial={{ scale: 0.6, opacity: 0.8 }}
            animate={{ scale: 1.25, opacity: 0 }}
            transition={{ duration: 3, delay: ring, repeat: Infinity, ease: 'easeOut' }}
          />
        ))}
        <span className="absolute inset-3 rounded-full bg-gradient-to-br from-moss to-ink shadow-[0_0_60px_-10px_color-mix(in_srgb,var(--color-glow)_55%,transparent)] ring-1 ring-glow/40 transition group-hover:scale-105" />
        <span className="relative text-center">
          <span className="block font-display text-[34px] leading-none text-paper">
            <AnimatedNumber value={online} format={(n) => Math.round(n).toString()} duration={0.8} />
          </span>
          <span className="mt-1 block text-[10px] tracking-[0.18em] text-glow uppercase">online</span>
        </span>
      </span>
      <span className="hidden space-y-1.5 text-[13px] sm:block">
        <span className="flex items-center gap-2 text-paper/80">
          <span className="size-2 rounded-full bg-glow" /> {data?.investors ?? 0} investor{data?.investors === 1 ? '' : 's'}
        </span>
        <span className="flex items-center gap-2 text-paper/60">
          <span className="size-2 rounded-full bg-brass-light" /> {data?.guests ?? 0} guest{data?.guests === 1 ? '' : 's'}
        </span>
        <span className="block pt-1 text-[11.5px] text-paper/40 transition group-hover:text-brass-light">Watch live →</span>
      </span>
    </button>
  );
}

/**
 * Visitor analytics. Managers see the live view, offering performance and investor interest; admins also see the
 * overview, audience, traffic sources and every session.
 */
export function AnalyticsPage() {
  const admin = useAuthStore((s) => s.user?.role === 'ADMIN');
  const tabs = admin ? ADMIN_TABS : MANAGER_TABS;
  const { params, search, update } = useAnalyticsFilters();
  const requested = search.get('tab') as Tab | null;
  const tab: Tab = tabs.some((t) => t.value === requested) ? requested! : tabs[0].value;
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 220);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="grain relative overflow-hidden rounded-[32px] bg-ink px-6 py-7 text-paper md:px-9 md:py-9"
      >
        <div className="pointer-events-none absolute -top-32 -left-24 size-80 rounded-full bg-brass/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 -bottom-40 size-96 rounded-full bg-moss/30 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="eyebrow text-brass-light">Analytics</div>
            <h1 className="mt-3 font-display text-[30px] leading-[1.05] md:text-[40px]">
              Every visit. <span className="text-gradient-brass">Every spark of interest.</span>
            </h1>
            <p className="mt-3 text-[14px] leading-relaxed text-paper/60">
              {admin
                ? 'Who is here right now, what they look at, where they come from — and which interest turns into investment.'
                : 'Who is on the site right now, which offerings draw attention, and which investors are ready for a call.'}
            </p>
          </div>
          <LiveOrb onClick={() => update({ tab: 'live' })} />
        </div>
      </motion.section>

      <div
        className={`sticky top-0 z-20 -mx-2 space-y-3 rounded-[28px] px-2 py-3 transition-all duration-300 ${
          stuck ? 'bg-cream/85 shadow-[0_18px_40px_-30px_color-mix(in_srgb,var(--color-ink-soft)_50%,transparent)] backdrop-blur-xl' : ''
        }`}
      >
        <Tabs value={tab} onChange={(t) => update({ tab: t === tabs[0].value ? undefined : t })} items={tabs} layoutId="analytics-tab" />
        {tab !== 'live' && <FilterBar admin={admin} />}
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        {tab === 'overview' && <OverviewTab params={params} />}
        {tab === 'live' && <LiveTab admin={admin} />}
        {tab === 'offerings' && <OfferingsTab params={params} />}
        {tab === 'investors' && <InvestorsTab params={params} />}
        {tab === 'audience' && <AudienceTab params={params} />}
        {tab === 'sources' && <SourcesTab params={params} />}
        {tab === 'sessions' && <SessionsTab key={JSON.stringify(params)} params={params} />}
      </motion.div>

      <p className="pb-2 text-center text-[11.5px] text-mute">
        Only visitors who allowed analytics are counted; staff are never counted. Approximate locations:{' '}
        <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
          IP Geolocation by DB-IP
        </a>
        .
      </p>
    </div>
  );
}
