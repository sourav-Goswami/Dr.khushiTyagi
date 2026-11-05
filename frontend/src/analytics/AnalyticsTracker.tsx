import { useEffect } from 'react';
import { isStaffPath, useRouterPath, type RouterLike } from '@/lib/routerPath';
import { useAuthStore } from '@/stores/authStore';
import { tracker } from './tracker';

/**
 * Feeds page changes to the tracker — once the session check has finished (so staff are known before anything is
 * sent), and never for staff or on staff pages.
 */
export function AnalyticsTracker({ router }: { router: RouterLike }) {
  const pathname = useRouterPath(router);
  const role = useAuthStore((s) => s.user?.role);
  const bootstrapping = useAuthStore((s) => s.bootstrapping);
  const enabled = !bootstrapping && role !== 'ADMIN' && role !== 'MANAGER' && !isStaffPath(pathname);

  useEffect(() => {
    tracker.setEnabled(enabled);
    if (enabled) tracker.pageView(pathname);
  }, [enabled, pathname]);

  return null;
}
