import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, LogOut, Menu, X } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { useAuthStore } from '@/stores/authStore';
import { logout } from '@/api/auth';
import { useManagerOverview } from '@/api/manage';
import { LanguageToggle, LocaleScope, useMessages } from '@/i18n';
import { cn } from '@/lib/cn';
import { BuildBadge } from './BuildBadge';
import { navigationFor, type NavSection } from './navigation';

function Sidebar({ sections, onNavigate }: { sections: NavSection[]; onNavigate?: () => void }) {
  const user = useAuthStore((s) => s.user)!;
  const isStaff = user.role !== 'INVESTOR';
  const { data: queues } = useManagerOverview(isStaff);
  const navigate = useNavigate();
  const m = useMessages();

  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-7 pb-8">
        <Logo light to="/" />
      </div>
      <nav className="flex-1 space-y-7 overflow-y-auto px-3">
        {sections.map((section, i) => (
          <div key={section.title ?? i}>
            {section.title && <div className="eyebrow mb-2 px-3 text-paper/35">{m.appNav[section.title]}</div>}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const count = item.badge && queues ? (queues[item.badge] as number) : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[14px] font-medium transition-colors',
                        isActive ? 'text-ink' : 'text-paper/60 hover:bg-paper/[0.05] hover:text-paper',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="nav-active"
                            className="absolute inset-0 rounded-2xl bg-paper"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          />
                        )}
                        <item.icon className={cn('relative size-[18px]', isActive ? 'text-brass-deep' : '')} strokeWidth={1.8} />
                        <span className="relative flex-1">{m.appNav[item.label]}</span>
                        {count > 0 && <span className="relative rounded-full bg-terra px-2 py-0.5 text-[11px] font-semibold text-paper">{count}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-3xl bg-paper/[0.05] p-4">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-brass to-terra font-display text-lg text-ink">
            {user.fullName.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-paper">{user.fullName}</div>
            <div className="truncate text-xs text-paper/45">{m.role[user.role]}</div>
          </div>
        </div>
        {!isStaff && <LanguageToggle tone="dark" className="mt-3 w-full [&>button]:flex-1" layoutId="lang-sidebar" />}
        <div className="mt-3 flex gap-2">
          <Link to="/" className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-paper/[0.06] py-2 text-xs text-paper/70 hover:text-paper">
            <ExternalLink className="size-3.5" /> {m.appNav.site}
          </Link>
          <button
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-paper/[0.06] py-2 text-xs text-paper/70 hover:text-paper"
          >
            <LogOut className="size-3.5" /> {m.appNav.signOut}
          </button>
        </div>
      </div>
      <div className="px-4 pb-3">
        <BuildBadge />
      </div>
    </div>
  );
}

/**
 * Signed-in layout. The investor portal follows the visitor's language; the manager and admin
 * consoles are always English.
 */
export function AppShell() {
  const user = useAuthStore((s) => s.user)!;
  if (user.role !== 'INVESTOR') {
    return (
      <LocaleScope locale="en">
        <Shell />
      </LocaleScope>
    );
  }
  return <Shell />;
}

function Shell() {
  const user = useAuthStore((s) => s.user)!;
  const m = useMessages();
  const sections = navigationFor(user.role);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen bg-cream">
      <aside className="grain fixed inset-y-0 left-0 z-40 hidden w-[272px] bg-ink lg:block">
        <Sidebar sections={sections} />
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-ink/[0.06] bg-cream/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Logo />
        <div className="flex items-center gap-2">
          {user.role === 'INVESTOR' && <LanguageToggle layoutId="lang-topbar" />}
          <button onClick={() => setOpen(true)} className="rounded-full p-2" aria-label={m.appNav.openNavigation}>
            <Menu className="size-6" />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.aside
              className="grain absolute inset-y-0 left-0 w-[290px] bg-ink"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              <button
                onClick={() => setOpen(false)}
                className="absolute top-6 right-4 z-10 rounded-full p-2 text-paper/70"
                aria-label={m.appNav.closeNavigation}
              >
                <X className="size-5" />
              </button>
              <Sidebar sections={sections} onNavigate={() => setOpen(false)} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="lg:pl-[272px]">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-[1400px] px-4 py-8 md:px-8 md:py-10 xl:px-12"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  );
}
