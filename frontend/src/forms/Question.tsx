import { useId, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useLocalized, useMessages } from '@/i18n';
import type { AnswerValues, FormField } from '@/types/api';
import { choiceHint, ratingScale } from './logic';

/**
 * Where a form is shown decides how it looks:
 * - `dark`  — the home page's Request a call card (glass on ink, placeholders instead of labels)
 * - `light` — Sign up (labels above inputs, cream and paper)
 * - `page`  — a shared form on its own page
 * - `stage` — a shared form shown one question at a time, in large type
 */
export type Skin = 'dark' | 'light' | 'page' | 'stage';

type Value = AnswerValues[string];

interface QuestionProps {
  field: FormField;
  skin: Skin;
  value: Value;
  onChange: (value: Value) => void;
  error?: string;
  /** Question number, shown on shared forms. */
  number?: number;
  autoFocus?: boolean;
  /** Stage only: called when Enter should move on. */
  onEnter?: () => void;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123';

const inputBase: Record<Skin, string> = {
  dark: 'h-12 w-full rounded-2xl border border-paper/15 bg-paper/[0.06] px-4 text-[15px] text-paper placeholder:text-paper/35 outline-none transition focus:border-brass focus:bg-paper/[0.1]',
  light:
    'h-12 w-full rounded-2xl border border-ink/12 bg-paper px-4 text-[15px] text-ink placeholder:text-mute/60 transition-all duration-200 outline-none hover:border-ink/25 focus:border-brass focus:ring-4 focus:ring-brass/15',
  page: 'h-[52px] w-full rounded-2xl border border-ink/12 bg-paper px-4 text-[16px] text-ink placeholder:text-mute/55 transition-all duration-200 outline-none hover:border-ink/25 focus:border-[var(--fa)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--fa)_18%,transparent)]',
  stage:
    'h-16 w-full border-0 border-b-2 border-ink/15 bg-transparent px-0 font-display text-[clamp(22px,3cqw,32px)] text-ink placeholder:text-ink/25 outline-none transition-colors focus:border-[var(--fa)]',
};

export function Question({ field, skin, value, onChange, error, number, autoFocus, onEnter }: QuestionProps) {
  const tx = useLocalized();
  const t = useMessages().forms;
  const id = useId();
  const label = tx(field.label);
  const help = tx(field.help);
  const placeholder = tx(field.placeholder);
  const dark = skin === 'dark';

  if (field.type === 'STATEMENT') {
    return (
      <div className={cn(skin === 'stage' ? 'py-2' : skin === 'dark' ? 'pt-2' : 'pt-3')}>
        <div
          className={cn(
            'font-display leading-tight',
            skin === 'stage' ? 'text-[clamp(28px,4cqw,46px)]' : skin === 'page' ? 'text-[24px]' : 'text-[18px]',
            dark ? 'text-paper' : 'text-ink',
          )}
        >
          {label}
        </div>
        {help && <p className={cn('mt-2 leading-relaxed whitespace-pre-line', dark ? 'text-[13.5px] text-paper/55' : 'text-[14.5px] text-mute')}>{help}</p>}
      </div>
    );
  }

  const textLike = ['SHORT_TEXT', 'EMAIL', 'PHONE', 'NUMBER', 'DATE', 'LONG_TEXT', 'DROPDOWN'].includes(field.type);
  // On the dark card, simple text boxes follow the existing fields: the question sits in the box as its placeholder.
  const placeholderOnly = dark && textLike && field.type !== 'DATE' && field.type !== 'DROPDOWN';
  // A tick box carries its own wording.
  const consent = field.type === 'CONSENT';

  return (
    <div className={cn('flex flex-col', skin === 'stage' ? 'gap-5' : skin === 'page' ? 'gap-3' : 'gap-2')} data-question={field.id}>
      {!placeholderOnly && !consent && (
        <Heading skin={skin} htmlFor={id} number={number} required={!!field.required} optionalLabel={t.optional}>
          {label}
        </Heading>
      )}
      {help && !placeholderOnly && !consent && (
        <p
          className={cn(
            '-mt-1 leading-relaxed whitespace-pre-line',
            skin === 'stage' ? 'text-[16px] text-mute' : dark ? 'text-[12.5px] text-paper/50' : 'text-[13px] text-mute',
          )}
        >
          {help}
        </p>
      )}
      <Control
        field={field}
        skin={skin}
        value={value}
        onChange={onChange}
        id={id}
        label={label}
        placeholder={placeholderOnly ? placeholder || label : placeholder}
        invalid={!!error}
        autoFocus={autoFocus}
        onEnter={onEnter}
      />
      {help && placeholderOnly && <p className="-mt-0.5 px-1 text-[12px] text-paper/45">{help}</p>}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            className={cn('text-[12.5px]', dark ? 'px-1 text-[#f3a98f]' : skin === 'stage' ? 'text-[14px] text-rust' : 'text-rust')}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function Heading({
  skin,
  htmlFor,
  number,
  required,
  optionalLabel,
  children,
}: {
  skin: Skin;
  htmlFor: string;
  number?: number;
  required: boolean;
  optionalLabel: string;
  children: ReactNode;
}) {
  if (skin === 'stage') {
    return (
      <label htmlFor={htmlFor} className="flex items-start gap-3 font-display text-[clamp(24px,3.4cqw,38px)] leading-[1.15] text-ink">
        {number !== undefined && (
          <span className="mt-[0.35em] flex shrink-0 items-center gap-1 font-sans text-[14px] font-semibold text-[var(--fa)]">
            {number}
            <span aria-hidden>→</span>
          </span>
        )}
        <span>
          {children}
          {required && <span className="text-[var(--fa)]"> *</span>}
        </span>
      </label>
    );
  }
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        'flex items-baseline gap-2',
        skin === 'page' ? 'text-[16.5px] font-medium text-ink' : skin === 'dark' ? 'px-1 text-[13px] text-paper/70' : 'text-[13px] font-medium text-umber',
      )}
    >
      {number !== undefined && skin === 'page' && (
        <span className="text-[13px] font-semibold text-[var(--fa)] tabular-nums">{String(number).padStart(2, '0')}</span>
      )}
      <span>
        {children}
        {required && skin !== 'dark' && <span className="text-[var(--fa,var(--color-brass-deep))]"> *</span>}
      </span>
      {!required && skin === 'page' && <span className="text-[12px] font-normal text-mute/80">· {optionalLabel}</span>}
    </label>
  );
}

function Control({
  field,
  skin,
  value,
  onChange,
  id,
  label,
  placeholder,
  invalid,
  autoFocus,
  onEnter,
}: {
  field: FormField;
  skin: Skin;
  value: Value;
  onChange: (value: Value) => void;
  id: string;
  label: string;
  placeholder: string;
  invalid: boolean;
  autoFocus?: boolean;
  onEnter?: () => void;
}) {
  const t = useMessages().forms;
  const tx = useLocalized();
  const base = cn(inputBase[skin], invalid && (skin === 'stage' ? 'border-rust' : skin === 'dark' ? 'border-rust' : 'border-rust ring-rust/10'));
  const enter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && onEnter) {
      e.preventDefault();
      onEnter();
    }
  };

  switch (field.type) {
    case 'SHORT_TEXT':
    case 'EMAIL':
    case 'PHONE':
    case 'NUMBER':
    case 'DATE':
      return (
        <input
          id={id}
          className={cn(base, field.type === 'DATE' && skin !== 'stage' && 'pr-3', field.type === 'DATE' && dateScheme(skin))}
          type={field.type === 'EMAIL' ? 'email' : field.type === 'PHONE' ? 'tel' : field.type === 'DATE' ? 'date' : 'text'}
          inputMode={field.type === 'NUMBER' ? 'decimal' : field.type === 'PHONE' ? 'tel' : undefined}
          autoComplete={field.contact === 'name' ? 'name' : field.type === 'EMAIL' ? 'email' : field.type === 'PHONE' ? 'tel' : 'off'}
          placeholder={placeholder || (skin === 'stage' ? t.typeHere : undefined)}
          value={(value as string) ?? ''}
          aria-invalid={invalid}
          aria-label={label}
          autoFocus={autoFocus}
          onKeyDown={enter}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'LONG_TEXT':
      return (
        <textarea
          id={id}
          className={cn(
            base,
            skin === 'stage' ? 'h-auto min-h-[120px] resize-none py-3 text-[clamp(18px,2.4cqw,24px)]' : 'h-auto min-h-28 py-3 leading-relaxed',
            skin === 'dark' && 'min-h-0',
          )}
          rows={skin === 'dark' ? 3 : 4}
          placeholder={placeholder || (skin === 'stage' ? t.typeHere : undefined)}
          value={(value as string) ?? ''}
          aria-invalid={invalid}
          aria-label={label}
          autoFocus={autoFocus}
          onKeyDown={enter}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'DROPDOWN':
      return (
        <div className="relative">
          <select
            id={id}
            className={cn(
              base,
              'appearance-none pr-11',
              !value && (skin === 'dark' ? 'text-paper/40' : 'text-mute/70'),
              skin === 'dark' && '[&>option]:text-ink',
            )}
            value={(value as string) ?? ''}
            aria-invalid={invalid}
            autoFocus={autoFocus}
            onChange={(e) => onChange(e.target.value || undefined)}
          >
            <option value="">{placeholder || t.select}</option>
            {field.options?.map((o) => (
              <option key={o.id} value={o.id}>
                {tx(o.label)}
              </option>
            ))}
          </select>
          <ChevronDown
            className={cn('pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2', skin === 'dark' ? 'text-paper/50' : 'text-mute')}
          />
        </div>
      );
    case 'SINGLE_CHOICE':
    case 'MULTI_CHOICE':
      return <Choices field={field} skin={skin} value={value} onChange={onChange} hint={choiceHint(field, t)} />;
    case 'RATING':
      return <Rating field={field} skin={skin} value={value as number | undefined} onChange={onChange} />;
    case 'YES_NO':
      return <YesNo skin={skin} value={value as string | undefined} onChange={onChange} />;
    case 'CONSENT':
      return (
        <Consent skin={skin} label={label} help={tx(field.help)} checked={value === true} onChange={(on) => onChange(on || undefined)} invalid={invalid} />
      );
    default:
      return null;
  }
}

const dateScheme = (skin: Skin) => (skin === 'dark' ? '[color-scheme:dark]' : '[color-scheme:light]');

function chip(skin: Skin, on: boolean) {
  if (skin === 'dark') {
    return on ? 'border-brass bg-brass/20 text-paper' : 'border-paper/15 bg-paper/[0.05] text-paper/80 hover:border-paper/35 hover:bg-paper/[0.09]';
  }
  return on
    ? 'border-[var(--fa,var(--color-brass))] bg-[color-mix(in_srgb,var(--fa,var(--color-brass))_12%,var(--color-paper))] text-ink shadow-[0_8px_24px_-14px_var(--fa,var(--color-brass))]'
    : 'border-ink/12 bg-paper text-ink/85 hover:border-ink/30 hover:-translate-y-px';
}

function Choices({ field, skin, value, onChange, hint }: { field: FormField; skin: Skin; value: Value; onChange: (v: Value) => void; hint: string }) {
  const tx = useLocalized();
  const multi = field.type === 'MULTI_CHOICE';
  const picked = multi ? ((value as string[] | undefined) ?? []) : value ? [value as string] : [];
  const toggle = (optionId: string) => {
    if (!multi) return onChange(picked[0] === optionId && !field.required ? undefined : optionId);
    const next = picked.includes(optionId) ? picked.filter((p) => p !== optionId) : [...picked, optionId];
    onChange(next.length ? next : undefined);
  };
  const big = skin === 'stage' || skin === 'page';
  return (
    <div>
      {skin !== 'dark' && <div className={cn('mb-2.5 text-[12px] tracking-wide text-mute uppercase', skin === 'stage' && 'text-[12.5px]')}>{hint}</div>}
      <div role={multi ? 'group' : 'radiogroup'} className={cn('flex flex-wrap gap-2', skin === 'stage' && 'max-w-xl flex-col gap-2.5')} data-choices>
        {field.options?.map((option, i) => {
          const on = picked.includes(option.id);
          return (
            <motion.button
              key={option.id}
              type="button"
              role={multi ? 'checkbox' : 'radio'}
              aria-checked={on}
              data-key={LETTERS[i]}
              onClick={() => toggle(option.id)}
              whileTap={{ scale: 0.96 }}
              className={cn(
                'group relative flex items-center gap-2.5 rounded-2xl border text-left transition-all duration-200',
                big ? 'min-h-12 px-3.5 py-2.5 text-[15px]' : 'min-h-10 px-3 py-2 text-[14px]',
                skin === 'stage' && 'w-full text-[17px]',
                chip(skin, on),
              )}
            >
              {big ? (
                <span
                  className={cn(
                    'grid size-6 shrink-0 place-items-center rounded-lg border text-[11px] font-semibold transition-colors',
                    on ? 'border-transparent bg-[var(--fa,var(--color-brass))] text-paper' : 'border-ink/15 bg-paper text-mute',
                  )}
                >
                  {on ? <Tick /> : LETTERS[i]}
                </span>
              ) : (
                <span
                  className={cn(
                    'grid size-[18px] shrink-0 place-items-center border transition-colors',
                    multi ? 'rounded-md' : 'rounded-full',
                    on ? 'border-brass bg-brass text-ink' : skin === 'dark' ? 'border-paper/30' : 'border-ink/25',
                  )}
                >
                  {on && (multi ? <Tick small /> : <span className="size-1.5 rounded-full bg-ink" />)}
                </span>
              )}
              <span className="min-w-0 flex-1">{tx(option.label)}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

function Tick({ small }: { small?: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 16 16"
      className={small ? 'size-3' : 'size-3.5'}
      initial={{ scale: 0.4 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 600, damping: 22 }}
    >
      <motion.path
        d="M3.5 8.5l3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.25 }}
      />
    </motion.svg>
  );
}

function Rating({ field, skin, value, onChange }: { field: FormField; skin: Skin; value?: number; onChange: (v: Value) => void }) {
  const t = useMessages().forms;
  const scale = ratingScale(field);
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  const dark = skin === 'dark';

  if (scale > 7) {
    return (
      <div className="flex flex-wrap gap-1.5" role="radiogroup">
        {Array.from({ length: scale }, (_, i) => i + 1).map((n) => {
          const on = value === n;
          return (
            <motion.button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              whileTap={{ scale: 0.9 }}
              onClick={() => onChange(on && !field.required ? undefined : n)}
              className={cn('grid size-11 place-items-center rounded-xl border text-[15px] font-semibold tabular-nums transition-all', chip(skin, on))}
            >
              {n}
            </motion.button>
          );
        })}
      </div>
    );
  }

  const size = skin === 'stage' ? 'size-11' : skin === 'page' ? 'size-9' : 'size-7';
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1" role="radiogroup" onMouseLeave={() => setHover(null)}>
        {Array.from({ length: scale }, (_, i) => i + 1).map((n) => {
          const lit = n <= shown;
          return (
            <motion.button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              aria-label={t.ratingOf(n, scale)}
              onMouseEnter={() => setHover(n)}
              onClick={() => onChange(value === n && !field.required ? undefined : n)}
              whileHover={{ scale: 1.15, rotate: -6 }}
              whileTap={{ scale: 0.85 }}
              animate={value === n ? { scale: [1, 1.35, 1] } : { scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 15 }}
              className="p-0.5"
            >
              <Star
                className={cn(
                  size,
                  'transition-colors duration-150',
                  lit ? 'fill-[var(--fa,var(--color-brass))] text-[var(--fa,var(--color-brass))]' : dark ? 'text-paper/25' : 'text-ink/15',
                )}
                strokeWidth={1.6}
              />
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        {shown > 0 && (
          <motion.span
            key={shown}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className={cn('text-[13px] tabular-nums', dark ? 'text-paper/60' : 'text-mute')}
          >
            {t.ratingOf(shown, scale)}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

function YesNo({ skin, value, onChange }: { skin: Skin; value?: string; onChange: (v: Value) => void }) {
  const t = useMessages().forms;
  const big = skin === 'stage' || skin === 'page';
  return (
    <div className={cn('grid grid-cols-2 gap-2', skin === 'stage' ? 'max-w-md' : 'max-w-sm')} role="radiogroup">
      {(['yes', 'no'] as const).map((answer, i) => {
        const on = value === answer;
        const Icon = answer === 'yes' ? ThumbsUp : ThumbsDown;
        return (
          <motion.button
            key={answer}
            type="button"
            role="radio"
            aria-checked={on}
            data-key={i === 0 ? 'Y' : 'N'}
            whileTap={{ scale: 0.95 }}
            onClick={() => onChange(on ? undefined : answer)}
            className={cn(
              'flex items-center justify-center gap-2 rounded-2xl border font-medium transition-all',
              big ? 'h-14 text-[16px]' : 'h-11 text-[14px]',
              chip(skin, on),
            )}
          >
            <motion.span animate={on ? { rotate: answer === 'yes' ? [-0, -18, 0] : [0, 18, 0], scale: [1, 1.25, 1] } : {}} transition={{ duration: 0.45 }}>
              <Icon className="size-4" />
            </motion.span>
            {answer === 'yes' ? t.yes : t.no}
          </motion.button>
        );
      })}
    </div>
  );
}

function Consent({
  skin,
  label,
  help,
  checked,
  onChange,
  invalid,
}: {
  skin: Skin;
  label: string;
  help: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  invalid: boolean;
}) {
  const dark = skin === 'dark';
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all',
        dark ? 'border-paper/15 bg-paper/[0.04] hover:border-paper/30' : 'border-ink/10 bg-paper hover:border-ink/25',
        checked && (dark ? 'border-brass/70' : 'border-[var(--fa,var(--color-brass))]'),
        invalid && !checked && 'border-rust',
      )}
    >
      <span
        className={cn(
          'mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-[1.5px] transition-colors',
          checked ? 'border-transparent bg-[var(--fa,var(--color-brass))] text-paper' : dark ? 'border-paper/35' : 'border-ink/25',
          dark && checked && 'text-ink',
        )}
      >
        {checked && <Tick small />}
      </span>
      <span className={cn('text-[14px] leading-snug', dark ? 'text-paper/80' : 'text-ink/85')}>
        {label}
        {help && <span className={cn('mt-1 block text-[12.5px]', dark ? 'text-paper/45' : 'text-mute')}>{help}</span>}
      </span>
    </button>
  );
}
