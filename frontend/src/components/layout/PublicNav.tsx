import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { homeFor } from '@/api/auth';
import { cn } from '@/lib/cn';
import { LanguageToggle } from '@/i18n';
import { useSection, useSectionVisible } from '@/site/useSite';
import { rich } from '@/lib/rich';

export function PublicNav() {
  const m = { nav: useSection('nav') };
  const shown = useSectionVisible();
  const links = [
    { to: '/properties', label: m.nav.properties },
    shown('how') && { to: '/#how-it-works', label: m.nav.howItWorks },
    shown('calculator') && { to: '/#returns', label: m.nav.returns },
    shown('faq') && { to: '/#faq', label: m.nav.faq },
  ].filter((link): link is { to: string; label: string } => !!link);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  // The menu is open on the page it was opened from; navigating anywhere closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const user = useAuthStore((s) => s.user);
  const overHero = pathname === '/' && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6">
      <motion.nav
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'mx-auto flex h-16 max-w-7xl items-center justify-between rounded-full px-4 transition-all duration-500 md:px-6',
          overHero
            ? 'bg-transparent'
            : 'border border-ink/[0.06] bg-paper/80 shadow-[0_12px_40px_-24px_color-mix(in_srgb,var(--color-ink)_45%,transparent)] backdrop-blur-xl',
        )}
      >
        <Logo light={overHero} />
        <div className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={cn(
                'rounded-full px-4 py-2 text-[13.5px] font-medium transition-colors',
                overHero ? 'text-paper/75 hover:text-paper' : 'text-mute hover:text-ink',
              )}
            >
              {rich(link.label, { links: false })}
            </NavLink>
          ))}
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          <LanguageToggle tone={overHero ? 'dark' : 'light'} layoutId="lang-nav" />
          {user ? (
            <Link to={homeFor(user)}>
              <Button variant={overHero ? 'light' : 'primary'} size="sm" iconRight={<ArrowUpRight className="size-4" />}>
                {m.nav.openDashboard}
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login" className={cn('px-3 text-[13.5px] font-medium', overHero ? 'text-paper/80 hover:text-paper' : 'text-ink')}>
                {m.nav.signIn}
              </Link>
              <Link to="/signup">
                <Button variant={overHero ? 'brass' : 'primary'} size="sm" iconRight={<ArrowUpRight className="size-4" />}>
                  {m.nav.startInvesting}
                </Button>
              </Link>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageToggle tone={overHero ? 'dark' : 'light'} layoutId="lang-nav-mobile" />
          <button className={cn('rounded-full p-2', overHero ? 'text-paper' : 'text-ink')} onClick={() => setOpenOn(pathname)} aria-label={m.nav.openMenu}>
            <Menu className="size-6" />
          </button>
        </div>
      </motion.nav>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-ink p-6 text-paper lg:hidden"
            initial={{ clipPath: 'circle(0% at 95% 5%)' }}
            animate={{ clipPath: 'circle(150% at 95% 5%)' }}
            exit={{ clipPath: 'circle(0% at 95% 5%)' }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex items-center justify-between">
              <Logo light />
              <button onClick={() => setOpenOn(null)} aria-label={m.nav.closeMenu} className="rounded-full p-2">
                <X className="size-6" />
              </button>
            </div>
            <div className="mt-16 flex flex-col gap-2">
              {links.map((link, i) => (
                <motion.div key={link.to} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.06 }}>
                  <Link to={link.to} className="font-display text-[36px] leading-tight text-paper/90 hover:text-brass">
                    {rich(link.label, { links: false })}
                  </Link>
                </motion.div>
              ))}
            </div>
            <div className="mt-auto flex flex-col gap-3">
              {user ? (
                <Link to={homeFor(user)}>
                  <Button variant="brass" size="lg" className="w-full">
                    {m.nav.openDashboard}
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/signup">
                    <Button variant="brass" size="lg" className="w-full">
                      {m.nav.startInvesting}
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="lg" className="w-full border-paper/20 text-paper">
                      {m.nav.signIn}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
