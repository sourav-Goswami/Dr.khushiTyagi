import { type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FieldShell } from '@/components/ui/Field';
import { FormatPreview, FormatToolbar } from '@/components/ui/RichEditing';
import { useFormatting } from '@/components/ui/formatting';
import { cn } from '@/lib/cn';
import type { LocalizedText, SiteContent } from '@/types/api';

export type Errors = Record<string, string>;

export interface SectionProps {
  draft: SiteContent;
  update: (fn: (d: SiteContent) => void) => void;
  errors: Errors;
}

export function Panel({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-6 md:p-7">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-xl text-ink">{title}</h3>
          {subtitle && <p className="mt-1 text-[13px] text-mute">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

const controlClass =
  'w-full rounded-2xl border border-ink/12 bg-paper px-4 text-[14.5px] text-ink placeholder:text-mute/60 outline-none transition hover:border-ink/25 focus:border-brass focus:ring-4 focus:ring-brass/15 aria-[invalid=true]:border-rust';

/** One piece of copy with its English and Hindi versions side by side (or stacked in narrow spots). */
export function Bilingual({
  label,
  hint,
  value,
  onChange,
  multiline,
  stacked,
  errors,
  path,
  className,
  edited,
  onReset,
  formatting = true,
  tall,
}: {
  label: string;
  hint?: string;
  value: LocalizedText;
  onChange: (value: LocalizedText) => void;
  multiline?: boolean;
  stacked?: boolean;
  errors: Errors;
  path: string;
  className?: string;
  /** Marks copy that differs from the built-in text, with a way back to it. */
  edited?: boolean;
  onReset?: () => void;
  /** Bold, italic, gold and links — on by default. */
  formatting?: boolean;
  /** Room for long text, such as a policy. */
  tall?: boolean;
}) {
  const error = errors[`${path}.en`] ?? errors[`${path}.hi`] ?? errors[path];
  const { groupProps, run } = useFormatting();
  const field = (lang: 'en' | 'hi') => {
    const props = {
      value: value[lang] ?? '',
      lang,
      'aria-label': `${label} (${lang === 'en' ? 'English' : 'Hindi'})`,
      'aria-invalid': lang === 'en' && !!error,
      placeholder: lang === 'hi' ? value.en || 'Hindi' : undefined,
      onChange: (e: { target: { value: string } }) => onChange({ ...value, [lang]: e.target.value }),
      className: cn(controlClass, multiline ? (tall ? 'min-h-72 py-3 leading-relaxed' : 'min-h-24 py-3 leading-relaxed') : 'h-11', 'pl-12'),
    };
    return (
      <div className="relative">
        <span
          className={cn(
            'pointer-events-none absolute left-3 rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
            multiline ? 'top-3' : 'top-1/2 -translate-y-1/2',
            lang === 'en' ? 'bg-ink text-paper' : 'bg-brass/25 text-brass-deep',
          )}
        >
          {lang === 'en' ? 'EN' : 'हि'}
        </span>
        {multiline ? <textarea rows={3} {...props} /> : <input {...props} />}
      </div>
    );
  };
  return (
    <FieldShell hint={hint} error={error} className={cn('group/fmt', className)}>
      <FieldLabel
        label={label}
        edited={edited}
        onReset={onReset}
        tools={
          formatting && (
            <FormatToolbar
              run={run}
              multiline={multiline}
              className="opacity-0 transition-opacity duration-300 group-hover/fmt:opacity-70 group-focus-within/fmt:opacity-100"
            />
          )
        }
      />
      <div className={cn('grid gap-2', !stacked && 'md:grid-cols-2')} {...(formatting ? groupProps : {})}>
        {field('en')}
        {field('hi')}
      </div>
      {formatting && !tall && <FormatPreview values={value} multiline={multiline} />}
    </FieldShell>
  );
}

export function ListEditor<T>({
  title,
  subtitle,
  items,
  addLabel,
  max,
  onAdd,
  onMove,
  onRemove,
  render,
  edited,
  onReset,
  compact,
}: {
  title: string;
  subtitle: string;
  items: T[];
  addLabel: string;
  max: number;
  onAdd: () => void;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  render: (item: T, index: number) => ReactNode;
  edited?: boolean;
  onReset?: () => void;
  /** Tighter cards in a two-column grid, for short items. */
  compact?: boolean;
}) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-display text-xl text-ink">
            {title}
            {edited && (
              <span className="size-1.5 rounded-full bg-brass shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brass)_20%,transparent)]" title="Edited" />
            )}
          </h3>
          <p className="mt-1 text-[13px] text-mute">{subtitle}</p>
        </div>
        <div className="flex gap-2">
          {edited && onReset && (
            <Button variant="ghost" size="sm" icon={<RotateCcw className="size-3.5" />} onClick={onReset}>
              Default
            </Button>
          )}
          <Button variant="outline" size="sm" icon={<Plus className="size-4" />} disabled={items.length >= max} onClick={onAdd}>
            {addLabel}
          </Button>
        </div>
      </div>
      <motion.div layout className={compact ? 'grid gap-3 md:grid-cols-2' : 'space-y-4'}>
        <AnimatePresence initial={false}>
          {items.map((item, i) => (
            <motion.div
              // Positions are the identity here; content edits re-render in place.
              key={i}
              layout
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
            >
              <Card className={compact ? 'p-4' : 'p-5 md:p-6'}>
                <div className={cn('flex items-center justify-between', compact ? 'mb-2' : 'mb-4')}>
                  <span className="grid size-8 place-items-center rounded-full bg-sand font-display text-[14px] text-brass-deep">{i + 1}</span>
                  <div className="flex gap-1">
                    <IconButton label="Move up" disabled={i === 0} onClick={() => onMove(i, i - 1)}>
                      <ArrowUp className="size-4" />
                    </IconButton>
                    <IconButton label="Move down" disabled={i === items.length - 1} onClick={() => onMove(i, i + 1)}>
                      <ArrowDown className="size-4" />
                    </IconButton>
                    <IconButton label="Remove" danger onClick={() => onRemove(i)}>
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </div>
                {render(item, i)}
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'grid size-8 place-items-center rounded-full text-mute transition disabled:opacity-30',
        danger ? 'hover:bg-rust/10 hover:text-rust' : 'hover:bg-ink/5 hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

export function PreviewLine({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-paper/10 bg-paper/[0.04] p-3.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brass/15 text-brass-light">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[10.5px] tracking-wide text-paper/45 uppercase">{label}</span>
        <span className="block text-[13px] leading-snug text-paper/85">{children}</span>
      </span>
    </div>
  );
}

/** A field label; edited fields get a brass dot and a one-click reset to the built-in text. */
export function FieldLabel({ label, edited, onReset, tools }: { label: string; edited?: boolean; onReset?: () => void; tools?: ReactNode }) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-[13px] font-medium text-umber">
        {label}
        <AnimatePresence>
          {edited && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="size-1.5 rounded-full bg-brass shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brass)_20%,transparent)]"
              title="Edited"
            />
          )}
        </AnimatePresence>
      </span>
      <span className="flex items-center gap-1.5">
        {tools}
        <AnimatePresence>
          {edited && onReset && (
            <motion.button
              type="button"
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 6 }}
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] text-mute transition hover:bg-ink/5 hover:text-ink"
            >
              <RotateCcw className="size-3" /> Default
            </motion.button>
          )}
        </AnimatePresence>
      </span>
    </div>
  );
}
