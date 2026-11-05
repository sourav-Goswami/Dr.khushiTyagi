import { type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bold, Eye, Italic, Link2, List, Sparkles } from 'lucide-react';
import { cn } from '@/lib/cn';
import { hasFormatting, rich } from '@/lib/rich';
import type { FormatAction } from './formatting';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const mod = isMac ? '⌘' : 'Ctrl+';

/** The B · I · gold · link (· bullets) buttons. They keep the cursor in the box while you click them. */
export function FormatToolbar({ run, multiline, className }: { run: (a: FormatAction) => void; multiline?: boolean; className?: string }) {
  const buttons: { action: FormatAction; label: string; icon: ReactNode; keys?: string }[] = [
    { action: 'bold', label: 'Bold', icon: <Bold className="size-3.5" strokeWidth={2.6} />, keys: `${mod}B` },
    { action: 'italic', label: 'Italic', icon: <Italic className="size-3.5" />, keys: `${mod}I` },
    { action: 'gold', label: 'Gold highlight', icon: <Sparkles className="size-3.5" />, keys: `${mod}E` },
    { action: 'link', label: 'Link', icon: <Link2 className="size-3.5" />, keys: `${mod}K` },
  ];
  if (multiline) buttons.push({ action: 'bullets', label: 'Bullet list', icon: <List className="size-3.5" /> });
  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className={cn('flex items-center gap-0.5 rounded-full border border-ink/10 bg-paper p-0.5 shadow-sm', className)}
    >
      {buttons.map((b) => (
        <button
          key={b.action}
          type="button"
          title={b.keys ? `${b.label} (${b.keys})` : b.label}
          aria-label={b.label}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => run(b.action)}
          className={cn(
            'grid size-7 place-items-center rounded-full text-umber transition hover:bg-ink hover:text-paper active:scale-90',
            b.action === 'gold' && 'text-brass-deep hover:bg-gradient-to-br hover:from-brass-light hover:to-terra hover:text-ink',
          )}
        >
          {b.icon}
        </button>
      ))}
    </div>
  );
}

/** How formatted text will read on the site — shown only once something is actually formatted. */
export function FormatPreview({ values, multiline }: { values: { en?: string | null; hi?: string | null }; multiline?: boolean }) {
  const bulleted = (t?: string | null) => !!multiline && !!t && /^\s*[-•]\s/m.test(t);
  const show = [values.en, values.hi].some((t) => hasFormatting(t) || bulleted(t));
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <div className="mt-1 rounded-2xl border border-dashed border-brass/40 bg-gradient-to-br from-cream to-sand/60 px-4 py-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.14em] text-brass-deep uppercase">
              <Eye className="size-3" /> Preview
            </div>
            <div className="grid gap-2 text-[14px] leading-relaxed text-ink">
              {(['en', 'hi'] as const).map((lang) =>
                values[lang]?.trim() ? (
                  <div key={lang} lang={lang} className="flex gap-2.5">
                    <span
                      className={cn(
                        'mt-0.5 h-fit shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                        lang === 'en' ? 'bg-ink text-paper' : 'bg-brass/25 text-brass-deep',
                      )}
                    >
                      {lang === 'en' ? 'EN' : 'हि'}
                    </span>
                    <div className="min-w-0">{rich(values[lang], { block: multiline })}</div>
                  </div>
                ) : null,
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
