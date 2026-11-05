import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useProperties, usePublicStats, useSiteContent } from '@/api/public';
import { compactRupees, percent } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useLocalized } from '@/i18n';
import type { PropertySummary } from '@/types/api';
import { useSection } from '@/site/useSite';
import { plain, rich } from '@/lib/rich';

/** How long each open offering stays in the spotlight before the next one slides in. */
const SLIDE_MS = 5500;

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '25%']);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.05, 1.2]);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '40%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const h = useSection('hero');
  const tx = useLocalized();
  const { data: site } = useSiteContent();
  const { data: stats } = usePublicStats();
  const { data: open } = useProperties({ status: 'OPEN', size: 8 });
  const offerings = [...(open?.content ?? [])].sort((a, b) => Number(b.featured) - Number(a.featured));

  // Placeholder lines keep the headline's height until the admin-edited tagline arrives, then it rises in.
  const lines = site ? [tx(site.hero.taglineLead), tx(site.hero.taglineAccent)] : [' ', ' '];

  return (
    <section ref={ref} className="grain relative min-h-[100svh] overflow-hidden bg-ink text-paper">
      <motion.div className="absolute inset-0" style={{ y: imageY, scale: imageScale }}>
        {site && (
          <motion.img
            src={site.hero.imageUrl}
            alt=""
            className="size-full object-cover"
            initial={{ opacity: 0, scale: 1.15 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 2.6, ease: [0.16, 1, 0.3, 1] }}
          />
        )}
      </motion.div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_40%,color-mix(in_srgb,var(--color-ink)_35%,transparent),color-mix(in_srgb,var(--color-ink)_85%,transparent))]" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink to-transparent" />

      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-end px-6 pt-28 pb-12 md:px-10 md:pb-16"
      >
        <div className="grid items-end gap-10 lg:grid-cols-[1.45fr_1fr]">
          <div>
            {site && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.8 }}
                className="mb-6 inline-flex max-w-full items-center gap-2.5 rounded-full border border-brass/30 bg-paper/[0.06] py-1.5 pr-4 pl-1.5 backdrop-blur-md"
              >
                <span className="shrink-0 rounded-full bg-gradient-to-r from-brass-light to-brass px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                  {rich(tx(site.hero.badgeLabel))}
                </span>
                <span className="truncate text-[12.5px] font-medium tracking-wide text-paper/90">{rich(tx(site.hero.badge))}</span>
              </motion.div>
            )}

            <h1 className="font-display text-[clamp(40px,6.2vw,96px)] leading-[0.95] tracking-[-0.03em]">
              {lines.map((line, i) => (
                <span key={`${i}-${line}`} className="-mb-[0.12em] block overflow-hidden pb-[0.14em]">
                  <motion.span
                    className="block"
                    initial={{ y: '105%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 1.3, delay: 0.45 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {i === 1 ? <em className="text-gradient-brass not-italic">{rich(line)}</em> : rich(line)}
                  </motion.span>
                </span>
              ))}
            </h1>

            {site && (
              <motion.p
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 1 }}
                className="mt-6 max-w-xl text-[15.5px] leading-relaxed text-paper/75 md:text-[17px] [&_.rich-b]:text-paper"
              >
                {rich(tx(site.hero.subtitle))}
              </motion.p>
            )}

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 1 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Link to="/properties">
                <Button variant="brass" size="lg" iconRight={<ArrowUpRight className="size-5" />}>
                  {rich(h.explore, { links: false })}
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-paper/25 text-paper hover:border-paper/60 hover:bg-paper/10"
                  icon={<Play className="size-4" />}
                >
                  {rich(h.howItWorks, { links: false })}
                </Button>
              </a>
            </motion.div>
          </div>

          {offerings.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 60, rotate: 2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 1.4, duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
              className="hidden lg:block"
            >
              <OfferingCarousel offerings={offerings} />
            </motion.div>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8, duration: 1 }}
          className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-paper/10 bg-paper/10 md:grid-cols-4"
        >
          {[
            { label: h.statAum, value: stats?.assetsUnderManagement ?? 0, format: compactRupees },
            { label: h.statOwners, value: stats?.investors ?? 0, format: (n: number) => Math.round(n).toLocaleString('en-IN') },
            { label: h.statReturns, value: stats?.returnsCredited ?? 0, format: compactRupees },
            { label: h.statReturn, value: stats?.averagePromisedReturn ?? 0, format: (n: number) => `${n.toFixed(0)}%` },
          ].map((s) => (
            <div key={s.label} className="bg-ink/40 px-5 py-4 backdrop-blur-xl md:px-6 md:py-5">
              <div className="font-display text-[24px] leading-none md:text-[30px]">
                <AnimatedNumber value={s.value} format={s.format} />
              </div>
              <div className="mt-2 text-[12px] text-paper/55">{rich(s.label)}</div>
            </div>
          ))}
        </motion.div>

        <motion.a
          href="#manifesto"
          onClick={(e) => {
            // Sections can be reordered or hidden in Site content, so scroll to whatever comes after the hero.
            const next = ref.current?.nextElementSibling;
            if (next) {
              e.preventDefault();
              next.scrollIntoView({ behavior: 'smooth' });
            }
          }}
          className="mx-auto mt-8 hidden items-center gap-2 text-[11.5px] tracking-[0.2em] text-paper/50 uppercase md:flex"
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2.4, repeat: Infinity }}
        >
          <ArrowDown className="size-4" /> {rich(h.scroll, { links: false })}
        </motion.a>
      </motion.div>
    </section>
  );
}

/**
 * Every open offering takes a turn in the spotlight: it advances on its own (a thin bar shows when the next one is
 * coming), pauses while hovered or focused, and has arrows and dots to move through the book by hand.
 */
function OfferingCarousel({ offerings }: { offerings: PropertySummary[] }) {
  const h = useSection('hero');
  const [[index, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const count = offerings.length;
  const current = offerings[index % count];

  const go = (delta: number) => setSlide(([i]) => [(i + delta + count) % count, delta]);
  const jump = (target: number) => setSlide(([i]) => [target, target >= i ? 1 : -1]);

  useEffect(() => {
    if (paused || count < 2) return;
    const timer = window.setTimeout(() => setSlide(([i]) => [(i + 1) % count, 1]), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, count]);

  return (
    <div
      className="rounded-[28px] border border-paper/15 bg-gradient-to-b from-ink/55 to-ink/80 p-3 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.75)] ring-1 ring-brass-light/10 backdrop-blur-2xl backdrop-saturate-150"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label={plain(h.subscribingNow)}
    >
      <div className="relative overflow-hidden rounded-[20px]">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={current.id}
            custom={direction}
            initial={{ x: `${direction * 100}%`, opacity: 0.4 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: `${direction * -35}%`, opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link to={`/properties/${current.slug}`} className="group block">
              <div className="relative aspect-[16/10] overflow-hidden">
                <motion.img
                  src={current.coverImageUrl}
                  alt=""
                  className="size-full object-cover transition-transform duration-1000 group-hover:scale-105"
                  initial={{ scale: 1.12 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
                />
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/50 to-transparent" />
              </div>
              <div className="px-3 pt-4 pb-1">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="truncate font-display text-[19px]">{current.name}</div>
                    <div className="truncate text-[12.5px] text-paper/80">
                      {current.locality}, {current.city}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-display text-[19px] text-brass-light">{percent(current.promisedReturn)}</div>
                    <div className="text-[10.5px] text-paper/70">{rich(h.promisedReturn, { links: false })}</div>
                  </div>
                </div>
                <ProgressBar value={current.fundedPercent} reserved={current.subscribedPercent} dark className="mt-3.5" />
                <div className="mt-2 flex justify-between text-[11.5px] text-paper/80">
                  <span>{rich(h.subscribed(Math.round(current.subscribedPercent)), { links: false })}</span>
                  <span>{rich(h.from(compactRupees(current.minInvestment)), { links: false })}</span>
                </div>
              </div>
            </Link>
          </motion.div>
        </AnimatePresence>

        <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5 rounded-full bg-ink/60 px-3 py-1 text-[11px] font-semibold backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-glow opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-glow" />
            </span>
            {rich(h.subscribingNow)}
          </div>
          {count > 1 && (
            <div className="rounded-full bg-ink/60 px-2.5 py-1 font-mono text-[10.5px] text-paper/80 tabular-nums backdrop-blur">
              {String((index % count) + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </div>
          )}
        </div>
      </div>

      {count > 1 && (
        <div className="flex items-center gap-3 px-2 pt-2 pb-1">
          <ArrowButton label={plain(h.previous)} onClick={() => go(-1)}>
            <ChevronLeft className="size-4" />
          </ArrowButton>
          <div className="flex flex-1 items-center justify-center gap-1.5">
            {offerings.map((o, i) => {
              const active = i === index % count;
              return (
                <button
                  key={o.id}
                  onClick={() => jump(i)}
                  aria-label={o.name}
                  aria-current={active}
                  className={cn(
                    'relative h-1.5 overflow-hidden rounded-full transition-all duration-500',
                    active ? 'w-9 bg-paper/20' : 'w-1.5 bg-paper/30 hover:bg-paper/60',
                  )}
                >
                  {active && (
                    <motion.span
                      key={`${index}-${paused}`}
                      className={cn('absolute inset-y-0 left-0 rounded-full bg-brass-light', paused && 'opacity-60')}
                      initial={{ width: paused ? '100%' : '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: paused ? 0 : SLIDE_MS / 1000, ease: 'linear' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <ArrowButton label={plain(h.next)} onClick={() => go(1)}>
            <ChevronRight className="size-4" />
          </ArrowButton>
        </div>
      )}
    </div>
  );
}

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      aria-label={label}
      className="grid size-9 place-items-center rounded-full border border-paper/20 text-paper/80 transition hover:border-brass-light hover:bg-paper/10 hover:text-paper"
    >
      {children}
    </motion.button>
  );
}
