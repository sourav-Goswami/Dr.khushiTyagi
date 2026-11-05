import { useSyncExternalStore } from 'react';

/** The slice of the data router that components outside <RouterProvider> need: where the visitor is, and changes. */
export interface RouterLike {
  subscribe: (listener: () => void) => () => void;
  state: { location: { pathname: string } };
}

/** The current pathname, for components mounted next to the router rather than inside it. */
export function useRouterPath(router: RouterLike): string {
  return useSyncExternalStore(router.subscribe, () => router.state.location.pathname);
}

/** The staff consoles: English-only, never interrupted by visitor prompts, never tracked. */
export const isStaffPath = (pathname: string) => /^\/(manage|admin)(\/|$)/.test(pathname);
