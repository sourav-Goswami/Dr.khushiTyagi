import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Building2, Check, CreditCard, Landmark, Minus, Plus, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { useProperty } from '@/api/public';
import { useEarnings, useOnboarding, usePaymentOptions, useSubmitPaymentReference, useSubscribe, useVerifyGatewayPayment } from '@/api/investor';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { PageLoader } from '@/components/ui/Spinner';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { compactRupees, number, percent, rupees } from '@/lib/format';
import { errorMessage, toProblem } from '@/lib/http';
import { payWithRazorpay } from '@/lib/razorpay';
import { cn } from '@/lib/cn';
import { BankDetails } from '../components/BankDetails';
import type { Investment, PaymentMethod, PropertySummary } from '@/types/api';
import { useMessages } from '@/i18n';

type Step = 'units' | 'payment' | 'transfer' | 'done';

const STEP_ORDER: Step[] = ['units', 'payment', 'transfer', 'done'];

/** The + / − buttons and the slider move in blocks of this many units. */
const UNIT_STEP = 5;

export function InvestPage() {
  const { slug = '' } = useParams();
  const { data: detail, isLoading } = useProperty(slug);
  const { data: onboarding } = useOnboarding();
  const t = useMessages().invest;

  if (isLoading || !detail || !onboarding) return <PageLoader />;
  const property = detail.summary;

  return (
    <>
      <Link to="/app/discover" className="mb-6 inline-flex items-center gap-2 text-[13px] text-mute hover:text-ink">
        <ArrowLeft className="size-4" /> {t.back}
      </Link>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div>
          <PropertyBanner property={property} />
          <div className="mt-6">
            {!onboarding.completed ? (
              <ProfileGate slug={slug} />
            ) : property.status !== 'OPEN' ? (
              <ClosedNotice property={property} />
            ) : (
              <InvestFlow property={property} />
            )}
          </div>
        </div>
        <FactsPanel property={property} />
      </div>
    </>
  );
}

function PropertyBanner({ property: p }: { property: PropertySummary }) {
  const t = useMessages().invest;
  return (
    <div className="grain relative h-56 overflow-hidden rounded-[32px] md:h-64">
      <img src={p.coverImageUrl} alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
      <div className="absolute right-7 bottom-6 left-7 z-10 flex flex-wrap items-end justify-between gap-4 text-paper">
        <div>
          <div className="text-[13px] text-paper/70">
            {p.locality}, {p.city}
          </div>
          <h1 className="mt-1 font-display text-[34px] leading-none md:text-[44px]">{p.name}</h1>
        </div>
        <Link to={`/properties/${p.slug}`} className="rounded-full bg-paper/15 px-4 py-2 text-[13px] backdrop-blur hover:bg-paper/25">
          {t.fullDetails}
        </Link>
      </div>
    </div>
  );
}

function FactsPanel({ property: p }: { property: PropertySummary }) {
  const m = useMessages();
  const t = m.invest;
  return (
    <Card className="h-fit p-6 xl:sticky xl:top-8">
      <div className="grid grid-cols-2 gap-4">
        <Fact label={t.unitPrice} value={rupees(p.unitPrice)} />
        <Fact label={t.minimum} value={m.common.units(p.minUnits)} />
        <Fact label={t.promisedReturn} value={percent(p.promisedReturn)} />
        <Fact label={t.term} value={m.common.months(p.termMonths)} />
        <Fact label={t.hold} value={m.common.yearsShort(p.holdingPeriodYears)} />
        <Fact label={t.unitsLeft} value={number(p.unitsAvailable)} />
      </div>
      <div className="mt-6">
        <div className="mb-2 flex justify-between text-[12.5px] text-mute">
          <span>{t.subscribed(Math.round(p.subscribedPercent))}</span>
          <span>{compactRupees(p.assetValue)}</span>
        </div>
        <ProgressBar value={p.fundedPercent} reserved={p.subscribedPercent} />
      </div>
      <div className="mt-6 flex gap-3 rounded-2xl bg-sand/70 p-4 text-[12.5px] leading-relaxed text-umber">
        <ShieldCheck className="size-5 shrink-0 text-moss" />
        {t.escrowNote}
      </div>
    </Card>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11.5px] text-mute">{label}</div>
      <div className="font-display text-xl text-ink">{value}</div>
    </div>
  );
}

/** Sends investors through the one-minute onboarding and brings them straight back to this offering. */
function ProfileGate({ slug }: { slug: string }) {
  const t = useMessages().invest;
  return (
    <Card className="p-8 text-center">
      <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-sand text-brass-deep">
        <Sparkles className="size-8" strokeWidth={1.5} />
      </div>
      <h2 className="mt-5 font-display text-3xl">{t.profileTitle}</h2>
      <p className="mx-auto mt-3 max-w-md text-mute">{t.profileBody}</p>
      <Link to={`/app/onboarding?next=${encodeURIComponent(`/app/invest/${slug}`)}`} className="mt-6 inline-block">
        <Button iconRight={<ArrowRight className="size-4" />}>{t.completeProfile}</Button>
      </Link>
    </Card>
  );
}

function ClosedNotice({ property: p }: { property: PropertySummary }) {
  const t = useMessages().invest;
  return (
    <Card className="p-8 text-center">
      <Building2 className="mx-auto size-10 text-brass-deep" strokeWidth={1.4} />
      <h2 className="mt-4 font-display text-3xl">
        {p.status === 'COMING_SOON' ? t.comingSoonTitle : p.status === 'FULLY_FUNDED' ? t.fullyFundedTitle : t.closedTitle}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-mute">
        {p.status === 'FULLY_FUNDED' ? t.fullyFundedBody : p.status === 'COMING_SOON' ? t.comingSoonBody : t.exitedBody}
      </p>
      {p.status === 'FULLY_FUNDED' && (
        <Link to="/app/discover" className="mt-6 inline-block">
          <Button iconRight={<ArrowRight className="size-4" />}>{t.seeOpenOfferings}</Button>
        </Link>
      )}
    </Card>
  );
}

function StepIndicator({ step }: { step: Step }) {
  const t = useMessages().invest;
  const STEPS = STEP_ORDER.map((key) => ({
    key,
    label: { units: t.stepUnits, payment: t.stepPayment, transfer: t.stepTransfer, done: t.stepOwned }[key],
  }));
  const index = STEPS.findIndex((s) => s.key === step);
  return (
    <div className="mb-8 flex items-center gap-2">
      {STEPS.map((s, i) => (
        <div key={s.key} className="flex flex-1 items-center gap-2">
          <div
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold transition-colors duration-500',
              i < index ? 'bg-moss text-paper' : i === index ? 'bg-ink text-paper' : 'bg-ink/[0.07] text-mute',
            )}
          >
            {i < index ? <Check className="size-4" /> : i + 1}
          </div>
          <span className={cn('hidden text-[13px] font-medium sm:inline', i === index ? 'text-ink' : 'text-mute')}>{s.label}</span>
          {i < STEPS.length - 1 && (
            <div className="h-px flex-1 bg-ink/10">
              <motion.div className="h-px bg-moss" animate={{ width: i < index ? '100%' : '0%' }} transition={{ duration: 0.6 }} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function InvestFlow({ property }: { property: PropertySummary }) {
  const minimum = Math.min(property.minUnits, property.unitsAvailable);
  const [step, setStep] = useState<Step>('units');
  const [units, setUnits] = useState(minimum);
  const [investment, setInvestment] = useState<Investment>();

  return (
    <Card className="p-6 md:p-9">
      <StepIndicator step={step} />
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35 }}>
          {step === 'units' && <UnitsStep property={property} units={units} minimum={minimum} onChange={setUnits} onNext={() => setStep('payment')} />}
          {step === 'payment' && (
            <PaymentStep
              property={property}
              units={units}
              onBack={() => setStep('units')}
              onCreated={(created, paidOnline) => {
                setInvestment(created);
                setStep(paidOnline ? 'done' : 'transfer');
              }}
            />
          )}
          {step === 'transfer' && investment && (
            <TransferStep
              investment={investment}
              onDone={(updated) => {
                setInvestment(updated);
                setStep('done');
              }}
            />
          )}
          {step === 'done' && investment && <DoneStep property={property} investment={investment} />}
        </motion.div>
      </AnimatePresence>
    </Card>
  );
}

function UnitsStep({
  property: p,
  units,
  minimum,
  onChange,
  onNext,
}: {
  property: PropertySummary;
  units: number;
  minimum: number;
  onChange: (n: number) => void;
  onNext: () => void;
}) {
  const max = p.unitsAvailable;
  const clamp = (n: number) => Math.min(max, Math.max(minimum, Math.round(n) || minimum));
  const t = useMessages().invest;
  const amount = units * p.unitPrice;
  const ownership = (units / p.totalUnits) * 100;
  // Same rule as the nightly credit: amount × promised return ÷ 365, truncated to paise.
  const dailyReturn = Math.floor((amount * p.promisedReturn) / 365) / 100;
  const atMaturity = amount * (1 + (p.promisedReturn / 100) * (p.termMonths / 12));
  const step = UNIT_STEP;

  return (
    <div>
      <h2 className="font-display text-[26px] text-ink">{t.unitsTitle}</h2>
      <p className="mt-2 text-mute">{t.unitsSubtitle(rupees(p.unitPrice), p.minUnits)}</p>

      <div className="mt-8 flex items-center justify-center gap-5">
        <button
          onClick={() => onChange(clamp(units - step))}
          className="grid size-14 place-items-center rounded-full border border-ink/15 transition hover:border-ink hover:bg-ink hover:text-paper"
          aria-label={t.fewer}
        >
          <Minus className="size-5" />
        </button>
        <div className="text-center">
          <input
            type="number"
            value={units}
            min={minimum}
            max={max}
            onChange={(e) => onChange(clamp(Number(e.target.value)))}
            className="w-36 bg-transparent text-center font-display text-[56px] leading-none text-ink outline-none"
            aria-label={t.unitsWord}
          />
          <div className="text-[13px] text-mute">{t.unitsWord}</div>
        </div>
        <button
          onClick={() => onChange(clamp(units + step))}
          className="grid size-14 place-items-center rounded-full border border-ink/15 transition hover:border-ink hover:bg-ink hover:text-paper"
          aria-label={t.more}
        >
          <Plus className="size-5" />
        </button>
      </div>
      <input
        type="range"
        min={minimum}
        max={Math.min(max, minimum + UNIT_STEP * 40)}
        step={UNIT_STEP}
        value={units}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        className="mt-8 w-full"
        aria-label={t.unitsWord}
      />

      <div className="mt-8 grid gap-3 sm:grid-cols-4">
        <Outcome label={t.youPay} value={rupees(amount)} strong />
        <Outcome label={t.youOwn} value={percent(ownership, ownership < 1 ? 3 : 2)} />
        <Outcome label={t.estDaily} value={dailyReturn > 0 ? rupees(dailyReturn, true) : '—'} />
        <Outcome label={t.atMaturity} value={compactRupees(atMaturity)} />
      </div>
      <p className="mt-3 text-[11.5px] text-mute">{t.disclaimer}</p>

      <div className="mt-8 flex justify-end">
        <Button size="lg" onClick={onNext} iconRight={<ArrowRight className="size-4" />}>
          {t.continue}
        </Button>
      </div>
    </div>
  );
}

function Outcome({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn('rounded-2xl p-4', strong ? 'bg-ink text-paper' : 'bg-sand/70')}>
      <div className={cn('text-[11.5px]', strong ? 'text-paper/55' : 'text-mute')}>{label}</div>
      <motion.div
        key={value}
        initial={{ opacity: 0.4, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn('mt-1 font-display text-[20px] leading-none whitespace-nowrap xl:text-[22px]', strong && 'text-brass-light')}
      >
        {value}
      </motion.div>
    </div>
  );
}

function PaymentStep({
  property,
  units,
  onBack,
  onCreated,
}: {
  property: PropertySummary;
  units: number;
  onBack: () => void;
  onCreated: (investment: Investment, paidOnline: boolean) => void;
}) {
  const messages = useMessages();
  const t = messages.invest;
  const amount = units * property.unitPrice;
  const { data: options } = usePaymentOptions();
  const onlineMax = options?.online.maxAmount ?? 0;
  const onlineAllowed = !!options?.online.enabled && amount <= onlineMax;
  const { data: earnings } = useEarnings();
  const balance = earnings?.balance ?? 0;
  const balanceCovers = balance >= amount;
  const [chosen, setMethod] = useState<PaymentMethod>();
  // Reinvesting matured money is the natural default when the balance covers the ticket.
  const method: PaymentMethod = chosen ?? (balanceCovers ? 'BALANCE' : 'BANK_TRANSFER');
  const [agreed, setAgreed] = useState(false);
  const subscribe = useSubscribe();
  const verify = useVerifyGatewayPayment();
  const navigate = useNavigate();

  const confirm = async () => {
    try {
      const result = await subscribe.mutateAsync({ propertyId: property.id, units, paymentMethod: method });
      if (method === 'BALANCE') {
        onCreated(result.investment, true);
        return;
      }
      if (method === 'BANK_TRANSFER' || !result.checkout) {
        onCreated(result.investment, false);
        return;
      }
      try {
        const paid = await payWithRazorpay(result.checkout, t.gatewayDescription(units, property.name));
        const confirmed = await verify.mutateAsync({
          id: result.investment.id,
          razorpayOrderId: paid.razorpay_order_id,
          razorpayPaymentId: paid.razorpay_payment_id,
          razorpaySignature: paid.razorpay_signature,
        });
        onCreated(confirmed, true);
      } catch (paymentError) {
        toast.error(paymentError instanceof Error ? paymentError.message : errorMessage(paymentError), {
          description: t.heldFor48h,
        });
        navigate('/app/portfolio');
      }
    } catch (error) {
      toast.error(toProblem(error).detail);
    }
  };

  return (
    <div>
      <h2 className="font-display text-3xl text-ink">{t.paymentTitle}</h2>
      <p className="mt-2 text-mute">
        {messages.common.units(units)} · <span className="font-medium text-ink">{rupees(amount)}</span>
      </p>
      <div className={cn('mt-8 grid gap-3', balance > 0 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
        {balance > 0 && (
          <MethodCard
            active={method === 'BALANCE'}
            onClick={() => balanceCovers && setMethod('BALANCE')}
            disabled={!balanceCovers}
            icon={<Wallet className="size-5" />}
            title={t.balanceTitle}
            body={balanceCovers ? t.balanceBody(compactRupees(balance)) : t.balanceShort(compactRupees(balance))}
            tag={balanceCovers ? t.instant : undefined}
          />
        )}
        <MethodCard
          active={method === 'BANK_TRANSFER'}
          onClick={() => setMethod('BANK_TRANSFER')}
          icon={<Landmark className="size-5" />}
          title={t.bankTitle}
          body={t.bankBody}
          tag={balance > 0 ? undefined : t.recommended}
        />
        <MethodCard
          active={method === 'RAZORPAY'}
          onClick={() => onlineAllowed && setMethod('RAZORPAY')}
          disabled={!onlineAllowed}
          icon={<CreditCard className="size-5" />}
          title={t.onlineTitle}
          body={!options?.online.enabled ? t.onlineUnavailable : onlineAllowed ? t.onlineBody : t.onlineLimit(compactRupees(onlineMax))}
          tag={options?.online.enabled ? t.instant : undefined}
        />
      </div>
      <label className="mt-8 flex cursor-pointer items-start gap-3 rounded-2xl bg-sand/60 p-4 text-[13.5px] leading-relaxed text-umber">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 size-4 accent-[var(--color-ink)]" />
        {t.agreement}
      </label>
      <div className="mt-8 flex justify-between">
        <Button variant="ghost" onClick={onBack} icon={<ArrowLeft className="size-4" />}>
          {messages.common.back}
        </Button>
        <Button size="lg" disabled={!agreed} loading={subscribe.isPending || verify.isPending} onClick={confirm} iconRight={<ArrowRight className="size-4" />}>
          {method === 'BANK_TRANSFER' ? t.reserve : t.pay(compactRupees(amount))}
        </Button>
      </div>
    </div>
  );
}

function MethodCard({
  active,
  onClick,
  icon,
  title,
  body,
  tag,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  body: string;
  tag?: string;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'relative rounded-3xl border-2 p-5 text-left transition-all duration-300',
        active ? 'border-ink bg-ink text-paper shadow-xl' : 'border-ink/10 hover:border-ink/30',
        disabled && 'cursor-not-allowed opacity-50 hover:border-ink/10',
      )}
    >
      <div className="flex items-center justify-between">
        <div className={cn('grid size-10 place-items-center rounded-xl', active ? 'bg-brass text-ink' : 'bg-sand text-ink')}>{icon}</div>
        {tag && (
          <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', active ? 'bg-paper/15 text-brass-light' : 'bg-brass/15 text-brass-deep')}>
            {tag}
          </span>
        )}
      </div>
      <div className="mt-4 font-display text-xl">{title}</div>
      <p className={cn('mt-1 text-[13px] leading-relaxed', active ? 'text-paper/65' : 'text-mute')}>{body}</p>
    </button>
  );
}

function TransferStep({ investment, onDone }: { investment: Investment; onDone: (investment: Investment) => void }) {
  const [utr, setUtr] = useState('');
  const [error, setError] = useState<string>();
  const submit = useSubmitPaymentReference();
  const messages = useMessages();
  const t = messages.invest;

  return (
    <div>
      <h2 className="font-display text-3xl text-ink">{t.transferTitle}</h2>
      <p className="mt-2 text-mute">
        {t.transferBodyBefore}
        <span className="font-medium text-ink">{investment.reference}</span>
        {t.transferBodyAfter}
      </p>
      <div className="mt-6">
        <BankDetails amount={investment.amount} reference={investment.reference} />
      </div>
      <Input
        className="mt-6"
        label={messages.payDialog.utrLabel}
        placeholder={messages.payDialog.utrPlaceholder}
        value={utr}
        onChange={(e) => {
          setUtr(e.target.value);
          setError(undefined);
        }}
        error={error}
      />
      <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row">
        <Link to="/app/portfolio">
          <Button variant="ghost" className="w-full">
            {t.payLater}
          </Button>
        </Link>
        <Button
          size="lg"
          disabled={utr.trim().length < 6}
          loading={submit.isPending}
          onClick={async () => {
            try {
              onDone(await submit.mutateAsync({ id: investment.id, paymentReference: utr.trim() }));
            } catch (e) {
              const problem = toProblem(e);
              setError(problem.errors?.paymentReference ?? problem.detail);
            }
          }}
        >
          {messages.payDialog.submit}
        </Button>
      </div>
    </div>
  );
}

function DoneStep({ property, investment }: { property: PropertySummary; investment: Investment }) {
  const t = useMessages().invest;
  const confirmed = investment.status === 'CONFIRMED';
  const share = (investment.units / property.totalUnits) * 100;
  return (
    <div className="relative overflow-hidden py-6 text-center">
      {Array.from({ length: 18 }).map((_, i) => (
        <motion.span
          key={i}
          className="absolute top-1/3 left-1/2 size-2 rounded-full"
          style={{ background: ['var(--color-brass)', 'var(--color-terra)', 'var(--color-moss)', 'var(--color-ink)'][i % 4] }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: Math.cos((i / 18) * Math.PI * 2) * 220, y: Math.sin((i / 18) * Math.PI * 2) * 140, opacity: 0, scale: 0.4 }}
          transition={{ duration: 1.4, ease: 'easeOut', delay: 0.3 }}
        />
      ))}
      <motion.div
        initial={{ scale: 0, rotate: -40 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 14 }}
        className="mx-auto grid size-24 place-items-center rounded-full bg-moss text-paper shadow-[0_20px_60px_-10px_color-mix(in_srgb,var(--color-moss)_60%,transparent)]"
      >
        <Check className="size-12" strokeWidth={2.5} />
      </motion.div>
      <h2 className="mt-8 font-display text-4xl text-ink">{confirmed ? t.confirmedTitle : t.notedTitle}</h2>
      <p className="mx-auto mt-3 max-w-md text-mute">
        {confirmed
          ? t.confirmedBody(investment.units, percent(share, share < 1 ? 3 : 2), property.name)
          : t.notedBody(investment.units, property.name, rupees(investment.amount))}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/app">
          <Button>{t.goDashboard}</Button>
        </Link>
        <Link to="/app/portfolio">
          <Button variant="outline">{t.viewPortfolio}</Button>
        </Link>
      </div>
    </div>
  );
}
