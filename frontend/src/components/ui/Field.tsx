import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const control =
  'w-full rounded-2xl border border-ink/12 bg-paper px-4 text-[15px] text-ink placeholder:text-mute/60 ' +
  'transition-all duration-200 outline-none hover:border-ink/25 focus:border-brass focus:ring-4 focus:ring-brass/15 ' +
  'disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-rust aria-[invalid=true]:ring-rust/10';

interface FieldShellProps {
  label?: string;
  hint?: ReactNode;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

/** Label + control + hint/error, with consistent spacing. */
export function FieldShell({ label, hint, error, htmlFor, children, className }: FieldShellProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-umber">
          {label}
        </label>
      )}
      {children}
      {error ? <p className="text-[12.5px] text-rust">{error}</p> : hint ? <p className="text-[12.5px] text-mute">{hint}</p> : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: ReactNode;
  error?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, hint, error, leading, trailing, className, id, ...props }, ref) {
  const inputId = id ?? props.name;
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId} className={className}>
      <div className="relative flex items-center">
        {leading && <span className="pointer-events-none absolute left-4 text-mute">{leading}</span>}
        <input ref={ref} id={inputId} aria-invalid={!!error} className={cn(control, 'h-12', leading && 'pl-10', trailing && 'pr-14')} {...props} />
        {trailing && <span className="pointer-events-none absolute right-4 text-sm text-mute">{trailing}</span>}
      </div>
    </FieldShell>
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: ReactNode;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, hint, error, className, id, ...props }, ref) {
  const inputId = id ?? props.name;
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId} className={className}>
      <textarea ref={ref} id={inputId} aria-invalid={!!error} className={cn(control, 'min-h-28 py-3 leading-relaxed')} {...props} />
    </FieldShell>
  );
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: ReactNode;
  error?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, hint, error, options, className, id, ...props }, ref) {
  const inputId = id ?? props.name;
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId} className={className}>
      <select ref={ref} id={inputId} aria-invalid={!!error} className={cn(control, 'h-12 appearance-none pr-10')} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
});
