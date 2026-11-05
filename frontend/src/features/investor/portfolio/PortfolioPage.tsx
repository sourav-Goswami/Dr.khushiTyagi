import { useState } from 'react';
import { Link } from 'react-router';
import { Wallet } from 'lucide-react';
import { useMyInvestments, useMyPayouts, usePortfolio } from '@/api/investor';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { compactRupees, date, number, percent, rupees } from '@/lib/format';
import { cn } from '@/lib/cn';
import { SubscriptionList } from '../components/SubscriptionList';
import { useMessages } from '@/i18n';
import { usePropertyNames } from '@/site/propertyNames';

type View = 'holdings' | 'subscriptions' | 'payouts';

export function PortfolioPage() {
  const t = useMessages().portfolio;
  const tp = usePropertyNames();
  const [view, setView] = useState<View>('holdings');
  const { data: portfolio, isLoading } = usePortfolio();
  const { data: investments } = useMyInvestments();
  const { data: payouts } = useMyPayouts();
  const pendingCount = investments?.content.filter((i) => i.status === 'PENDING_PAYMENT').length ?? 0;

  return (
    <>
      <PageHeader
        eyebrow={t.eyebrow}
        title={t.title}
        subtitle={t.subtitle}
        actions={
          portfolio && (
            <div className="flex gap-6 rounded-3xl bg-paper px-6 py-4 ring-1 ring-ink/[0.06]">
              <Mini label={t.invested} value={compactRupees(portfolio.invested)} />
              <Mini label={t.value} value={compactRupees(portfolio.currentValue)} />
              <Mini label={t.return} value={percent(portfolio.totalReturnPercent)} positive={portfolio.totalReturn >= 0} />
            </div>
          )
        }
      />
      <Tabs
        value={view}
        onChange={setView}
        layoutId="portfolio-tabs"
        items={[
          { value: 'holdings', label: t.tabHoldings },
          { value: 'subscriptions', label: t.tabSubscriptions, count: pendingCount },
          { value: 'payouts', label: t.tabPayouts },
        ]}
      />

      <div className="mt-8">
        {view === 'holdings' &&
          (isLoading ? (
            <Skeleton className="h-64" />
          ) : !portfolio?.positions.length ? (
            <EmptyState
              icon={<Wallet className="size-6" />}
              title={t.noHoldings}
              body={t.noHoldingsBody}
              action={
                <Link to="/app/discover">
                  <Button>{t.discover}</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {portfolio.positions.map((p) => (
                <Card key={p.propertyId} className="overflow-hidden">
                  <div className="grid gap-0 md:grid-cols-[240px_1fr]">
                    <img src={p.imageUrl} alt="" className="h-48 w-full object-cover md:h-full" />
                    <div className="p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <Link to={`/properties/${p.slug}`} className="font-display text-[21px] text-ink hover:text-brass-deep">
                            {tp(p.propertyId, p.name)}
                          </Link>
                          <div className="mt-1 text-[13px] text-mute">
                            {tp(p.propertyId, p.locality, 'locality')} · {t.promised(percent(p.promisedReturn))} · {t.maturesOn(date(p.maturesOn))}
                          </div>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>
                      <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4 2xl:grid-cols-7">
                        <Metric label={t.units} value={number(p.units)} sub={p.lockedUnits ? t.listed(p.lockedUnits) : undefined} />
                        <Metric label={t.ownership} value={percent(p.ownershipPercent, 2)} />
                        <Metric label={t.costBasis} value={compactRupees(p.costBasis)} />
                        <Metric label={t.unitValue} value={rupees(p.unitValue)} />
                        <Metric label={t.markedValue} value={compactRupees(p.currentValue)} />
                        <Metric
                          label={t.income}
                          value={compactRupees(p.earned + p.exitProceeds)}
                          sub={p.dailyEarning > 0 ? t.perDay(`+${rupees(p.dailyEarning, true)}`) : undefined}
                        />
                        <Metric
                          label={t.totalReturn}
                          value={`${p.totalReturn >= 0 ? '+' : ''}${compactRupees(p.totalReturn)}`}
                          tone={p.totalReturn >= 0 ? 'up' : 'down'}
                          sub={percent(p.totalReturnPercent)}
                        />
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ))}

        {view === 'subscriptions' && (
          <Card className="px-6 py-2">
            {investments?.content.length ? (
              <SubscriptionList investments={investments.content} />
            ) : (
              <div className="py-10 text-center text-mute">{t.noSubscriptions}</div>
            )}
          </Card>
        )}

        {view === 'payouts' && (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[14px]">
              <thead>
                <tr className="border-b border-ink/[0.06] text-left text-[12px] text-mute">
                  <th className="px-6 py-4 font-medium">{t.period}</th>
                  <th className="px-6 py-4 font-medium">{t.asset}</th>
                  <th className="px-6 py-4 font-medium">{t.units}</th>
                  <th className="px-6 py-4 font-medium">{t.perUnit}</th>
                  <th className="px-6 py-4 font-medium">{t.amount}</th>
                  <th className="px-6 py-4 font-medium">{t.status}</th>
                </tr>
              </thead>
              <tbody>
                {payouts?.content.map((p) => (
                  <tr key={p.id} className="border-b border-ink/[0.04] last:border-0">
                    <td className="px-6 py-4 font-medium">{p.periodLabel}</td>
                    <td className="px-6 py-4">{tp(p.propertyId, p.propertyName)}</td>
                    <td className="px-6 py-4">{number(p.units)}</td>
                    <td className="px-6 py-4">{rupees(p.perUnitAmount, true)}</td>
                    <td className="px-6 py-4 font-display text-[16px]">{rupees(p.amount, true)}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={p.status} />
                      {p.paidAt && <div className="mt-1 text-[11px] text-mute">{date(p.paidAt)}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!payouts?.content.length && <div className="py-10 text-center text-mute">{t.payoutsEmpty}</div>}
          </Card>
        )}
      </div>
    </>
  );
}

function Mini({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return (
    <div>
      <div className="text-[11px] text-mute">{label}</div>
      <div className={cn('font-display text-xl', positive === true && 'text-moss', positive === false && 'text-rust')}>{value}</div>
    </div>
  );
}

function Metric({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'up' | 'down' }) {
  return (
    <div>
      <div className="truncate text-[11.5px] text-mute">{label}</div>
      <div className={cn('mt-0.5 font-display text-[16.5px] whitespace-nowrap text-ink', tone === 'up' && 'text-moss', tone === 'down' && 'text-rust')}>
        {value}
      </div>
      {sub && <div className="text-[11.5px] text-mute">{sub}</div>}
    </div>
  );
}
