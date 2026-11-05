import { useEffect } from 'react';
import { useLocaleStore } from '@/i18n/localeStore';
import { useRouterPath, type RouterLike } from '@/lib/routerPath';

/** The page and language whose tags are in `<head>`: on first load, whatever nginx put there. */
let shown: string | null = document.querySelector('meta[name="robots"][data-seo]')
  ? `${location.pathname}|${new URLSearchParams(location.search).get('lang') === 'hi' ? 'hi' : 'en'}`
  : null;
let latest = 0;

/**
 * Keeps the page's search and link-preview tags (title, description, canonical, structured data…) right as
 * visitors move around the app or switch language. The tags come from the same API nginx includes on a full page
 * load (`/api/public/seo/head/<path>`), so both always agree.
 */
export function SeoSync({ router }: { router: RouterLike }) {
  const pathname = useRouterPath(router);
  const locale = useLocaleStore((s) => s.locale);

  useEffect(() => {
    const key = `${pathname}|${locale}`;
    if (key === shown) return;
    const request = ++latest;
    fetch(`/api/public/seo/head${pathname}${locale === 'hi' ? '?lang=hi' : ''}`, { credentials: 'omit' })
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then((html) => {
        if (request !== latest) return;
        const template = document.createElement('template');
        template.innerHTML = html;
        document.head.querySelectorAll('[data-seo]').forEach((node) => node.remove());
        document.head.append(...template.content.children);
        shown = key;
      })
      .catch(() => {
        // Keep the current tags; the next navigation tries again.
      });
  }, [pathname, locale]);

  return null;
}
