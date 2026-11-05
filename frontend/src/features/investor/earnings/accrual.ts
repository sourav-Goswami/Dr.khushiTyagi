import { useEffect, useState } from 'react';
import type { EarningsSummary } from '@/types/api';

const DAY_MS = 86_400_000;

/**
 * Rent accrued since the last nightly credit: `dailyRate × elapsed days`. Capped at two days so a late-running
 * job never shows more than the investor will actually be credited.
 */
export function accruedSince(summary: EarningsSummary, now = Date.now()): number {
  const elapsed = Math.max(0, now - new Date(summary.accruingSince).getTime());
  return summary.dailyRate * Math.min(elapsed / DAY_MS, 2);
}

export interface DayProgress {
  /** Share of the current earning day that has passed (0–1). */
  fraction: number;
  hoursLeft: number;
  minutesLeft: number;
  /** Past midnight but the nightly credit hasn't landed yet. */
  overdue: boolean;
}

function dayProgress(summary: EarningsSummary, now: number): DayProgress {
  const elapsed = Math.max(0, now - new Date(summary.accruingSince).getTime());
  const left = Math.max(0, DAY_MS - elapsed);
  return {
    fraction: Math.min(1, elapsed / DAY_MS),
    hoursLeft: Math.floor(left / 3_600_000),
    minutesLeft: Math.floor((left % 3_600_000) / 60_000),
    overdue: elapsed >= DAY_MS,
  };
}

/** Slow-moving companion to the live counter: refreshed every 20 seconds. */
export function useDayProgress(summary: EarningsSummary | undefined): DayProgress | undefined {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  return summary ? dayProgress(summary, now) : undefined;
}
