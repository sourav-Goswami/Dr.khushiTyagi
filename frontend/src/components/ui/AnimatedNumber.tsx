import { useEffect, useRef } from 'react';
import { animate, useInView, useMotionValue } from 'motion/react';

interface AnimatedNumberProps {
  value: number;
  format: (n: number) => string;
  duration?: number;
  className?: string;
}

/** Counts up to `value` the first time it scrolls into view, then tweens between later values. */
export function AnimatedNumber({ value, format, duration = 1.6, className }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const motionValue = useMotionValue(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(motionValue, value, { duration, ease: [0.16, 1, 0.3, 1] });
    return controls.stop;
  }, [inView, value, duration, motionValue]);

  useEffect(
    () =>
      motionValue.on('change', (latest) => {
        if (ref.current) ref.current.textContent = format(latest);
      }),
    [motionValue, format],
  );

  return (
    <span ref={ref} className={className}>
      {format(0)}
    </span>
  );
}
