import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Download, ExternalLink, FileText, ScrollText, X } from 'lucide-react';
import { useLocalized, useMessages } from '@/i18n';
import { rich } from '@/lib/rich';
import { cn } from '@/lib/cn';
import type { FooterLink } from '@/types/api';

/**
 * A footer link's text (a policy, a disclosure) or its PDF, in a sheet over the page. The text sheet tracks how far
 * you've read; a PDF opens in the browser's own viewer, or as a card with an Open button on phones, whose browsers
 * can't show a PDF inside a page.
 */
export function FooterDocument({ link, onClose }: { link: FooterLink | null; onClose: () => void }) {
  useEffect(() => {
    if (!link) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [link, onClose]);

  return createPortal(
    <AnimatePresence>
      {link && (
        <motion.div
          key={link.id}
          className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
        >
          <motion.div className="absolute inset-0 bg-ink/60 backdrop-blur-md" onClick={onClose} />
          <Sheet link={link} onClose={onClose} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Sheet({ link, onClose }: { link: FooterLink; onClose: () => void }) {
  const tx = useLocalized();
  const t = useMessages().footerDocs;
  const scroller = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const { scrollYProgress } = useScroll({ container: scroller });
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 28 });
  const title = tx(link.label);
  const isFile = link.kind === 'FILE';

  useEffect(() => closeRef.current?.focus({ preventScroll: true }), []);

  return (
    <motion.div
      initial={{ y: 80, opacity: 0, scale: 0.96, rotateX: 8 }}
      animate={{ y: 0, opacity: 1, scale: 1, rotateX: 0 }}
      exit={{ y: 60, opacity: 0, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      style={{ transformPerspective: 1200 }}
      className={cn(
        'relative flex w-full max-w-3xl flex-col overflow-hidden rounded-t-[30px] bg-paper shadow-[0_40px_120px_-30px_rgba(0,0,0,0.6)] sm:rounded-[30px]',
        // A PDF viewer needs the room; text takes only what it needs.
        isFile ? 'h-[92dvh] sm:h-[86dvh]' : 'max-h-[92dvh] sm:max-h-[86dvh]',
      )}
    >
      {!isFile && (
        <motion.div
          className="absolute inset-x-0 top-0 z-20 h-1 origin-left bg-gradient-to-r from-brass via-brass-light to-brass"
          style={{ scaleX: progress }}
        />
      )}

      <header className="relative overflow-hidden border-b border-ink/[0.07] px-6 pt-7 pb-5 sm:px-10">
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 grid size-48 place-items-center rounded-full border border-brass/25"
          initial={{ rotate: -40, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="size-36 rounded-full border border-dashed border-brass/30" />
        </motion.div>
        <div className="relative flex items-start gap-4">
          <motion.span
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.1 }}
            className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-brass-light"
          >
            {isFile ? <FileText className="size-5" /> : <ScrollText className="size-5" />}
          </motion.span>
          <div className="min-w-0 flex-1">
            <div className="eyebrow text-brass-deep">MittiMoney</div>
            <h2 className="mt-1 font-display text-[clamp(26px,4vw,36px)] leading-tight text-ink">{title}</h2>
            {link.updated && <p className="mt-1 text-[12.5px] text-mute">{t.updated(link.updated)}</p>}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-ink/[0.05] text-ink transition hover:rotate-90 hover:bg-ink hover:text-paper"
          >
            <X className="size-5" />
          </button>
        </div>
        {isFile && link.fileUrl && (
          <div className="relative mt-4 flex flex-wrap gap-2">
            <a
              href={link.fileUrl}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] text-paper transition hover:bg-ink-soft"
            >
              <ExternalLink className="size-3.5" /> {t.openTab}
            </a>
            <a
              href={link.fileUrl}
              download={link.fileName || `${title}.pdf`}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2 text-[13px] text-ink transition hover:border-ink/40"
            >
              <Download className="size-3.5" /> {t.download}
            </a>
          </div>
        )}
      </header>

      {isFile ? (
        <PdfBody link={link} title={title} />
      ) : (
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-8 sm:px-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="mx-auto max-w-2xl text-[15.5px] leading-[1.75] text-umber [&_a]:text-brass-deep [&_a]:underline [&_li]:my-1 [&_p]:mb-4 [&_strong]:text-ink"
          >
            {rich(tx(link.body), { block: true })}
          </motion.div>
          <div className="mx-auto mt-10 flex max-w-2xl items-center gap-3 text-[12px] text-mute">
            <span className="h-px flex-1 bg-ink/10" />
            {t.end}
            <span className="h-px flex-1 bg-ink/10" />
          </div>
        </div>
      )}
    </motion.div>
  );
}

function PdfBody({ link, title }: { link: FooterLink; title: string }) {
  const t = useMessages().footerDocs;
  return (
    <div className="relative flex-1 bg-sand/60">
      {/* Phones can't show a PDF inside a page: a card that opens it instead. */}
      <div className="grid h-full place-items-center p-8 text-center md:hidden">
        <div>
          <motion.div
            initial={{ y: 20, rotate: -6, opacity: 0 }}
            animate={{ y: 0, rotate: -3, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 16 }}
            className="relative mx-auto h-44 w-36 rounded-2xl bg-paper p-4 text-left shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]"
          >
            <span className="absolute top-0 right-0 size-8 rounded-tr-2xl rounded-bl-2xl bg-sand" />
            <span className="absolute top-3 left-3 rounded-md bg-rust px-1.5 py-0.5 text-[10px] font-bold text-paper">PDF</span>
            <div className="mt-10 space-y-1.5">
              {[0.9, 0.7, 0.8, 0.6, 0.75].map((w, i) => (
                <div key={i} className="h-1.5 rounded-full bg-ink/10" style={{ width: `${w * 100}%` }} />
              ))}
            </div>
          </motion.div>
          <p className="mt-6 text-[14px] text-umber">{link.fileName || title}</p>
          <a
            href={link.fileUrl}
            target="_blank"
            rel="noopener"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-[14px] text-paper"
          >
            <ExternalLink className="size-4" /> {t.openTab}
          </a>
        </div>
      </div>
      <iframe title={title} src={`${link.fileUrl}#navpanes=0&view=FitH`} className={cn('absolute inset-0 hidden size-full md:block')} />
    </div>
  );
}
