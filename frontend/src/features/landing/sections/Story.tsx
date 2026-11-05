import { motion } from 'motion/react';
import { useSiteContent } from '@/api/public';
import { useLocalized } from '@/i18n';
import { useSection } from '@/site/useSite';
import { rich } from '@/lib/rich';

/** The timeline comes from the admin-edited site content. */
export function Story() {
  const t = useSection('story');
  const tx = useLocalized();
  const { data: site } = useSiteContent();
  const timeline = site?.story ?? [];
  return (
    <section id="story" className="bg-paper px-6 py-16 md:px-10 md:py-24">
      <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1fr_1.4fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <div className="eyebrow text-brass-deep">{rich(t.eyebrow)}</div>
          <h2 className="mt-4 font-display text-[clamp(32px,4vw,54px)] leading-[1] text-ink">
            {rich(t.titleBefore)}
            <em className="text-brass-deep">{rich(t.titleEm)}</em>
            {rich(t.titleAfter)}
          </h2>
          <p className="mt-6 max-w-md text-[16px] leading-relaxed text-mute">{rich(t.body)}</p>
        </div>
        <div className="relative">
          <div className="absolute top-2 bottom-2 left-[11px] w-px bg-ink/10" />
          {timeline.map((item, i) => (
            <motion.div
              key={`${item.year}-${i}`}
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.8, delay: i * 0.05 }}
              className="relative pb-14 pl-12 last:pb-0"
            >
              <motion.span
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.2 }}
                className="absolute top-1.5 left-0 grid size-6 place-items-center rounded-full bg-ink"
              >
                <span className="size-2 rounded-full bg-brass" />
              </motion.span>
              <div className="font-display text-[38px] leading-none text-brass/60">{item.year}</div>
              <h3 className="mt-3 font-display text-2xl text-ink">{rich(tx(item.title))}</h3>
              <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-mute">{rich(tx(item.body))}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
