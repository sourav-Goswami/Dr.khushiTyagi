import { motion } from 'motion/react';

/** Full-page loader: the Mitti mark drawing itself. */
export function PageLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <svg viewBox="0 0 64 64" className="size-14">
        <motion.path
          d="M14 44c6-14 12-21 18-21s12 7 18 21"
          fill="none"
          stroke="var(--color-brass)"
          strokeWidth="4"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle cx="32" cy="17" r="4" fill="var(--color-terra)" animate={{ scale: [0.6, 1, 0.6] }} transition={{ duration: 1.6, repeat: Infinity }} />
      </svg>
    </div>
  );
}
