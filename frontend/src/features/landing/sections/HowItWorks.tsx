import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { Building2, Coins, KeyRound, Repeat2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useSection } from '@/site/useSite';
import { rich } from '@/lib/rich';

const STEP_ICONS = [Building2, KeyRound, Coins, Repeat2];

const GRID = 10;

/** Sticky storytelling: a building made of 100 units that fills as the steps progress. */
export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const t = useSection('how');
  const STEPS = t.steps.map((s, i) => ({ ...s, icon: STEP_ICONS[i] }));
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start center', 'end center'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStep(Math.min(STEPS.length - 1, Math.floor(v * STEPS.length))));

  const filled = [8, 38, 70, 100][step];
  const yours = new Set([44, 45, 54, 55]);

  return (
    <section id="how-it-works" className="grain relative bg-ink text-paper">
      <div className="mx-auto max-w-7xl px-6 pt-16 md:px-10 md:pt-24">
        <div className="eyebrow text-brass">{rich(t.eyebrow)}</div>
        <h2 className="mt-4 max-w-3xl font-display text-[clamp(32px,4vw,56px)] leading-[1]">
          {rich(t.titleStrong)}
          <span className="text-paper/40">{rich(t.titleMuted)}</span>
          {rich(t.titleEnd)}
        </h2>
      </div>

      <div ref={ref} className="mx-auto grid max-w-7xl gap-10 px-6 pb-16 md:px-10 lg:grid-cols-2 lg:pb-24">
        <div className="top-0 hidden h-screen items-center lg:sticky lg:flex">
          <div className="relative w-full max-w-[460px]">
            <div className="absolute -inset-10 rounded-full bg-brass/10 blur-3xl" />
            <div className="relative rounded-[36px] border border-paper/10 bg-paper/[0.03] p-8">
              <div className="mb-5 flex items-center justify-between text-[12px] text-paper/50">
                <span>{rich(t.spvUnits)}</span>
                <motion.span key={filled} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-display text-xl text-brass-light">
                  {rich(t.allotted(filled))}
                </motion.span>
              </div>
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${GRID}, minmax(0, 1fr))` }}>
                {Array.from({ length: GRID * GRID }).map((_, i) => {
                  const order = (GRID - 1 - Math.floor(i / GRID)) * GRID + (i % GRID);
                  const on = order < filled;
                  const mine = yours.has(i) && step >= 1;
                  return (
                    <motion.div
                      key={i}
                      className={cn(
                        'aspect-square rounded-[5px]',
                        mine
                          ? 'bg-terra ring-2 ring-paper/70 shadow-[0_0_22px_color-mix(in_srgb,var(--color-terra)_90%,transparent)]'
                          : on
                            ? 'bg-brass'
                            : 'bg-paper/[0.07]',
                      )}
                      animate={{ scale: on || mine ? 1 : 0.82, opacity: on || mine ? 1 : 0.6 }}
                      transition={{ duration: 0.45, delay: (order % 30) * 0.008 }}
                    />
                  );
                })}
              </div>
              <div className="mt-6 flex items-center gap-5 text-[12px] text-paper/55">
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-sm bg-terra" /> {rich(t.yourUnits)}
                </span>
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-sm bg-brass" /> {rich(t.coOwners)}
                </span>
              </div>
              {step >= 2 && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl bg-paper/[0.06] p-4 text-[13px]">
                  <div className="flex justify-between text-paper/60">
                    <span>{rich(t.exampleInvested)}</span>
                    <span>₹10,00,000</span>
                  </div>
                  <div className="mt-1.5 flex justify-between font-medium">
                    <span>{rich(t.exampleCredit)}</span>
                    <span className="text-brass-light">+₹547.94</span>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:py-[30vh]">
          {STEPS.map((s, i) => (
            <motion.div key={s.title} className="py-10 lg:min-h-[60vh]" animate={{ opacity: step === i ? 1 : 0.3 }} transition={{ duration: 0.5 }}>
              <div className="flex items-center gap-4">
                <div
                  className={cn(
                    'grid size-14 place-items-center rounded-2xl border transition-colors duration-500',
                    step === i ? 'border-brass bg-brass text-ink' : 'border-paper/15 text-paper/60',
                  )}
                >
                  <s.icon className="size-6" strokeWidth={1.6} />
                </div>
                <span className="font-display text-lg text-paper/40">0{i + 1}</span>
              </div>
              <h3 className="mt-6 font-display text-[30px] leading-tight md:text-[36px]">{rich(s.title)}</h3>
              <p className="mt-4 max-w-md text-[16px] leading-relaxed text-paper/65">{rich(s.body)}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
