import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'brass' | 'outline' | 'ghost' | 'danger' | 'light';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:bg-ink-soft shadow-[0_10px_30px_-12px_color-mix(in_srgb,var(--color-ink)_60%,transparent)]',
  brass: 'bg-brass text-ink hover:bg-brass-light shadow-[0_10px_30px_-12px_color-mix(in_srgb,var(--color-brass)_80%,transparent)]',
  outline: 'border border-ink/15 bg-transparent text-ink hover:border-ink/40 hover:bg-ink/[0.03]',
  ghost: 'bg-transparent text-ink hover:bg-ink/5',
  danger: 'bg-rust text-paper hover:bg-rust/90',
  light: 'bg-paper text-ink hover:bg-white',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-14 px-7 text-[15px] gap-2.5',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, iconRight, className, children, disabled, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'group relative inline-flex items-center justify-center rounded-full font-medium tracking-tight whitespace-nowrap',
        'transition-all duration-300 ease-out-expo active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
      {iconRight && <span className="transition-transform duration-300 group-hover:translate-x-0.5">{iconRight}</span>}
    </button>
  );
});
