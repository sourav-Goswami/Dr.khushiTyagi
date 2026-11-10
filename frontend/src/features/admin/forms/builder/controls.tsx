import { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/cn';
import type { LocalizedText } from '@/types/api';

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-45', on ? 'bg-moss' : 'bg-ink/20')}
    >
      <motion.span
        className="absolute top-0.5 size-5 rounded-full bg-paper shadow"
        animate={{ left: on ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
      />
    </button>
  );
}

/** A setting row: what it is, why, and its switch. */
export function SwitchRow({
  title,
  hint,
  on,
  onChange,
  disabled,
  lockedNote,
}: {
  title: string;
  hint?: ReactNode;
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
  lockedNote?: string;
}) {
  return (
    <div className={cn('flex items-start gap-3 rounded-2xl border border-ink/[0.07] bg-cream/60 px-3.5 py-3', disabled && 'opacity-70')}>
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium text-ink">{title}</div>
        {(lockedNote || hint) && <div className="mt-0.5 text-[12px] leading-snug text-mute">{lockedNote ?? hint}</div>}
      </div>
      <Toggle on={on} onChange={onChange} label={title} disabled={disabled} />
    </div>
  );
}

const inputClass =
  'h-10 w-full min-w-0 rounded-xl border border-ink/12 bg-paper px-3 text-[14px] text-ink placeholder:text-mute/55 outline-none transition focus:border-brass focus:ring-4 focus:ring-brass/15';

/** English and Hindi side by side; Hindi left blank falls back to English on the site. */
export function BilingualInput({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  required,
  hint,
  autoFocus,
}: {
  label?: string;
  value?: LocalizedText;
  onChange: (value: LocalizedText) => void;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
  hint?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const v = value ?? { en: '', hi: '' };
  const missing = required && !v.en.trim();
  const field = (lang: 'en' | 'hi') => {
    const common = {
      value: v[lang] ?? '',
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...v, [lang]: e.target.value }),
      placeholder: lang === 'en' ? placeholder : 'हिंदी में (वैकल्पिक)',
      lang: lang === 'hi' ? 'hi' : undefined,
      'aria-label': `${label ?? 'Text'} — ${lang === 'en' ? 'English' : 'Hindi'}`,
      className: cn(inputClass, 'pr-11', multiline && 'h-auto min-h-[72px] py-2 leading-relaxed', lang === 'en' && missing && 'border-rust'),
    };
    return (
      <div className="relative min-w-0 flex-1">
        <span
          className={cn(
            'pointer-events-none absolute right-2.5 z-10 rounded-md bg-sand px-1.5 py-0.5 text-[10px] font-semibold text-umber/70',
            multiline ? 'top-2.5' : 'top-1/2 -translate-y-1/2',
          )}
        >
          {lang === 'en' ? 'EN' : 'हिं'}
        </span>
        {multiline ? (
          <textarea id={lang === 'en' ? id : undefined} rows={2} {...common} />
        ) : (
          <input id={lang === 'en' ? id : undefined} autoFocus={autoFocus && lang === 'en'} {...common} />
        )}
      </div>
    );
  };
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium tracking-wide text-umber/80 uppercase">
          {label}
        </label>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        {field('en')}
        {field('hi')}
      </div>
      {hint && <p className="mt-1.5 text-[12px] text-mute">{hint}</p>}
    </div>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  placeholder,
  min,
  max,
}: {
  label: string;
  value?: number;
  onChange: (v?: number) => void;
  placeholder?: string;
  min?: number;
  max?: number;
}) {
  const id = useId();
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium tracking-wide text-umber/80 uppercase">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        className={inputClass}
        placeholder={placeholder}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      />
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  onChange,
  items,
  layoutId,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: ReactNode }[];
  layoutId: string;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-ink/10 bg-paper p-1">
      {items.map((item) => {
        const on = item.value === value;
        return (
          <button
            key={String(item.value)}
            type="button"
            onClick={() => onChange(item.value)}
            className={cn('relative rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors', on ? 'text-paper' : 'text-mute hover:text-ink')}
          >
            {on && (
              <motion.span layoutId={layoutId} className="absolute inset-0 rounded-xl bg-ink" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
            )}
            <span className="relative flex items-center gap-1.5">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export const selectClass =
  'h-10 w-full min-w-0 appearance-none rounded-xl border border-ink/12 bg-paper px-3 pr-8 text-[14px] text-ink outline-none transition focus:border-brass focus:ring-4 focus:ring-brass/15';
