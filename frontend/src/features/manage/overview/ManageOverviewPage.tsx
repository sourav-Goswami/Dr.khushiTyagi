import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowUpRight, ClipboardCheck, Inbox, Landmark, Plus, Timer, Users } from 'lucide-react';
import { useManagedProperties, useManagerOverview } from '@/api/manage';
import { useAuthStore } from '@/stores/authStore';
import { PageHeader } from '@/components/layout/PageHeader';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, Td, Th, Tr } from '@/components/ui/Table';
import { compactRupees, percent } from '@/lib/format';
import { cn } from '@/lib/cn';

export function ManageOverviewPage() {
  const user = useAuthStore((s) => s.user)!;
  const { data: q } = useManagerOverview();
  const { data: properties } = useManagedProperties();

  const queues = [
    { to: '/manage/subscriptions', label: 'Payments to verify', value: q?.paymentsToVerify, icon: ClipboardCheck, hot: true },
    { to: '/manage/investors', label: 'New investors this week', value: q?.newInvestors, icon: Users, hot: true },
    { to: '/manage/withdrawals', label: 'Withdrawals to pay', value: q?.withdrawalsToPay, icon: Landmark, hot: true },
    { to: '/manage/withdrawals', label: 'Early withdrawals to review', value: q?.earlyWithdrawalsToReview, icon: Landmark, hot: true },
    { to: '/manage/leads', label: 'New leads', value: q?.newLeads, icon: Inbox },
    { to: '/manage/subscriptions', label: 'Awaiting investor payment', value: q?.awaitingPayment, icon: Timer },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Investment desk"
        title={`Morning, ${user.fullName.split(' ')[0]}.`}
        subtitle="Everything that needs a human decision, in one place."
        actions={
          <Link to="/manage/properties/new">
            <Button icon={<Plus className="size-4" />}>New offering</Button>
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_2fr]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="grain relative overflow-hidden rounded-[32px] bg-ink p-8 text-paper"
        >
          <div className="absolute -right-20 -bottom-20 size-72 rounded-full bg-terra/30 blur-3xl" />
          <div className="relative z-10">
            <div className="text-[13px] text-paper/55">Capital raised to date</div>
            <div className="mt-3 font-display text-[44px] leading-none text-brass-light">
              <AnimatedNumber value={q?.capitalRaised ?? 0} format={compactRupees} />
            </div>
            <p className="mt-6 max-w-xs text-[13.5px] text-paper/55">Confirmed primary subscriptions across every SPV on the platform.</p>
          </div>
        </motion.div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {queues.map((item, i) => (
            <motion.div key={item.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link
                to={item.to}
                className={cn(
                  'group flex h-full flex-col justify-between rounded-[26px] p-5 ring-1 transition hover:-translate-y-1',
                  item.hot && (item.value ?? 0) > 0 ? 'bg-paper ring-terra/40' : 'bg-paper/70 ring-ink/[0.06]',
                )}
              >
                <div className="flex items-center justify-between">
                  <item.icon className="size-5 text-brass-deep" />
                  <ArrowUpRight className="size-4 text-mute transition group-hover:text-ink" />
                </div>
                <div className="mt-6">
                  <div className={cn('font-display text-[34px] leading-none', item.hot && (item.value ?? 0) > 0 && 'text-terra')}>{item.value ?? '–'}</div>
                  <div className="mt-1 text-[13px] text-mute">{item.label}</div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      <h2 className="mt-12 mb-5 font-display text-2xl">Offerings</h2>
      <Table>
        <thead>
          <tr>
            <Th>Asset</Th>
            <Th>Status</Th>
            <Th>Value</Th>
            <Th>Guaranteed · term</Th>
            <Th className="w-56">Subscribed</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {properties?.content.map((p) => (
            <Tr key={p.id}>
              <Td>
                <div className="flex items-center gap-3">
                  {p.coverImageUrl ? (
                    <img src={p.coverImageUrl} alt="" className="size-11 rounded-xl object-cover" />
                  ) : (
                    <div className="size-11 rounded-xl bg-sand" />
                  )}
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-[12px] text-mute">{p.locality}</div>
                  </div>
                </div>
              </Td>
              <Td>
                <StatusBadge status={p.status} />
              </Td>
              <Td className="font-display text-[16px]">{compactRupees(p.currentValuation)}</Td>
              <Td>
                {percent(p.promisedReturn)} · {p.termMonths} mo
              </Td>
              <Td>
                <ProgressBar value={p.fundedPercent} reserved={p.subscribedPercent} />
                <div className="mt-1 text-[11.5px] text-mute">
                  {percent(p.fundedPercent, 0)} allotted · {percent(p.subscribedPercent - p.fundedPercent, 0)} reserved
                </div>
              </Td>
              <Td className="text-right">
                <Link to={`/manage/properties/${p.id}`} className="text-[13px] font-medium text-brass-deep">
                  Manage →
                </Link>
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
