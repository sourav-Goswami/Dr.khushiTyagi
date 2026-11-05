import { motion } from 'motion/react';
import { BadgeCheck, Building, FileSearch, Landmark, LineChart, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useSection } from '@/site/useSite';
import { rich } from '@/lib/rich';

const ITEM_STYLES = [
  { icon: Landmark, className: 'md:col-span-2 bg-ink text-paper', dark: true },
  { icon: FileSearch, className: 'bg-paper' },
  { icon: LineChart, className: 'bg-sand' },
  { icon: ShieldCheck, className: 'bg-paper' },
  { icon: BadgeCheck, className: 'bg-gradient-to-br from-brass to-terra text-ink' },
];

export function WhyMitti() {
  const t = useSection('why');
  const ITEMS = t.items.map((copy, i) => ({ ...copy, ...ITEM_STYLES[i] }));
  return (
    <section id="why" className="bg-cream px-6 pb-16 md:px-10 md:pb-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="eyebrow text-brass-deep">{rich(t.eyebrow)}</div>
            <h2 className="mt-4 max-w-2xl font-display text-[clamp(32px,4vw,56px)] leading-[1] text-ink">{rich(t.title)}</h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-mute">{rich(t.intro)}</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {ITEMS.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.9, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -6 }}
              className={cn(
                'grain group relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-[32px] p-8 ring-1 ring-ink/[0.06]',
                item.className,
              )}
            >
              <item.icon
                className={cn(
                  'size-9 transition-transform duration-700 group-hover:rotate-[-8deg] group-hover:scale-110',
                  item.dark ? 'text-brass' : 'text-ink',
                )}
                strokeWidth={1.4}
              />
              <div className="relative z-10">
                <h3 className="font-display text-[24px] leading-tight">{rich(item.title)}</h3>
                <p className={cn('mt-3 max-w-md text-[15px] leading-relaxed', item.dark ? 'text-paper/65' : 'opacity-75')}>{rich(item.body)}</p>
              </div>
              {i === 0 && <Building className="absolute -right-8 -bottom-10 size-64 text-paper/[0.04]" strokeWidth={0.8} />}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
