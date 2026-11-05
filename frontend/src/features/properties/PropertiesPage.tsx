import { SplitHeadline } from '@/components/ui/Reveal';
import { PropertyGrid } from './PropertyGrid';
import { useMessages } from '@/i18n';

export function PropertiesPage() {
  const t = useMessages().catalogue;
  return (
    <div className="bg-cream">
      <section className="mx-auto max-w-7xl px-6 pt-40 pb-28 md:px-10">
        <div className="eyebrow text-brass-deep">{t.eyebrow}</div>
        <h1 className="mt-5 max-w-4xl font-display text-[clamp(36px,5.4vw,80px)] leading-[0.95] tracking-[-0.03em] text-ink">
          <SplitHeadline key={t.title} text={t.title} />
        </h1>
        <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-mute">{t.subtitle}</p>
        <div className="mt-16">
          <PropertyGrid />
        </div>
      </section>
    </div>
  );
}
