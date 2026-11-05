import { useEffect, useState } from 'react';

/** The current time, refreshed every {@code everyMs} — for counters that tick ("on this page for 2m 14s"). */
export function useNow(everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}
