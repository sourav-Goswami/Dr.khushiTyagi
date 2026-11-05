import { useEffect } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { useBrand } from '@/site/useSite';

/** The MittiMoney "M" mark. Admins can replace it in Site content → Brand. */
export function LogoMark({ className }: { className?: string }) {
  const { markUrl } = useBrand();
  return <img src={markUrl} alt="" aria-hidden className={cn('h-8 w-auto select-none', className)} draggable={false} />;
}

/** The horizontal lockup; `light` uses the version for dark backgrounds. */
export function Logo({ light, to = '/', className }: { light?: boolean; to?: string; className?: string }) {
  const { logoUrl, logoLightUrl } = useBrand();
  return (
    <Link to={to} className={cn('group flex shrink-0 items-center', className)} aria-label="MittiMoney home">
      <img
        src={light ? logoLightUrl : logoUrl}
        alt="MittiMoney"
        draggable={false}
        className="h-7 w-auto select-none transition-transform duration-500 group-hover:scale-[1.03] md:h-8"
      />
    </Link>
  );
}

/** The stacked lockup (mark above the wordmark), for welcome moments. */
export function LogoStacked({ light, className }: { light?: boolean; className?: string }) {
  const { stackedUrl, stackedLightUrl } = useBrand();
  return <img src={light ? stackedLightUrl : stackedUrl} alt="MittiMoney" draggable={false} className={cn('h-20 w-auto select-none', className)} />;
}

/** Keeps the browser-tab icon in step with the brand artwork. */
export function BrandFavicon() {
  const { faviconUrl } = useBrand();
  useEffect(() => {
    const links = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]');
    links.forEach((link) => {
      if (!link.dataset.builtIn) link.dataset.builtIn = link.href;
      link.href = faviconUrl === '/favicon-32.png' ? link.dataset.builtIn : faviconUrl;
    });
  }, [faviconUrl]);
  return null;
}
