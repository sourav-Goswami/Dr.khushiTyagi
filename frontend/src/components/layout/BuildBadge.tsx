import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, Check, Copy, RefreshCw } from 'lucide-react';
import { useServerBuild } from '@/api/public';
import { useMessages } from '@/i18n';
import { cn } from '@/lib/cn';
import { dateTime, relativeTime } from '@/lib/format';

function stamped(name: string, fallback: string): string {
  const value = document.querySelector(`meta[name="build-${name}"]`)?.getAttribute('content');
  return !value || value.startsWith('__') ? fallback : value;
}

const PAGE = { number: stamped('number', 'dev'), sha: stamped('sha', 'dev'), time: stamped('time', '') };

const tag = (number: string) => (/^\d+$/.test(number) ? `#${number}` : number);

type Sync = 'match' | 'newer' | 'mismatch' | 'unknown';

/** Shows which build is live, so a deployment can be checked at a glance. Click for the website and server builds. */
export function BuildBadge({ className, popoverClassName = 'left-0' }: { className?: string; popoverClassName?: string }) {
  const t = useMessages().build;
  const { data: server, isError, refetch } = useServerBuild();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const sync: Sync = !server ? 'unknown' : server.number === PAGE.number ? 'match' : Number(server.number) > Number(PAGE.number) ? 'newer' : 'mismatch';

  const dot = { match: 'bg-glow', newer: 'bg-brass-light', mismatch: 'bg-terra', unknown: 'bg-paper/40' }[sync];
  const message = { match: t.inSync, newer: t.newer, mismatch: t.behind, unknown: isError ? t.serverUnknown : '' }[sync];
  const time = server?.time || PAGE.time;

  const copy = async () => {
    await navigator.clipboard?.writeText(`${tag(PAGE.number)} ${PAGE.sha}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div ref={root} data-nosnippet className={cn('relative inline-block', className)}>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={t.details}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className={cn('absolute bottom-full z-50 mb-2.5 w-[252px] rounded-3xl bg-paper p-4 text-ink shadow-2xl ring-1 ring-ink/10', popoverClassName)}
          >
            <div className="flex items-center">
              <Node label={t.website} value={tag(PAGE.number)} />
              <div className="relative mx-2 flex h-7 flex-1 items-center justify-center">
                <motion.span
                  className={cn(
                    'absolute inset-x-0 top-1/2 h-0.5 origin-left -translate-y-1/2 rounded-full',
                    sync === 'match' ? 'bg-moss/40' : 'bg-amber-ink/40',
                  )}
                  initial={reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                />
                <motion.span
                  className={cn('relative grid size-7 place-items-center rounded-full', sync === 'match' ? 'bg-sage text-moss' : 'bg-amber text-amber-ink')}
                  initial={reduced ? false : { scale: 0, rotate: -60 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 15, delay: 0.32 }}
                >
                  {sync === 'match' ? <Check className="size-4" strokeWidth={2.5} /> : <AlertTriangle className="size-3.5" />}
                </motion.span>
              </div>
              <Node label={t.server} value={server ? tag(server.number) : '–'} />
            </div>
            {message && <p className={cn('mt-3 text-center text-[12.5px] font-medium', sync === 'match' ? 'text-moss' : 'text-amber-ink')}>{message}</p>}
            {sync === 'newer' && (
              <button
                onClick={() => window.location.reload()}
                className="mx-auto mt-2 flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-medium text-paper"
              >
                <RefreshCw className="size-3" />
                {t.refresh}
              </button>
            )}
            <dl className="mt-3 space-y-1.5 border-t border-rule pt-3 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-mute">{t.commit}</dt>
                <dd>
                  <button onClick={copy} className="flex items-center gap-1.5 font-mono text-umber transition hover:text-ink">
                    {copied ? t.copied : PAGE.sha}
                    {copied ? <Check className="size-3 text-moss" /> : <Copy className="size-3" />}
                  </button>
                </dd>
              </div>
              {time && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-mute">{t.deployed}</dt>
                  <dd className="text-umber" title={dateTime(time)}>
                    {relativeTime(time)}
                  </dd>
                </div>
              )}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => {
          setOpen((v) => !v);
          void refetch();
        }}
        aria-expanded={open}
        aria-label={t.details}
        className="group flex items-center gap-2 rounded-full border border-paper/15 px-3 py-1.5 text-[12px] text-paper/70 transition hover:border-paper/40 hover:text-paper"
      >
        <span className="relative flex size-2">
          {sync === 'match' && <span className={cn('absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping', dot)} />}
          <span className={cn('relative size-2 rounded-full', dot)} />
        </span>
        {t.label} <span className="font-mono font-medium text-paper">{tag(PAGE.number)}</span>
      </button>
    </div>
  );
}

function Node({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 text-center">
      <div className="text-[10px] font-medium tracking-wide text-mute uppercase">{label}</div>
      <div className="mt-0.5 font-mono text-[17px] font-semibold tracking-tight">{value}</div>
    </div>
  );
}
