import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, Building2, Coins, Landmark, Users } from 'lucide-react';
import { useAdminOverview, useAudit } from '@/api/admin';
import { PageHeader } from '@/components/layout/PageHeader';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Card, CardHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { compactRupees, relativeTime, rupees, titleCase } from '@/lib/format';
import { usePalette } from '@/site/useTheme';

export function AdminOverviewPage() {
  const { data, isLoading } = useAdminOverview();
  const { data: audit } = useAudit(0);
  const c = usePalette();
  if (isLoading || !data) return <Skeleton className="h-96" />;
  const { platform, queues, usersByRole, capitalRaisedByMonth } = data;

  const kpis = [
    { label: 'Assets on platform', value: platform.assetsUnderManagement, format: compactRupees, icon: Landmark },
    { label: 'Capital raised', value: queues.capitalRaised, format: compactRupees, icon: Coins },
    { label: 'Returns credited', value: platform.returnsCredited, format: compactRupees, icon: ArrowUpRight },
    { label: 'Live offerings', value: platform.liveProperties, format: (n: number) => Math.round(n).toString(), icon: Building2 },
  ];

  return (
    <>
      <PageHeader eyebrow="Administration" title="Platform at a glance" subtitle="Health of the book, the people on it, and everything that changed." />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <motion.div key={k.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <Card className={i === 0 ? 'grain bg-ink p-6 text-paper' : 'p-6'}>
              <k.icon className={i === 0 ? 'size-5 text-brass' : 'size-5 text-brass-deep'} />
              <div className="mt-6 font-display text-[30px] leading-none">
                <AnimatedNumber value={k.value} format={k.format} />
              </div>
              <div className={i === 0 ? 'mt-1 text-[13px] text-paper/55' : 'mt-1 text-[13px] text-mute'}>{k.label}</div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Capital raised" subtitle="Confirmed subscriptions by month" />
          <div className="h-72 px-3 pt-4 pb-4">
            <ResponsiveContainer>
              <AreaChart data={capitalRaisedByMonth}>
                <defs>
                  <linearGradient id="raised" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c.terra} stopOpacity={0.45} />
                    <stop offset="100%" stopColor={c.terra} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} stroke={c.mute} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke={c.mute} width={70} tickFormatter={(v: number) => compactRupees(v)} />
                <Tooltip
                  formatter={(v) => [rupees(Number(v)), 'Raised']}
                  contentStyle={{ borderRadius: 14, border: 'none', background: c.paper, color: c.ink }}
                />
                <Area type="monotone" dataKey="amount" stroke={c.terra} strokeWidth={2.5} fill="url(#raised)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader
            title="People"
            action={
              <Link to="/admin/users" className="text-[13px] font-medium text-brass-deep">
                Manage →
              </Link>
            }
          />
          <div className="space-y-3 p-6">
            {(['INVESTOR', 'MANAGER', 'ADMIN'] as const).map((role) => (
              <div key={role} className="flex items-center justify-between rounded-2xl bg-sand/60 px-4 py-3">
                <span className="flex items-center gap-2 text-[14px]">
                  <Users className="size-4 text-brass-deep" /> {titleCase(role)}s
                </span>
                <span className="font-display text-2xl">{usersByRole[role] ?? 0}</span>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-3 pt-2 text-[13px]">
              <div className="rounded-2xl p-3 ring-1 ring-ink/[0.06]">
                <div className="text-mute">New investors (7 days)</div>
                <div className="font-display text-xl">{queues.newInvestors}</div>
              </div>
              <div className="rounded-2xl p-3 ring-1 ring-ink/[0.06]">
                <div className="text-mute">Co-owners</div>
                <div className="font-display text-xl">{platform.investors}</div>
              </div>
            </div>
            {queues.earlyWithdrawalsForAdmin > 0 && (
              <Link to="/manage/withdrawals" className="flex items-center justify-between rounded-2xl bg-amber px-4 py-3 text-[13.5px] text-amber-ink">
                <span>Early withdrawals awaiting your approval</span>
                <span className="font-display text-xl">{queues.earlyWithdrawalsForAdmin}</span>
              </Link>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Recent activity"
          action={
            <Link to="/admin/audit" className="text-[13px] font-medium text-brass-deep">
              Full audit trail →
            </Link>
          }
        />
        <div className="divide-y divide-ink/[0.05] px-6 pt-2 pb-4">
          {audit?.content.slice(0, 8).map((e) => (
            <div key={e.id} className="flex items-center gap-4 py-3 text-[13.5px]">
              <span className="w-28 shrink-0 text-[12px] text-mute">{relativeTime(e.createdAt)}</span>
              <span className="font-medium">{titleCase(e.action)}</span>
              <span className="truncate text-mute">{e.detail}</span>
              <span className="ml-auto shrink-0 text-[12px] text-mute">{e.actorEmail}</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
