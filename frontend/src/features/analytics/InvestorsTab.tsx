import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { BadgeCheck, Flame, Search, Sparkles, Users } from 'lucide-react';
import { useInvestorAnalytics } from '@/api/analytics';
import { EmptyRow, Table, Td, Th, Tr } from '@/components/ui/Table';
import { relativeTime } from '@/lib/format';
import type { AnalyticsParams } from '@/types/api';
import { duration } from './labels';
import { Avatar, Kpi, SignalPill } from './parts';

/**
 * Signed-in investors active in the period, warmest first: who to call, about which offering. The score weighs
 * offering views, calculator runs, opening the invest flow and time spent on offerings.
 */
export function InvestorsTab({ params }: { params: AnalyticsParams }) {
  const { data, isLoading } = useInvestorAnalytics(params);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((r) => !q || [r.name, r.email, r.phone, r.topPropertyName].some((v) => v?.toLowerCase().includes(q)));
  }, [data, query]);
  const count = (signal: string) => (data ?? []).filter((r) => r.signal === signal).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Active investors" value={data?.length ?? 0} icon={Users} index={0} dark />
        <Kpi label="Hot leads" value={count('HOT')} icon={Flame} index={1} />
        <Kpi label="Warming up" value={count('WARM')} icon={Sparkles} index={2} />
        <Kpi label="Already invested" value={(data ?? []).filter((r) => r.invested).length} icon={BadgeCheck} index={3} />
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mute" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, email, phone or offering"
          className="h-11 w-full rounded-full border border-ink/10 bg-paper/80 pr-4 pl-10 text-[13.5px] outline-none transition focus:border-brass focus:ring-4 focus:ring-brass/15"
        />
      </div>

      <Table minWidth={980}>
        <thead>
          <tr>
            <Th>Investor</Th>
            <Th>Interest</Th>
            <Th>Most viewed</Th>
            <Th className="text-right">Offering views</Th>
            <Th className="text-right">Invest clicks</Th>
            <Th className="text-right">Time on offerings</Th>
            <Th>Last seen</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={7}>Loading…</EmptyRow>
          ) : rows.length === 0 ? (
            <EmptyRow colSpan={7}>{query ? 'No investor matches that search.' : 'No signed-in investor activity in this period yet.'}</EmptyRow>
          ) : (
            rows.map((r, i) => (
              <Tr key={r.userId} className="cursor-pointer" onClick={() => navigate(`/manage/analytics/investors/${r.userId}`)}>
                <Td>
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(i, 12) * 0.03 }}
                    className="flex items-center gap-3"
                  >
                    <Avatar name={r.name} online={r.online} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-medium text-ink">
                        {r.name}
                        {r.invested && <BadgeCheck className="size-3.5 text-moss" aria-label="Has invested" />}
                      </div>
                      <div className="truncate text-[12px] text-mute">{[r.email, r.phone].filter(Boolean).join(' · ')}</div>
                    </div>
                  </motion.div>
                </Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <SignalPill signal={r.signal} />
                    <span className="text-[11px] text-mute tabular-nums">{r.score}</span>
                  </div>
                </Td>
                <Td>
                  {r.topPropertyName ? (
                    <div>
                      <div className="text-[13px] text-ink">{r.topPropertyName}</div>
                      <div className="text-[11.5px] text-mute">{r.topPropertyViews} times</div>
                    </div>
                  ) : (
                    <span className="text-mute">—</span>
                  )}
                </Td>
                <Td className="text-right font-display text-[16px] tabular-nums">{r.propertyViews}</Td>
                <Td className="text-right font-display text-[16px] tabular-nums">{r.investStarts}</Td>
                <Td className="text-right text-[13px] text-umber tabular-nums">{duration(r.propertySeconds)}</Td>
                <Td className="text-[13px] text-umber">
                  {r.online ? <span className="font-medium text-moss">Online now</span> : r.lastSeen ? relativeTime(r.lastSeen) : '—'}
                </Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
}
