import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Eye, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useFestivalAccent, usePublishedPalette } from '@/site/useTheme';
import { FESTIVAL_BY_ID, type FestivalId } from './calendar';
import { startStage } from './effects';
import { Garland } from './Garland';
import { festivalAccents, LOOKS } from './looks';
import { Motif } from './Motif';

export type Area = 'public' | 'investor' | 'console';

interface StageProps {
  id: FestivalId;
  area: Area;
  colours: boolean;
  effects: boolean;
  greeting: boolean;
  /** An admin trying the look out: everything shows, with a way to stop. */
  preview?: { onStop: () => void };
}

const STRENGTH: Record<Area, number> = { public: 1, investor: 0.5, console: 0.8 };
const dismissKey = (id: string) => `mm.festival.dismissed.${id}.${new Date().getFullYear()}`;

/** Everything a festival look puts on screen: its colours, garland, animation and greeting card. */
export function FestivalStage({ id, area, colours, effects, greeting, preview }: StageProps) {
  const look = LOOKS[id];
  const published = usePublishedPalette();
  const setAccent = useFestivalAccent((s) => s.setAccent);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!colours) return;
    setAccent(festivalAccents(look, published));
    return () => setAccent(null);
  }, [colours, look, published, setAccent]);

  return (
    <div data-festive data-nosnippet>
      {effects && !reduced && <Animation id={id} area={area} />}
      {effects && (
        <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[55] overflow-hidden" style={{ height: 72 }}>
          <Garland kind={look.garland} colours={look.colours} still={!!reduced} />
        </div>
      )}
      {greeting && <Greeting id={id} always={!!preview} />}
      {preview && <PreviewPill id={id} onStop={preview.onStop} />}
    </div>
  );
}

function Animation({ id, area }: { id: FestivalId; area: Area }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const look = LOOKS[id];

  useEffect(() => {
    const stage = startStage(canvas.current!, look.effects, look.colours, STRENGTH[area]);
    // A tap on the page itself (not on a link, button or field) sets off the festival's burst.
    const onTap = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!look.hint || target?.closest('a,button,input,textarea,select,label,[role="dialog"],[contenteditable="true"]')) return;
      stage.burst(e.clientX, e.clientY);
    };
    window.addEventListener('pointerdown', onTap);
    return () => {
      window.removeEventListener('pointerdown', onTap);
      stage.stop();
    };
  }, [look, area]);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[54] size-full" />;
}

function Greeting({ id, always }: { id: FestivalId; always: boolean }) {
  const { locale } = useI18n();
  const look = LOOKS[id];
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(() => {
    if (always) return true;
    try {
      return localStorage.getItem(dismissKey(id)) !== '1';
    } catch {
      return true;
    }
  });
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const close = () => {
    setOpen(false);
    if (always) return;
    try {
      localStorage.setItem(dismissKey(id), '1');
    } catch {
      // Without storage it simply shows again on the next visit.
    }
  };

  const hi = locale === 'hi';
  const title = hi ? look.greeting.hi : look.greeting.en;
  const other = hi ? look.greeting.en : look.greeting.hi;
  const message = hi ? look.message.hi : look.message.en;
  const hint = look.hint && (hi ? look.hint.hi : look.hint.en);

  return (
    <AnimatePresence>
      {open && shown && (
        <motion.aside
          role="status"
          aria-label={title}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.9, rotate: -2 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          className="fixed bottom-4 left-4 z-[60] w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-[28px] bg-ink p-5 pr-11 text-paper shadow-[0_30px_80px_-24px_rgba(0,0,0,0.6)] ring-1 ring-paper/10"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(280px 160px at 0% 0%, color-mix(in srgb, ${look.hue} 45%, transparent), transparent), radial-gradient(240px 160px at 100% 100%, color-mix(in srgb, ${look.second} 35%, transparent), transparent)`,
            }}
          />
          {!reduced && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-paper/15 to-transparent"
              initial={{ left: '-30%' }}
              animate={{ left: '130%' }}
              transition={{ duration: 1.6, delay: 0.5, ease: 'easeInOut' }}
            />
          )}
          <button
            onClick={close}
            className="absolute top-3.5 right-3.5 rounded-full p-1.5 text-paper/60 transition hover:bg-paper/10 hover:text-paper"
            aria-label={hi ? 'बंद करें' : 'Close'}
          >
            <X className="size-4" />
          </button>
          <div className="relative flex items-center gap-4">
            <motion.div
              className="grid size-[72px] shrink-0 place-items-center rounded-2xl bg-paper/[0.07] ring-1 ring-paper/10"
              initial={reduced ? false : { scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 14, delay: 0.25 }}
              style={{ boxShadow: `0 0 40px -6px ${look.glow}` }}
            >
              <div style={{ animation: reduced ? undefined : 'festive-float 2.6s ease-in-out infinite alternate' }}>
                <Motif look={look} size={56} />
              </div>
            </motion.div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium tracking-[0.12em] text-paper/55 uppercase">{other}</div>
              <div className="mt-0.5 font-display text-[22px] leading-tight">{title}</div>
            </div>
          </div>
          <p className="relative mt-3 text-[13.5px] leading-relaxed text-paper/75">{message}</p>
          {hint && (
            <p className="relative mt-2 text-[12px] font-medium" style={{ color: look.glow }}>
              {hint}
            </p>
          )}
          <div className="relative mt-3 text-[11px] text-paper/45">{hi ? '— MittiMoney परिवार की ओर से' : '— from all of us at MittiMoney'}</div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function PreviewPill({ id, onStop }: { id: FestivalId; onStop: () => void }) {
  return (
    <motion.div
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-20 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink py-1.5 pr-1.5 pl-4 text-[13px] text-paper shadow-xl ring-1 ring-paper/15"
    >
      <Eye className="size-3.5 text-brass-light" />
      Previewing {FESTIVAL_BY_ID[id].name}
      <button onClick={onStop} className="rounded-full bg-paper px-3 py-1 text-[12px] font-medium text-ink transition hover:bg-brass-light">
        Stop
      </button>
    </motion.div>
  );
}
