import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowDownLeft, ArrowUpRight, Compass, TrendingUp } from 'lucide-react';
import { useActivity, useEarnings, useMyInvestments, usePortfolio } from '@/api/investor';
import { useProperties } from '@/api/public';
import { useAuthStore } from '@/stores/authStore';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { PropertyCard } from '@/features/properties/PropertyCard';
import { compactRupees, percent, relativeTime, rupees } from '@/lib/format';
import { useMessages, type Messages } from '@/i18n';
import { cn } from '@/lib/cn';
import { OnboardingBanner } from '../components/OnboardingBanner';
import { SubscriptionList } from '../components/SubscriptionList';
import { EarningsChart } from '../earnings/EarningsChart';
import { EarningsWalletCard } from '../earnings/LiveEarnings';
import { usePropertyNames } from '@/site/propertyNames';

function greeting(t: Messages['dashboard']) {
  const hour = new Date().getHours();
  return hour < 12 ? t.morning : hour < 17 ? t.afternoon : t.evening;
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user)!;
  const m = useMessages();
  const t = m.dashboard;
  const tp = usePropertyNames();
  const { data: portfolio, isLoading } = usePortfolio();
  const { data: activity } = useActivity();
  const { data: earnings } = useEarnings();
  const { data: investments } = useMyInvestments();
  const { data: open } = useProperties({ status: 'OPEN', size: 3 });
  const pending = investments?.content.filter((i) => i.status === 'PENDING_PAYMENT' || i.status === 'PAYMENT_SUBMITTED') ?? [];

  return (
    <>
      <OnboardingBanner />
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="eyebrow text-brass-deep">{greeting(t)}</div>
          <h1 className="mt-2 font-display text-[34px] leading-none text-ink md:text-[44px]">{t.title(user.fullName.split(' ')[0])}</h1>
        </div>
        <Link to="/app/discover">
          <Button variant="brass" icon={<Compass className="size-4" />}>
            {t.discover}
          </Button>
        </Link>
      </div>

      {isLoading || !portfolio ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-[32px] lg:col-span-2" />
          <Skeleton className="h-72 rounded-[32px]" />
        </div>
      ) : portfolio.positions.length === 0 ? (
        <EmptyState
          icon={<Compass className="size-6" />}
          title={t.emptyTitle}
          body={t.emptyBody}
          action={
            <Link to="/app/discover">
              <Button>{t.browse}</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grain relative overflow-hidden rounded-[32px] bg-ink p-7 text-paper md:p-9 lg:col-span-2"
            >
              <div className="absolute -top-24 -right-24 size-80 rounded-full bg-brass/25 blur-3xl" />
              <div className="relative z-10">
                <div className="text-[13px] text-paper/55">{t.portfolioValue}</div>
                <div className="mt-2 font-display text-[44px] leading-none md:text-[56px]">
                  <AnimatedNumber value={portfolio.currentValue} format={(n) => rupees(n)} />
                </div>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-glow/15 px-3 py-1.5 text-[13px] text-glow">
                  <TrendingUp className="size-4" />
                  {t.totalReturn(`${portfolio.totalReturn >= 0 ? '+' : ''}${compactRupees(portfolio.totalReturn)}`, percent(portfolio.totalReturnPercent))}
                </div>
                <div className="mt-10 grid grid-cols-2 gap-6 border-t border-paper/10 pt-6 md:grid-cols-4">
                  <HeroStat label={t.invested} value={compactRupees(portfolio.invested)} />
                  <HeroStat label={t.markedValue} value={compactRupees(portfolio.currentValue)} />
                  <HeroStat label={t.returnsEarned} value={compactRupees(portfolio.earned)} />
                  <HeroStat label={t.perDay} value={`+${rupees(portfolio.dailyEarning)}`} accent />
                </div>
              </div>
            </motion.div>

            {earnings ? <EarningsWalletCard summary={earnings} compact /> : <Skeleton className="h-full min-h-72 rounded-[32px]" />}
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title={t.rentalIncome} subtitle={t.rentalIncomeSub} />
              {earnings && <EarningsChart summary={earnings} layoutId="dashboard-earnings-range" />}
            </Card>

            <Card>
              <CardHeader
                title={t.activity}
                action={
                  <Link to="/app/activity" className="text-[13px] font-medium text-brass-deep">
                    {m.common.seeAll}
                  </Link>
                }
              />
              <div className="space-y-1 px-4 pt-3 pb-5">
                {activity?.slice(0, 6).map((a) => (
                  <div key={a.id ?? a.at} className="flex items-center gap-3 rounded-2xl px-2 py-2.5">
                    <div className={cn('grid size-9 place-items-center rounded-full', a.direction === 'IN' ? 'bg-sage text-moss' : 'bg-sand text-umber')}>
                      {a.direction === 'IN' ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-medium">{m.activityType[a.type]}</div>
                      <div className="truncate text-[12px] text-mute">
                        {(a.propertyName && tp(a.propertySlug, a.propertyName)) ?? (a.propertyCount ? m.activity.dailyDetail(a.propertyCount) : a.detail)} ·{' '}
                        {relativeTime(a.at)}
                      </div>
                    </div>
                    <div className={cn('text-[13.5px] font-medium', a.direction === 'IN' ? 'text-moss' : 'text-ink')}>
                      {a.direction === 'IN' ? '+' : '−'}
                      {compactRupees(a.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="mt-5">
            <CardHeader
              title={t.holdings}
              subtitle={t.holdingsSub}
              action={
                <Link to="/app/portfolio" className="text-[13px] font-medium text-brass-deep">
                  {t.portfolioLink}
                </Link>
              }
            />
            <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
              {portfolio.positions.map((p, i) => (
                <motion.div key={p.propertyId} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                  <Link
                    to={`/properties/${p.slug}`}
                    className="group block overflow-hidden rounded-3xl bg-sand/60 ring-1 ring-ink/[0.05] transition hover:ring-brass"
                  >
                    <div className="relative h-32 overflow-hidden">
                      <img src={p.imageUrl} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
                      <div className="absolute bottom-3 left-4 rounded-full bg-paper/90 px-2 py-0.5 text-[11px] font-semibold">
                        {t.owned(percent(p.ownershipPercent, 2))}
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="truncate font-medium">{tp(p.propertyId, p.name)}</div>
                      <div className="mt-3 flex items-end justify-between">
                        <div>
                          <div className="text-[11px] text-mute">{t.value}</div>
                          <div className="font-display text-lg">{compactRupees(p.currentValue)}</div>
                        </div>
                        <div className={cn('text-[13px] font-medium', p.totalReturn >= 0 ? 'text-moss' : 'text-rust')}>
                          {p.totalReturn >= 0 ? '+' : ''}
                          {percent(p.totalReturnPercent)}
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </Card>
        </>
      )}

      {pending.length > 0 && (
        <Card className="mt-5">
          <CardHeader title={t.inProgress} subtitle={t.inProgressSub} />
          <div className="px-6 pb-2">
            <SubscriptionList investments={pending} />
          </div>
        </Card>
      )}

      {open && open.content.length > 0 && (
        <div className="mt-12">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-display text-3xl text-ink">{t.openForSubscription}</h2>
            <Link to="/app/discover" className="text-[13px] font-medium text-brass-deep">
              {t.allOfferings}
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {open.content.map((p, i) => (
              <PropertyCard key={p.id} property={p} index={i} to={`/app/invest/${p.slug}`} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function HeroStat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className="text-[12px] text-paper/45">{label}</div>
      <div className={cn('mt-1 font-display text-2xl', accent && 'text-brass-light')}>{value}</div>
    </div>
  );
}
