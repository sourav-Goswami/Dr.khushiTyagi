import type { ReactNode } from 'react';

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-5 md:mb-10 md:flex-row md:items-end">
      <div>
        {eyebrow && <div className="eyebrow mb-3 text-brass-deep">{eyebrow}</div>}
        <h1 className="font-display text-[28px] leading-[1.08] text-ink md:text-[36px]">{title}</h1>
        {subtitle && <p className="mt-2.5 max-w-2xl text-[14px] leading-relaxed text-mute">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
