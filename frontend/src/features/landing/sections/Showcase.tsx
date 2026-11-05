import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useProperties } from '@/api/public';
import { PropertyCard, PropertyCardSkeleton } from '@/features/properties/PropertyCard';
import { Button } from '@/components/ui/Button';
import { useSection } from '@/site/useSite';
import { rich } from '@/lib/rich';

/**
 * "The book": on desktop the cards glide sideways as you scroll down (sticky horizontal scroll);
 * on touch screens it's a native swipeable rail.
 */
export function Showcase() {
  const ref = useRef<HTMLDivElement>(null);
  const t = useSection('showcase');
  const trackRef = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState(0);
  const { data, isLoading } = useProperties({ size: 8 });
  const properties = data?.content ?? [];
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0.05, 0.95], [0, -travel]);

  // Distance the track must slide so its last card ends flush with the viewport edge.
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setTravel(Math.max(0, track.scrollWidth - window.innerWidth + 64));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [properties.length]);

  const header = (
    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div>
        <div className="eyebrow text-brass-deep">{rich(t.eyebrow(properties.length || '—'))}</div>
        <h2 className="mt-4 max-w-2xl font-display text-[clamp(32px,4vw,56px)] leading-[1] text-ink">
          {rich(t.titleBefore)}
          <em className="text-brass-deep">{rich(t.titleEm)}</em>
          {rich(t.titleAfter)}
        </h2>
      </div>
      <Link to="/properties">
        <Button variant="outline" iconRight={<ArrowRight className="size-4" />}>
          {rich(t.viewAll, { links: false })}
        </Button>
      </Link>
    </div>
  );

  return (
    <section id="book" className="bg-cream">
      {/* Desktop: sticky horizontal scroll */}
      <div ref={ref} className="relative hidden lg:block" style={{ height: `${Math.max(160, properties.length * 45)}vh` }}>
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          <div className="mx-auto w-full max-w-7xl px-10">{header}</div>
          <motion.div ref={trackRef} style={{ x }} className="mt-14 flex w-max gap-7 pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="w-[420px] shrink-0">
                    <PropertyCardSkeleton />
                  </div>
                ))
              : properties.map((p, i) => <PropertyCard key={p.id} property={p} index={i} className="w-[420px] shrink-0" />)}
          </motion.div>
        </div>
      </div>

      {/* Mobile / tablet: swipe rail */}
      <div className="py-16 lg:hidden">
        <div className="px-6">{header}</div>
        <div className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-4">
          {properties.map((p, i) => (
            <PropertyCard key={p.id} property={p} index={i} className="w-[84vw] max-w-[380px] shrink-0 snap-center" />
          ))}
        </div>
      </div>
    </section>
  );
}
