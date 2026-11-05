import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { LogoStacked } from '@/components/brand/Logo';
import { isStaffPath, useRouterPath, type RouterLike } from '@/lib/routerPath';
import { dictionaries, LOCALES, type Locale } from './locales';
import { useLocaleStore } from './localeStore';

const GLYPH: Record<Locale, string> = { en: 'Aa', hi: 'अ' };

/**
 * Asks first-time visitors which language they want. Both languages are shown side by side, each in its own
 * script, with the browser's language pre-selected. The choice is remembered and can be changed from the menu.
 */
export function LanguagePicker({ router }: { router: RouterLike }) {
  const { locale, chosen, setLocale } = useLocaleStore();
  const pathname = useRouterPath(router);
  const [highlight, setHighlight] = useState<Locale>(locale);
  // Staff consoles are English-only, so the picker never interrupts them.
  const open = !chosen && !isStaffPath(pathname);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-ink/70 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="language-picker-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.1 }}
            className="grain relative w-full max-w-xl overflow-hidden rounded-[32px] bg-paper p-7 text-center shadow-[0_40px_120px_-30px_rgba(0,0,0,0.6)] md:p-10"
          >
            <div className="absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full bg-brass/25 blur-3xl" />
            <div className="relative">
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.25, type: 'spring' }}
                className="flex justify-center"
              >
                <LogoStacked className="h-16" />
              </motion.div>
              <h2 id="language-picker-title" className="mt-5 font-display text-[24px] leading-tight text-ink md:text-[30px]">
                <span lang="hi" className="block">
                  {dictionaries.hi.languagePicker.title}
                </span>
                <span lang="en" className="mt-1 block text-[0.7em] text-mute">
                  {dictionaries.en.languagePicker.title}
                </span>
              </h2>

              <div className="mt-8 grid gap-3 sm:grid-cols-2" role="radiogroup">
                {(['hi', ...LOCALES.filter((l) => l !== 'hi')] as Locale[]).map((option, i) => {
                  const d = dictionaries[option];
                  const active = highlight === option;
                  return (
                    <motion.button
                      key={option}
                      role="radio"
                      aria-checked={active}
                      lang={d.meta.htmlLang}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + i * 0.08 }}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      onMouseEnter={() => setHighlight(option)}
                      onFocus={() => setHighlight(option)}
                      onClick={() => setLocale(option)}
                      className={cn(
                        'group relative flex flex-col items-start rounded-[24px] p-5 text-left ring-1 transition-colors',
                        active ? 'bg-ink text-paper ring-ink' : 'bg-sand/60 text-ink ring-ink/10 hover:ring-brass',
                      )}
                    >
                      <span className={cn('font-display text-[38px] leading-none', active ? 'text-brass-light' : 'text-brass-deep')}>{GLYPH[option]}</span>
                      <span className="mt-4 text-[19px] font-semibold">{d.meta.languageName}</span>
                      <span className={cn('mt-1 text-[13px]', active ? 'text-paper/60' : 'text-mute')}>{d.languagePicker.sample}</span>
                      <span
                        className={cn(
                          'absolute top-4 right-4 grid size-7 place-items-center rounded-full transition',
                          active ? 'bg-brass text-ink' : 'bg-paper text-transparent ring-1 ring-ink/10',
                        )}
                      >
                        <Check className="size-4" />
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <p className="mt-6 text-[12.5px] text-mute">
                <span lang="hi">{dictionaries.hi.languagePicker.subtitle}</span>
                <span className="mx-2 text-ink/20">·</span>
                <span lang="en">{dictionaries.en.languagePicker.subtitle}</span>
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
