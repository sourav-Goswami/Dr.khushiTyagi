import { motion } from 'motion/react';
import { cn } from '@/lib/cn';

interface TabsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  items: { value: T; label: string; count?: number }[];
  className?: string;
  layoutId?: string;
}

/** Segmented control with a sliding pill. */
export function Tabs<T extends string>({ value, onChange, items, className, layoutId = 'tabs' }: TabsProps<T>) {
  return (
    <div className={cn('no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-ink/10 bg-paper/70 p-1', className)}>
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative shrink-0 rounded-full px-4 py-2 text-[13px] font-medium transition-colors',
              active ? 'text-paper' : 'text-mute hover:text-ink',
            )}
          >
            {active && (
              <motion.span layoutId={layoutId} className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />
            )}
            <span className="relative flex items-center gap-1.5">
              {item.label}
              {item.count !== undefined && item.count > 0 && (
                <span className={cn('rounded-full px-1.5 text-[10.5px]', active ? 'bg-paper/20' : 'bg-terra text-paper')}>{item.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
