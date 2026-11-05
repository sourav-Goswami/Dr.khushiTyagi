import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Sprout } from 'lucide-react';
import { useOnboarding } from '@/api/investor';
import { Button } from '@/components/ui/Button';
import { compactRupees, rupees } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useMessages } from '@/i18n';
import type { EarningsSummary } from '@/types/api';
import { accruedSince, useDayProgress } from './accrual';
import { WithdrawDialog } from './WithdrawDialog';

const paise = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Everything the investor has with us: balance + amount invested in running terms + their returns so far. */
function totalValue(summary: EarningsSummary): number {
  return summary.balance + summary.invested + summary.growing;
}

/**
 * The total value, ticking up in real time at the investor's daily rate. Rendered straight into the DOM on each
 * animation frame (no React re-render), with two extra sub-paisa digits so the movement is visible.
 */
export function LiveBalance({ summary, className }: { summary: EarningsSummary; className?: string }) {
  const whole = useRef<HTMLSpanElement>(null);
  const fine = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    const paint = () => {
      const value = Math.max(0, totalValue(summary) + accruedSince(summary));
      const hundredths = Math.floor(value * 10_000);
      if (whole.current) whole.current.textContent = `₹${paise.format(Math.floor(hundredths / 100) / 100)}`;
      if (fine.current) fine.current.textContent = String(hundredths % 100).padStart(2, '0');
    };
    const loop = () => {
      paint();
      frame = requestAnimationFrame(loop);
    };
    if (reduceMotion || summary.dailyRate === 0) {
      paint();
      timer = window.setInterval(paint, 1000);
    } else {
      loop();
    }
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [summary, reduceMotion]);

  return (
    <span className={cn('inline-flex items-baseline tabular-nums', className)}>
      <span ref={whole} />
      <span ref={fine} className="ml-0.5 text-[0.42em] text-brass-light/80" aria-hidden />
    </span>
  );
}

/** "+₹0.12" chips that drift up out of the balance, one per visible increment. */
function Sprouts({ summary }: { summary: EarningsSummary }) {
  const [items, setItems] = useState<{ id: number; amount: number }[]>([]);
  const reduceMotion = useReducedMotion();
  const perSecond = summary.dailyRate / 86_400;

  useEffect(() => {
    if (reduceMotion || perSecond <= 0) return;
    // Long enough that each chip shows at least a paisa; between 3 and 30 seconds.
    const intervalMs = Math.min(30_000, Math.max(3_000, Math.ceil(0.01 / perSecond) * 1000));
    let id = 0;
    const timer = window.setInterval(() => {
      const item = { id: ++id, amount: (perSecond * intervalMs) / 1000 };
      setItems((current) => [...current.slice(-2), item]);
      window.setTimeout(() => setItems((current) => current.filter((i) => i.id !== item.id)), 2200);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [perSecond, reduceMotion]);

  return (
    <div className="pointer-events-none absolute top-1/2 right-full mr-2 -translate-y-1/2" aria-hidden>
      <AnimatePresence>
        {items.map((item) => (
          <motion.span
            key={item.id}
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: -18, scale: 1 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 rounded-full bg-glow/15 px-2 py-0.5 text-[12px] font-medium whitespace-nowrap text-glow"
          >
            +₹{item.amount.toFixed(2)}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** The investor's money at a glance: live total value, today's progress towards the nightly credit, withdraw and reinvest. */
export function EarningsWalletCard({ summary, compact }: { summary: EarningsSummary; compact?: boolean }) {
  const t = useMessages().earnings;
  const { data: onboarding } = useOnboarding();
  const progress = useDayProgress(summary);
  const [withdrawing, setWithdrawing] = useState(false);
  const earning = summary.dailyRate > 0;
  const onboarded = !!onboarding?.completed;
  const canWithdraw = onboarded && summary.balance >= summary.minWithdrawal;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 }}
      className="grain relative flex h-full flex-col overflow-hidden rounded-[32px] bg-gradient-to-br from-[color-mix(in_srgb,var(--color-moss)_45%,var(--color-ink))] via-ink to-ink p-7 text-paper md:p-8"
    >
      <div className="absolute -bottom-28 -left-16 size-72 rounded-full bg-glow/10 blur-3xl" />
      <div className="relative z-10 flex items-center justify-between">
        <div className="text-[13px] text-paper/60">{t.totalValue}</div>
        {earning && (
          <span className="relative flex items-center gap-1.5 rounded-full bg-glow/12 px-2.5 py-1 text-[11.5px] font-medium text-glow">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-glow opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-glow" />
            </span>
            {t.live}
            <Sprouts summary={summary} />
          </span>
        )}
      </div>

      <div className="relative z-10 mt-3">
        <LiveBalance summary={summary} className={cn('font-display leading-none', compact ? 'text-[34px] md:text-[36px]' : 'text-[38px] md:text-[48px]')} />
      </div>
      <div className="relative z-10 mt-2 text-[12.5px] text-paper/50">
        <div>
          <span className="font-medium text-paper/80">{t.inBalance(rupees(summary.balance, true))}</span>
          {summary.invested > 0 && <span> · {t.growingPart(compactRupees(summary.invested), rupees(summary.growing, true))}</span>}
        </div>
        {earning && <div className="text-glow/80">{t.accruingPart(rupees(accruedSince(summary), true))}</div>}
      </div>

      {earning ? (
        <>
          <div className="relative z-10 mt-5 flex flex-wrap gap-2">
            <span className="rounded-full bg-paper/[0.08] px-3 py-1.5 text-[13px] font-medium text-brass-light">
              {t.perDay(rupees(summary.dailyRate, true))}
            </span>
            <span className="rounded-full bg-paper/[0.05] px-3 py-1.5 text-[13px] text-paper/60">{t.perHour(rupees(summary.dailyRate / 24, true))}</span>
          </div>
          {progress && (
            <div className="relative z-10 mt-5">
              <div className="h-1.5 overflow-hidden rounded-full bg-paper/10">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-brass to-glow"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress.fraction * 100}%` }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <div className="mt-2 text-[12px] text-paper/45">{progress.overdue ? t.creditingNow : t.nextCredit(progress.hoursLeft, progress.minutesLeft)}</div>
            </div>
          )}
        </>
      ) : (
        <div className="relative z-10 mt-5 flex items-center gap-2 text-[13px] text-paper/55">
          <Sprout className="size-4 text-brass" /> {t.notEarning}
        </div>
      )}

      <div className="relative z-10 mt-auto flex flex-wrap items-center gap-3 pt-7">
        <Button variant="brass" onClick={() => setWithdrawing(true)} disabled={!canWithdraw}>
          {t.withdraw}
        </Button>
        {summary.balance > 0 && (
          <Link to="/app/discover">
            <Button variant="light">{t.reinvest}</Button>
          </Link>
        )}
        {compact && (
          <Link to="/app/earnings" className="inline-flex items-center gap-1 text-[13px] font-medium text-paper/70 hover:text-paper">
            {t.viewEarnings} <ArrowUpRight className="size-3.5" />
          </Link>
        )}
        {!canWithdraw && (
          <span className="w-full text-[12px] text-paper/45">
            {!onboarded ? t.profileNeeded : summary.balance > 0 ? t.belowMinimum(rupees(summary.minWithdrawal)) : t.noBalance}
          </span>
        )}
      </div>

      <WithdrawDialog open={withdrawing} onClose={() => setWithdrawing(false)} summary={summary} />
    </motion.div>
  );
}
