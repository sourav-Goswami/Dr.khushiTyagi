import { motion } from 'motion/react';
import { cn } from '@/lib/cn';

/** Funding bar: solid for sold units, hatched for units reserved by pending subscriptions. */
export function ProgressBar({ value, reserved = 0, className, dark }: { value: number; reserved?: number; className?: string; dark?: boolean }) {
  return (
    <div className={cn('relative h-1.5 w-full overflow-hidden rounded-full', dark ? 'bg-paper/15' : 'bg-ink/[0.08]', className)}>
      {reserved > value && (
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-[repeating-linear-gradient(45deg,color-mix(in_srgb,var(--color-brass)_50%,transparent)_0_4px,transparent_4px_8px)]"
          initial={{ width: 0 }}
          whileInView={{ width: `${Math.min(reserved, 100)}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        />
      )}
      <motion.div
        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-brass-deep via-brass to-terra"
        initial={{ width: 0 }}
        whileInView={{ width: `${Math.min(value, 100)}%` }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
      />
    </div>
  );
}
