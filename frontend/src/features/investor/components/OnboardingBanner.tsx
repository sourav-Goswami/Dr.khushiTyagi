import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useOnboarding } from '@/api/investor';
import { Button } from '@/components/ui/Button';
import { useMessages } from '@/i18n';

/** Nudges investors to finish the short onboarding, or to answer the budget question again after it changed. */
export function OnboardingBanner() {
  const { data } = useOnboarding();
  const t = useMessages().onboardingBanner;
  if (!data) return null;
  const budgetMissing = data.completed && !data.investmentBudget;
  if (data.completed && !budgetMissing) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8 flex flex-col gap-4 rounded-[24px] bg-gradient-to-r from-brass/20 via-sand to-sand p-5 ring-1 ring-brass/30 md:flex-row md:items-center md:p-6"
    >
      <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-brass">
        <Sparkles className="size-6" strokeWidth={1.6} />
      </div>
      <div className="flex-1">
        <div className="font-display text-xl text-ink">{budgetMissing ? t.budgetTitle : t.title}</div>
        <p className="mt-0.5 text-[14px] text-umber">{budgetMissing ? t.budgetBody : t.body}</p>
      </div>
      <Link to="/app/onboarding">
        <Button iconRight={<ArrowRight className="size-4" />}>{budgetMissing ? t.budgetCta : t.cta}</Button>
      </Link>
    </motion.div>
  );
}
