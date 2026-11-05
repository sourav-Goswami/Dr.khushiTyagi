import { useMemo, useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useSection } from '@/site/useSite';
import { rich, richWords } from '@/lib/rich';

function Word({ word, progress, range }: { word: ReactNode; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <motion.span style={{ opacity }} className="mr-[0.25em] inline-block">
      {word}
    </motion.span>
  );
}

/** A statement that "lights up" word by word as you scroll through it. */
export function Manifesto() {
  const ref = useRef<HTMLDivElement>(null);
  const { eyebrow, text } = useSection('manifesto');
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.4'] });
  // Words keep any bold / italic / gold an admin added, and still light up one by one.
  const words = useMemo(() => richWords(text), [text]);
  return (
    <section id="manifesto" className="bg-cream px-6 pt-16 pb-4 md:px-10 md:pt-24 md:pb-8">
      <div ref={ref} className="mx-auto max-w-6xl">
        <div className="eyebrow mb-6 text-brass-deep">{rich(eyebrow)}</div>
        <p className="rich-solid max-w-5xl font-display text-[clamp(21px,2.4vw,34px)] leading-[1.3] tracking-[-0.015em] text-ink">
          {words.map((word, i) => (
            <Word key={i} word={word} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
          ))}
        </p>
      </div>
    </section>
  );
}
