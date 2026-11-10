import { lazy, Suspense, useEffect, useState } from 'react';
import { useFestivalSettings } from '@/api/public';
import { isStaffPath, useRouterPath, type RouterLike } from '@/lib/routerPath';
import { activeFestival, isFestivalId, todayInIndia, type FestivalId } from './calendar';
import { useFestivalPreview } from './preview';
import type { Area } from './Stage';

// The looks themselves load only on a festival day (or for a preview).
const FestivalStage = lazy(async () => ({ default: (await import('./Stage')).FestivalStage }));

const areaOf = (path: string): Area => (isStaffPath(path) ? 'console' : /^\/(app|account)(\/|$)/.test(path) ? 'investor' : 'public');

/**
 * Puts today's festival look on the site: on the public pages, in the investor app when the admin allows it, and
 * never in the staff consoles (except an admin's preview). `?festival=<id>` shows any look on a public page, so an
 * admin can see it on the real site.
 */
export function FestivalLayer({ router }: { router: RouterLike }) {
  const path = useRouterPath(router);
  const { data: settings } = useFestivalSettings();
  const previewId = useFestivalPreview((s) => s.id);
  const setPreview = useFestivalPreview((s) => s.setId);
  const [linked, setLinked] = useState<FestivalId | null>(() => {
    const id = new URLSearchParams(location.search).get('festival');
    return isFestivalId(id) ? id : null;
  });
  const [today, setToday] = useState(todayInIndia);

  // Festivals change at midnight in India.
  useEffect(() => {
    const timer = setInterval(() => setToday(todayInIndia()), 10 * 60_000);
    return () => clearInterval(timer);
  }, []);

  const area = areaOf(path);
  let id: FestivalId | null = null;
  let stop: (() => void) | null = null;
  if (previewId) {
    id = previewId;
    stop = () => setPreview(null);
  } else if (linked && area !== 'console') {
    id = linked;
    stop = () => setLinked(null);
  } else if (settings && (area === 'public' || (area === 'investor' && settings.investorApp))) {
    id = activeFestival(settings, today)?.id ?? null;
  }
  if (!id) return null;

  const all = !!stop || !settings;
  return (
    <Suspense fallback={null}>
      <FestivalStage
        key={id}
        id={id}
        area={area}
        colours={all || settings!.colours}
        effects={all || settings!.effects}
        greeting={(all || settings!.greeting) && !path.startsWith('/f/')}
        preview={stop ? { onStop: stop } : undefined}
      />
    </Suspense>
  );
}
