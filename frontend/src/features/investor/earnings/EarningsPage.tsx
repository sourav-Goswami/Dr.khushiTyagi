import { useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { BadgeCheck, Hourglass, Landmark, Sprout } from 'lucide-react';
import { toast } from 'sonner';
import { useCancelWithdrawal, useCompletedTerms, useEarnings, useMyWithdrawals, usePortfolio } from '@/api/investor';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { compactRupees, date, dateTime, percent, rupees } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/cn';
import { useMessages } from '@/i18n';
import type { Position } from '@/types/api';
import { EarningsChart } from './EarningsChart';
import { EarlyExitDialog } from './EarlyExitDialog';
import { EarningsWalletCard } from './LiveEarnings';
import { usePropertyNames } from '@/site/propertyNames';

export function EarningsPage() {
  const m = useMessages();
  const t = m.earnings;
  const tp = usePropertyNames();
  const { data: summary, isLoading } = useEarnings();
  const { data: portfolio } = usePortfolio();
  const { data: withdrawals } = useMyWithdrawals();
  const { data: completed } = useCompletedTerms();
  const cancel = useCancelWithdrawal();
  const [exiting, setExiting] = useState<Position | null>(null);
  const running = portfolio?.positions.filter((p) => p.investmentStatus !== 'CLOSED') ?? [];

  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />

      {isLoading || !summary ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-[32px] lg:col-span-2" />
          <Skeleton className="h-80 rounded-[32px]" />
        </div>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <EarningsWalletCard summary={summary} />
            </div>
            <Card className="flex flex-col p-7">
              <div className="text-[12px] text-mute">{t.balanceLabel}</div>
              <div className="mt-1 font-display text-[30px] leading-none text-ink">{rupees(summary.balance, true)}</div>
              <div className="mt-1 text-[12.5px] text-mute">{summary.balance > 0 ? t.balanceHint : t.noBalance}</div>
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-ink/[0.06] pt-5">
                <Total label={t.investedLabel} value={compactRupees(summary.invested)} />
                <Total label={t.growingLabel} value={rupees(summary.growing, true)} accent />
                <Total
                  label={t.nextMaturity}
                  value={
                    summary.nextMaturityOn && summary.nextMaturityAmount
                      ? t.nextMaturityValue(compactRupees(summary.nextMaturityAmount), date(summary.nextMaturityOn))
                      : '—'
                  }
                />
                <Total label={t.totalEarned} value={compactRupees(summary.totalEarned)} />
                {summary.withdrawalsInProgress > 0 && <Total label={t.processing} value={rupees(summary.withdrawalsInProgress, true)} />}
              </div>
              <div className="mt-6 rounded-2xl bg-sand/70 p-4">
                <div className="flex items-center gap-2 font-medium text-ink">
                  <Sprout className="size-4 text-moss" /> {t.howTitle}
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-umber">{t.howBody}</p>
              </div>
            </Card>
          </div>

          {running.length > 0 && (
            <div className="mt-8">
              <h2 className="font-display text-2xl text-ink">{t.investmentsTitle}</h2>
              <p className="mt-1 text-[13.5px] text-mute">{t.investmentsSub}</p>
              <div className="mt-5 grid gap-4 xl:grid-cols-2">
                {running.map((p, i) => (
                  <InvestmentCard key={p.holdingId} position={p} index={i} onExit={() => setExiting(p)} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 grid gap-5 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardHeader title={t.dailyTitle} subtitle={t.dailySub} />
              {summary.recentDays.length ? <EarningsChart summary={summary} /> : <div className="px-6 pb-10 text-[14px] text-mute">{t.dailyEmpty}</div>}
            </Card>

            <Card className="xl:col-span-2">
              <CardHeader title={t.historyTitle} />
              <div className="px-4 pb-4">
                {!withdrawals?.content.length && <div className="px-2 py-8 text-center text-[14px] text-mute">{t.historyEmpty}</div>}
                {withdrawals?.content.map((w, i) => (
                  <motion.div
                    key={w.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 8) * 0.04 }}
                    className="flex items-center gap-3 rounded-2xl px-2 py-3"
                  >
                    <div className="grid size-10 shrink-0 place-items-center rounded-full bg-sand text-brass-deep">
                      <Landmark className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-display text-[17px] text-ink">
                        {rupees(w.amount, true)}
                        {w.early && (
                          <span className="rounded-full bg-amber px-2 py-0.5 font-sans text-[10.5px] font-semibold text-amber-ink">{t.exitBadge}</span>
                        )}
                      </div>
                      <div className="truncate text-[12px] text-mute">
                        {w.propertyName ? `${tp(w.propertyName, w.propertyName)} · ` : ''}
                        {w.paymentReference ? t.utr(w.paymentReference) : (w.rejectionReason ?? dateTime(w.requestedAt))}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={w.status} />
                      {w.status === 'AWAITING_MANAGER' || w.status === 'AWAITING_ADMIN' || w.status === 'APPROVED' ? (
                        <button
                          className="text-[12px] font-medium text-rust hover:underline"
                          disabled={cancel.isPending}
                          onClick={() => cancel.mutate(w.id, { onSuccess: () => toast.success(t.cancelled), onError: (e) => toast.error(errorMessage(e)) })}
                        >
                          {t.cancelRequest}
                        </button>
                      ) : (
                        w.decidedAt && <span className="text-[11px] text-mute">{date(w.decidedAt)}</span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="mt-5">
            <CardHeader title={t.completedTitle} subtitle={t.completedSub} />
            <div className="px-4 pb-4">
              {!completed?.length && <div className="px-2 py-8 text-center text-[14px] text-mute">{t.completedEmpty}</div>}
              {completed?.map((c) => (
                <div key={c.id} className="flex items-center gap-4 rounded-2xl px-2 py-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-full bg-sage text-moss">
                    <BadgeCheck className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link to={`/properties/${c.propertySlug}`} className="font-medium text-ink hover:text-brass-deep">
                      {tp(c.propertySlug, c.propertyName)}
                    </Link>
                    <div className="text-[12px] text-mute">{t.completedLine(compactRupees(c.principal), rupees(c.returns, true))}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-lg text-moss">+{rupees(c.total, true)}</div>
                    <div className="text-[11.5px] text-mute">{t.maturedOn(date(c.maturedOn))}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {!portfolio?.positions.length && summary.balance === 0 && (
            <div className="mt-8 text-center">
              <Link to="/app/discover">
                <Button>{m.dashboard.browse}</Button>
              </Link>
            </div>
          )}
        </>
      )}

      <EarlyExitDialog position={exiting} onClose={() => setExiting(null)} />
    </>
  );
}

/** One running investment: what it was promised, how far through its term it is, and what it is worth now. */
function InvestmentCard({ position: p, index, onExit }: { position: Position; index: number; onExit: () => void }) {
  const t = useMessages().earnings;
  const tp = usePropertyNames();
  const start = new Date(p.termStartedOn).getTime();
  const end = new Date(p.maturesOn).getTime();
  const [now] = useState(Date.now);
  const progress = Math.min(1, Math.max(0, (now - start) / Math.max(1, end - start)));

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <Card className="overflow-hidden">
        <div className="flex gap-4 p-5">
          <img src={p.imageUrl} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <Link to={`/properties/${p.slug}`} className="truncate font-display text-xl text-ink hover:text-brass-deep">
                {tp(p.propertyId, p.name)}
              </Link>
              <span className="shrink-0 rounded-full bg-sage px-2.5 py-1 text-[12px] font-semibold text-moss">{percent(p.promisedReturn)}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Cell label={t.invested} value={compactRupees(p.costBasis)} />
              <Cell label={t.perDayLabel} value={p.dailyEarning > 0 ? `+${rupees(p.dailyEarning, true)}` : '—'} up />
              <Cell label={t.earnedSoFar} value={rupees(p.earned, true)} />
              <Cell label={t.valueNow} value={compactRupees(p.currentValue)} />
            </div>
          </div>
        </div>
        <div className="border-t border-ink/[0.06] px-5 py-4">
          <div className="flex items-center justify-between text-[12px] text-mute">
            <span>{date(p.termStartedOn)}</span>
            <span className="font-medium text-ink">{t.maturesOn(date(p.maturesOn))}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-brass to-moss"
              initial={{ width: 0 }}
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 + index * 0.06 }}
            />
          </div>
          <div className="mt-3 flex justify-end">
            {p.investmentStatus === 'EXITING' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-1 text-[12px] font-medium text-amber-ink">
                <Hourglass className="size-3.5" /> {t.exitInReview}
              </span>
            ) : (
              <Button size="sm" variant="outline" onClick={onExit}>
                {t.exitEarly}
              </Button>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function Cell({ label, value, up }: { label: string; value: string; up?: boolean }) {
  return (
    <div>
      <div className="text-[11px] text-mute">{label}</div>
      <div className={cn('mt-0.5 font-display text-[16px]', up ? 'text-moss' : 'text-ink')}>{value}</div>
    </div>
  );
}

function Total({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className="text-[11.5px] text-mute">{label}</div>
      <div className={cn('mt-0.5 font-display text-lg', accent ? 'text-moss' : 'text-ink')}>{value}</div>
    </div>
  );
}
