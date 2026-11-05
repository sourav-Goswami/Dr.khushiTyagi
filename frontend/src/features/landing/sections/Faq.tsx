import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useSiteContent } from '@/api/public';
import { useLocalized } from '@/i18n';
import { useSection } from '@/site/useSite';
import { rich } from '@/lib/rich';

/** Questions and answers come from the admin-edited site content. */
export function Faq() {
  const t = useSection('faq');
  const tx = useLocalized();
  const { data: site } = useSiteContent();
  const faqs = site?.faq.map((item) => ({ q: tx(item.q), a: tx(item.a) })) ?? [];
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="bg-cream px-6 py-16 md:px-10 md:py-24">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <div className="eyebrow text-brass-deep">{rich(t.eyebrow)}</div>
          <h2 className="mt-4 font-display text-[clamp(32px,4vw,54px)] leading-[1] text-ink">{rich(t.title)}</h2>
        </div>
        <div className="divide-y divide-ink/10 border-y border-ink/10">
          {faqs.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={i}>
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-6 py-6 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="font-display text-[19px] text-ink md:text-[22px]">{rich(item.q, { links: false })}</span>
                  <span
                    className={cn(
                      'grid size-10 shrink-0 place-items-center rounded-full border transition-all duration-500',
                      isOpen ? 'rotate-45 border-ink bg-ink text-paper' : 'border-ink/15',
                    )}
                  >
                    <Plus className="size-4" />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="max-w-2xl pb-7 text-[15px] leading-relaxed text-mute">{rich(item.a, { block: true })}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
