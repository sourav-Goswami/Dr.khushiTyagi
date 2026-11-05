import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import Lenis from 'lenis';

/**
 * Inertial scrolling for the marketing site. On navigation it either scrolls to the `#hash` target
 * (waiting for lazily rendered sections to mount) or resets to the top.
 */
export function SmoothScroll() {
  const { pathname, hash } = useLocation();
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const instance = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.current = instance;
    let frame = requestAnimationFrame(function raf(time) {
      instance.raf(time);
      frame = requestAnimationFrame(raf);
    });
    return () => {
      cancelAnimationFrame(frame);
      instance.destroy();
      lenis.current = null;
    };
  }, []);

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      lenis.current?.scrollTo(0, { immediate: true });
      return;
    }
    let attempts = 0;
    const timer = setInterval(() => {
      const target = document.getElementById(hash.slice(1));
      if (target || ++attempts > 40) {
        clearInterval(timer);
        if (!target) return;
        if (lenis.current) lenis.current.scrollTo(target, { offset: -20 });
        else target.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
    return () => clearInterval(timer);
  }, [pathname, hash]);

  return null;
}
