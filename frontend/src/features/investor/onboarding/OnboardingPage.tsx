import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, BadgeCheck, Clock3, FileX2, Landmark, PencilLine } from 'lucide-react';
import { useOnboarding } from '@/api/investor';
import { LogoMark } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageLoader } from '@/components/ui/Spinner';
import { date } from '@/lib/format';
import { useAuthStore } from '@/stores/authStore';
import { useMessages } from '@/i18n';
import type { InvestorProfile } from '@/types/api';
import { OnboardingWizard } from './OnboardingWizard';

/** `?next=/app/invest/slug` returns the investor to where they were once they finish. */
export function OnboardingPage() {
  const { data: profile, isLoading } = useOnboarding();
  const user = useAuthStore((s) => s.user)!;
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'auto' | 'edit' | 'done'>('auto');
  if (isLoading || !profile) return <PageLoader />;

  const next = params.get('next')?.startsWith('/app') ? params.get('next')! : '/app/discover';
  const firstName = user.fullName.split(' ')[0];
  // Completed profiles from before the current budget brackets are asked that one question again.
  const budgetMissing = profile.completed && !profile.investmentBudget;
  const view = mode === 'done' ? 'done' : mode === 'edit' || !profile.completed || budgetMissing ? 'wizard' : 'summary';

  return (
    <div className="grid gap-10 pt-4 lg:min-h-[calc(100vh-8rem)] lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:pt-0">
      <Aside />
      <div>
        {view === 'wizard' && (
          <OnboardingWizard profile={profile} firstName={firstName} startAtBudget={budgetMissing && mode !== 'edit'} onDone={() => setMode('done')} />
        )}
        {view === 'done' && <Done next={next} />}
        {view === 'summary' && <Summary profile={profile} onEdit={() => setMode('edit')} />}
      </div>
    </div>
  );
}

function Aside() {
  const t = useMessages().onboarding;
  const icons = [Clock3, FileX2, Landmark];
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="grain relative hidden overflow-hidden rounded-[32px] bg-ink p-10 text-paper lg:block"
    >
      <div className="absolute -top-20 -right-20 size-72 rounded-full bg-brass/25 blur-3xl" />
      <div className="relative">
        <LogoMark className="h-10" />
        <div className="eyebrow mt-8 text-brass">{t.eyebrow}</div>
        <p className="mt-3 font-display text-[34px] leading-tight">{t.asideTitle}</p>
        <div className="mt-10 space-y-4">
          {t.points.map((text, i) => {
            const Icon = icons[i % icons.length];
            return (
              <motion.div
                key={text}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="flex items-center gap-3 text-[14.5px] text-paper/70"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-paper/[0.07] text-brass-light">
                  <Icon className="size-4" />
                </span>
                {text}
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

function Done({ next }: { next: string }) {
  const t = useMessages().onboarding;
  return (
    <div className="mx-auto max-w-xl text-center">
      <motion.div
        initial={{ scale: 0.4, opacity: 0, rotate: -20 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        className="mx-auto grid size-24 place-items-center rounded-full bg-moss text-paper shadow-[0_20px_60px_-15px_color-mix(in_srgb,var(--color-moss)_70%,transparent)]"
      >
        <BadgeCheck className="size-12" strokeWidth={1.6} />
      </motion.div>
      <motion.h2
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-8 font-display text-[34px] leading-tight text-ink"
      >
        {t.doneTitle}
      </motion.h2>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mt-3 text-mute">
        {t.doneBody}
      </motion.p>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-8">
        <Link to={next}>
          <Button size="lg" iconRight={<ArrowRight className="size-4" />}>
            {t.browse}
          </Button>
        </Link>
      </motion.div>
    </div>
  );
}

function Summary({ profile, onEdit }: { profile: InvestorProfile; onEdit: () => void }) {
  const t = useMessages().onboarding;
  const rows: [string, string | undefined][] = [
    [t.labels.mobile, profile.mobile],
    [t.labels.residence, profile.residenceStatus && t.residence[profile.residenceStatus].title],
    ...(profile.residenceStatus === 'INDIAN' ? [[t.labels.state, profile.indianState] as [string, string | undefined]] : []),
    [t.labels.dob, date(profile.dateOfBirth)],
    [t.labels.cities, profile.preferredCities.map((c) => t.cityNames[c] ?? c).join(', ')],
    [
      t.labels.priors,
      profile.previousInvestments
        .map((p) => (p === 'OTHER' && profile.previousInvestmentsOther ? `${t.priors.OTHER}: ${profile.previousInvestmentsOther}` : t.priors[p]))
        .join(', '),
    ],
    [t.labels.budget, profile.investmentBudget && t.budget[profile.investmentBudget]],
  ];
  return (
    <Card className="mx-auto max-w-xl p-7 md:p-9">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-moss">
            <BadgeCheck className="size-5" />
            <span className="text-[13px] font-medium">{t.completedOn(date(profile.completedAt))}</span>
          </div>
          <h2 className="mt-2 font-display text-[26px] text-ink">{t.summaryTitle}</h2>
        </div>
        <Button variant="outline" size="sm" icon={<PencilLine className="size-4" />} onClick={onEdit}>
          {t.edit}
        </Button>
      </div>
      <dl className="mt-6 divide-y divide-ink/[0.06]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3.5 text-[14px]">
            <dt className="text-mute">{label}</dt>
            <dd className="text-right font-medium text-ink">{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
