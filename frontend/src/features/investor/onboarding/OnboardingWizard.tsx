import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check } from 'lucide-react';
import { useCompleteOnboarding } from '@/api/investor';
import { Button } from '@/components/ui/Button';
import { toProblem } from '@/lib/http';
import { cn } from '@/lib/cn';
import { useMessages } from '@/i18n';
import type { InvestorProfile, OnboardingAnswers, PreviousInvestment } from '@/types/api';
import { BUDGETS, CITIES, INDIAN_STATES, latestAdultBirthDate, OTHER_MAX_LENGTH, PREVIOUS_INVESTMENTS, RESIDENCE } from './options';

type Step = 'mobile' | 'residence' | 'state' | 'dob' | 'cities' | 'priors' | 'budget';
type Draft = Partial<OnboardingAnswers> & { preferredCities: string[]; previousInvestments: PreviousInvestment[]; previousInvestmentsOther: string };

function initialDraft(profile?: InvestorProfile): Draft {
  return {
    mobile: profile?.mobile?.replace(/\D/g, '').slice(-10) ?? '',
    residenceStatus: profile?.residenceStatus,
    indianState: profile?.indianState,
    dateOfBirth: profile?.dateOfBirth,
    preferredCities: profile?.preferredCities ?? [],
    previousInvestments: profile?.previousInvestments ?? [],
    previousInvestmentsOther: profile?.previousInvestmentsOther ?? '',
    investmentBudget: profile?.investmentBudget,
  };
}

const stepsFor = (draft: Draft): Step[] => [
  'mobile',
  'residence',
  ...(draft.residenceStatus === 'NRI' ? [] : ['state' as const]),
  'dob',
  'cities',
  'priors',
  'budget',
];

/**
 * One question per screen, like the mittimoney.com onboarding: mobile, residence, state (residents only), date of
 * birth, cities, past investments and budget. Single-choice answers advance on their own. {@code startAtBudget}
 * opens straight on the budget question (investors whose earlier answer predates the current brackets).
 */
export function OnboardingWizard({
  profile,
  firstName,
  startAtBudget,
  onDone,
}: {
  profile?: InvestorProfile;
  firstName: string;
  startAtBudget?: boolean;
  onDone: () => void;
}) {
  const t = useMessages().onboarding;
  const save = useCompleteOnboarding();
  const [draft, setDraft] = useState<Draft>(() => initialDraft(profile));
  const [index, setIndex] = useState(() => (startAtBudget ? stepsFor(initialDraft(profile)).indexOf('budget') : 0));
  const [direction, setDirection] = useState(1);
  const [error, setError] = useState<string>();
  const advanceTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  const steps = stepsFor(draft);
  const pickedOther = draft.previousInvestments.includes('OTHER');
  const step = steps[Math.min(index, steps.length - 1)];
  const last = index >= steps.length - 1;
  const maxBirthDate = latestAdultBirthDate();

  const valid: Record<Step, boolean> = {
    mobile: /^[6-9]\d{9}$/.test(draft.mobile ?? ''),
    residence: !!draft.residenceStatus,
    state: !!draft.indianState && INDIAN_STATES.includes(draft.indianState),
    dob: !!draft.dateOfBirth && draft.dateOfBirth <= maxBirthDate,
    cities: draft.preferredCities.length > 0,
    priors: draft.previousInvestments.length > 0 && (!pickedOther || draft.previousInvestmentsOther.trim().length > 0),
    budget: !!draft.investmentBudget,
  };

  const set = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(undefined);
  };
  const go = (delta: number) => {
    setDirection(delta);
    setIndex((i) => Math.max(0, Math.min(steps.length - 1, i + delta)));
  };
  /** Single-choice answers move on by themselves after a beat, so the choice registers visually. */
  const chooseAndAdvance = (patch: Partial<Draft>) => {
    set(patch);
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => go(1), 280);
  };

  const submit = async () => {
    try {
      await save.mutateAsync({
        mobile: draft.mobile!,
        residenceStatus: draft.residenceStatus!,
        indianState: draft.residenceStatus === 'INDIAN' ? draft.indianState : undefined,
        dateOfBirth: draft.dateOfBirth!,
        preferredCities: draft.preferredCities,
        previousInvestments: draft.previousInvestments,
        previousInvestmentsOther: pickedOther ? draft.previousInvestmentsOther.trim() : undefined,
        investmentBudget: draft.investmentBudget!,
      });
      onDone();
    } catch (e) {
      setError(toProblem(e).detail);
    }
  };

  const next = () => {
    if (!valid[step]) return;
    if (last) void submit();
    else go(1);
  };

  const toggle = <T extends string>(list: T[], value: T, exclusive?: T): T[] => {
    if (list.includes(value)) return list.filter((v) => v !== value);
    if (exclusive && value === exclusive) return [value];
    return [...list.filter((v) => v !== exclusive), value];
  };

  return (
    <div
      className="mx-auto w-full max-w-xl"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') {
          e.preventDefault();
          next();
        }
      }}
    >
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between text-[12.5px] text-mute">
          {index > 0 ? (
            <button onClick={() => go(-1)} className="inline-flex items-center gap-1.5 hover:text-ink">
              <ArrowLeft className="size-4" /> {t.back}
            </button>
          ) : (
            <span>{t.intro}</span>
          )}
          <span className="shrink-0 pl-3">{t.step(index + 1, steps.length)}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-brass to-terra"
            animate={{ width: `${((index + 1) / steps.length) * 100}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 30 }}
          />
        </div>
      </div>

      <div className="relative min-h-[300px]">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {step === 'mobile' && (
              <Question title={t.mobileTitle} body={t.mobileBody(firstName)}>
                <div className="flex h-14 overflow-hidden rounded-2xl border border-ink/15 bg-paper focus-within:border-brass focus-within:ring-4 focus-within:ring-brass/15">
                  <span className="grid place-items-center border-r border-ink/10 bg-sand px-4 text-[15px] text-umber">+91</span>
                  <input
                    autoFocus
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    placeholder="98765 43210"
                    value={draft.mobile}
                    onChange={(e) => set({ mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    className="w-full bg-transparent px-4 text-[18px] tracking-wide text-ink outline-none"
                    aria-label={t.mobileTitle}
                  />
                </div>
                {draft.mobile && draft.mobile.length === 10 && !valid.mobile && <p className="mt-2 text-[12.5px] text-rust">{t.mobileInvalid}</p>}
              </Question>
            )}

            {step === 'residence' && (
              <Question title={t.residenceTitle}>
                <div className="space-y-3">
                  {RESIDENCE.map((r) => (
                    <OptionCard
                      key={r}
                      active={draft.residenceStatus === r}
                      title={t.residence[r].title}
                      body={t.residence[r].body}
                      onClick={() => chooseAndAdvance({ residenceStatus: r })}
                    />
                  ))}
                </div>
              </Question>
            )}

            {step === 'state' && (
              <Question title={t.stateTitle}>
                <select
                  autoFocus
                  value={draft.indianState ?? ''}
                  onChange={(e) => set({ indianState: e.target.value || undefined })}
                  className="h-14 w-full appearance-none rounded-2xl border border-ink/15 bg-paper px-4 text-[16px] text-ink outline-none focus:border-brass focus:ring-4 focus:ring-brass/15"
                  aria-label={t.stateTitle}
                >
                  <option value="">{t.statePlaceholder}</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Question>
            )}

            {step === 'dob' && (
              <Question title={t.dobTitle} body={t.dobBody}>
                <input
                  autoFocus
                  type="date"
                  max={maxBirthDate}
                  min="1920-01-01"
                  value={draft.dateOfBirth ?? ''}
                  onChange={(e) => set({ dateOfBirth: e.target.value || undefined })}
                  className="h-14 w-full rounded-2xl border border-ink/15 bg-paper px-4 text-[16px] text-ink outline-none focus:border-brass focus:ring-4 focus:ring-brass/15"
                  aria-label={t.dobTitle}
                />
                {draft.dateOfBirth && !valid.dob && <p className="mt-2 text-[12.5px] text-rust">{t.dobInvalid}</p>}
              </Question>
            )}

            {step === 'cities' && (
              <Question title={t.citiesTitle} body={t.citiesBody}>
                <Chips>
                  {CITIES.map((c) => (
                    <Chip key={c} active={draft.preferredCities.includes(c)} onClick={() => set({ preferredCities: toggle(draft.preferredCities, c) })}>
                      {t.cityNames[c] ?? c}
                    </Chip>
                  ))}
                </Chips>
              </Question>
            )}

            {step === 'priors' && (
              <Question title={t.priorsTitle} body={t.priorsBody}>
                <Chips>
                  {PREVIOUS_INVESTMENTS.map((p) => (
                    <Chip
                      key={p}
                      active={draft.previousInvestments.includes(p)}
                      onClick={() => set({ previousInvestments: toggle(draft.previousInvestments, p, 'NONE') })}
                    >
                      {t.priors[p]}
                    </Chip>
                  ))}
                </Chips>
                <AnimatePresence initial={false}>
                  {pickedOther && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <label className="mt-5 block">
                        <span className="mb-2 flex items-center gap-1 text-[13px] font-medium text-ink">
                          {t.otherLabel} <span className="text-rust">*</span>
                        </span>
                        <input
                          autoFocus
                          required
                          maxLength={OTHER_MAX_LENGTH}
                          value={draft.previousInvestmentsOther}
                          onChange={(e) => set({ previousInvestmentsOther: e.target.value })}
                          placeholder={t.otherPlaceholder}
                          aria-invalid={!draft.previousInvestmentsOther.trim()}
                          className={cn(
                            'h-12 w-full rounded-2xl border bg-paper px-4 text-[15px] text-ink outline-none transition focus:ring-4',
                            draft.previousInvestmentsOther.trim()
                              ? 'border-ink/15 focus:border-brass focus:ring-brass/15'
                              : 'border-brass/60 focus:border-brass focus:ring-brass/15',
                          )}
                        />
                      </label>
                      {!draft.previousInvestmentsOther.trim() && <p className="mt-1.5 text-[12px] text-mute">{t.otherRequired}</p>}
                    </motion.div>
                  )}
                </AnimatePresence>
              </Question>
            )}

            {step === 'budget' && (
              <Question title={startAtBudget ? t.budgetAgainTitle : t.budgetTitle} body={startAtBudget ? t.budgetAgainBody : undefined}>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {BUDGETS.map((b, i) => (
                    <motion.div key={b} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                      <OptionCard compact active={draft.investmentBudget === b} title={t.budget[b]} onClick={() => set({ investmentBudget: b })} />
                    </motion.div>
                  ))}
                </div>
              </Question>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {error && <p className="mt-4 text-[13px] text-rust">{error}</p>}
      <Button size="lg" className="mt-6 w-full" disabled={!valid[step]} loading={save.isPending} onClick={next}>
        {last ? t.finish : t.continue}
      </Button>
    </div>
  );
}

function Question({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-[26px] leading-tight text-ink md:text-[30px]">{title}</h2>
      {body && <p className="mt-2 text-[14.5px] text-mute">{body}</p>}
      <div className="mt-7">{children}</div>
    </div>
  );
}

function OptionCard({ active, title, body, compact, onClick }: { active: boolean; title: string; body?: string; compact?: boolean; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.985 }}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex w-full items-center gap-4 rounded-2xl text-left ring-1 transition-colors',
        compact ? 'px-4 py-3.5' : 'p-5',
        active ? 'bg-ink text-paper ring-ink' : 'bg-paper text-ink ring-ink/10 hover:ring-brass',
      )}
    >
      <span className="flex-1">
        <span className={cn('block font-semibold', compact ? 'text-[14.5px]' : 'text-[15.5px]')}>{title}</span>
        {body && <span className={cn('mt-0.5 block text-[13px]', active ? 'text-paper/60' : 'text-mute')}>{body}</span>}
      </span>
      <span className={cn('grid size-7 shrink-0 place-items-center rounded-full transition', active ? 'bg-brass text-ink' : 'ring-1 ring-ink/15')}>
        {active && <Check className="size-4" />}
      </span>
    </motion.button>
  );
}

function Chips({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2.5">{children}</div>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-medium ring-1 transition-colors',
        active ? 'bg-ink text-paper ring-ink' : 'bg-paper text-ink ring-ink/12 hover:ring-brass',
      )}
    >
      {active && <Check className="size-3.5 text-brass-light" />}
      {children}
    </motion.button>
  );
}
