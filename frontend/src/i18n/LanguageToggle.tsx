import { motion } from 'motion/react';
import { useLocaleStore } from './localeStore';
import { dictionaries, LOCALES } from './locales';
import { useMessages } from './context';
import { cn } from '@/lib/cn';

/** EN | हिं segmented switch. `tone="dark"` for use on ink backgrounds. */
export function LanguageToggle({ tone = 'light', className, layoutId = 'lang-toggle' }: { tone?: 'light' | 'dark'; className?: string; layoutId?: string }) {
  const { locale, setLocale } = useLocaleStore();
  const m = useMessages();
  const dark = tone === 'dark';
  return (
    <div
      role="radiogroup"
      aria-label={m.common.language}
      className={cn('inline-flex rounded-full p-0.5', dark ? 'bg-paper/10 ring-1 ring-paper/15' : 'bg-ink/[0.05] ring-1 ring-ink/10', className)}
    >
      {LOCALES.map((option) => {
        const active = option === locale;
        return (
          <button
            key={option}
            role="radio"
            aria-checked={active}
            aria-label={dictionaries[option].meta.languageName}
            lang={dictionaries[option].meta.htmlLang}
            onClick={() => setLocale(option)}
            className={cn(
              'relative min-w-10 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
              active ? (dark ? 'text-ink' : 'text-paper') : dark ? 'text-paper/65 hover:text-paper' : 'text-mute hover:text-ink',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className={cn('absolute inset-0 rounded-full', dark ? 'bg-paper' : 'bg-ink')}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{dictionaries[option].meta.shortName}</span>
          </button>
        );
      })}
    </div>
  );
}
