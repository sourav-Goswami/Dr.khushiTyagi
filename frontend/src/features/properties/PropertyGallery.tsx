import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight, Expand, Images, LayoutGrid, X } from 'lucide-react';
import { useMessages } from '@/i18n';
import { cn } from '@/lib/cn';
import type { PropertyDetail } from '@/types/api';

type Photos = PropertyDetail['images'];

const EASE = [0.16, 1, 0.3, 1] as const;

/** Slides in from the side the visitor is heading to. */
const slide = {
  enter: (dir: number) => ({ x: dir > 0 ? '14%' : dir < 0 ? '-14%' : 0, opacity: 0, scale: 0.97 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? '-14%' : dir < 0 ? '14%' : 0, opacity: 0, scale: 0.97 }),
};

/** A swipe counts once it travels far enough, or is flicked fast enough. */
const swipeOf = (info: PanInfo) => (info.offset.x < -60 || info.velocity.x < -450 ? 1 : info.offset.x > 60 || info.velocity.x > 450 ? -1 : 0);

const wrap = (i: number, n: number) => (i + n) % n;

function GlassButton({ onClick, label, children, className }: { onClick: () => void; label: string; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full bg-paper/12 text-paper ring-1 ring-paper/15 backdrop-blur-xl transition hover:scale-105 hover:bg-paper/25 active:scale-95',
        className,
      )}
    >
      {children}
    </button>
  );
}

/**
 * The header slider: full-bleed photos behind the title. Tap a photo for full screen (where it is shown whole);
 * swipe or use the arrows to move.
 */
export function HeroGallery({
  images,
  name,
  index,
  onIndex,
  onOpen,
}: {
  images: Photos;
  name: string;
  index: number;
  onIndex: (i: number) => void;
  onOpen: (i: number, grid?: boolean) => void;
}) {
  const t = useMessages().detail;
  const go = (delta: number) => onIndex(wrap(index + delta, images.length));
  if (images.length === 0) return <div className="aspect-[16/9] bg-sand" />;
  const current = images[index];
  const many = images.length > 1;

  return (
    <div className="relative h-[72vh] min-h-[480px] overflow-hidden bg-ink">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.img
          key={current.id}
          src={current.url}
          alt={name}
          draggable={false}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.1, ease: EASE }}
          drag={many ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={(_, info) => {
            const step = swipeOf(info);
            if (step) go(step);
          }}
          onTap={() => onOpen(index)}
          className="absolute inset-0 size-full cursor-zoom-in object-cover select-none"
        />
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-ink/40" />

      <div className="absolute right-6 bottom-8 z-20 flex flex-col items-end gap-3 md:right-10">
        <button
          type="button"
          onClick={() => onOpen(index, true)}
          className="group inline-flex items-center gap-2 rounded-full bg-paper/12 py-2 pr-4 pl-2 text-[13px] font-medium text-paper ring-1 ring-paper/15 backdrop-blur-xl transition hover:bg-paper/25"
        >
          <span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-brass-light to-brass text-ink transition group-hover:rotate-12">
            <Images className="size-3.5" />
          </span>
          {t.viewAllPhotos(images.length)}
        </button>
        {many && (
          <div className="flex items-center gap-2.5">
            <span className="mr-1 font-display text-[15px] text-paper/80 tabular-nums">
              <span className="text-paper">{String(index + 1).padStart(2, '0')}</span>
              <span className="text-paper/40"> / {String(images.length).padStart(2, '0')}</span>
            </span>
            <GlassButton onClick={() => go(-1)} label={t.previousImage}>
              <ChevronLeft className="size-5" />
            </GlassButton>
            <GlassButton onClick={() => go(1)} label={t.nextImage}>
              <ChevronRight className="size-5" />
            </GlassButton>
          </div>
        )}
      </div>

      {many && (
        <div className="absolute inset-x-0 bottom-0 z-20 h-[3px] bg-paper/10">
          <motion.div
            className="h-full bg-gradient-to-r from-brass to-brass-light"
            animate={{ width: `${((index + 1) / images.length) * 100}%` }}
            transition={{ duration: 0.6, ease: EASE }}
          />
        </div>
      )}
    </div>
  );
}

/** Where each tile sits in the mosaic, by how many tiles there are. */
function tileClass(i: number, shown: number) {
  if (i === 0 || shown === 2) return 'col-span-2 aspect-[16/10] md:row-span-2 md:aspect-auto';
  if (shown === 3) return 'aspect-square md:col-span-2 md:aspect-auto';
  if (shown === 4 && i === 1) return 'col-span-2 aspect-[16/10] md:aspect-auto';
  return 'aspect-square md:aspect-auto';
}

/** A bento preview of the photos on the page itself; any tile opens the full-screen viewer. */
export function GalleryMosaic({ images, name, onOpen }: { images: Photos; name: string; onOpen: (i: number, grid?: boolean) => void }) {
  const t = useMessages().detail;
  if (images.length < 2) return null;
  const shown = Math.min(5, images.length);
  const more = images.length - shown;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow text-brass-deep">{t.galleryEyebrow(images.length)}</div>
          <h2 className="mt-2 font-display text-3xl text-ink">{t.galleryTitle}</h2>
        </div>
        <button
          type="button"
          onClick={() => onOpen(0, true)}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-medium text-ink ring-1 ring-ink/15 transition hover:bg-ink hover:text-paper"
        >
          <LayoutGrid className="size-4" /> {t.viewAllPhotos(images.length)}
        </button>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2.5 md:h-[460px] md:grid-cols-4 md:grid-rows-2">
        {images.slice(0, shown).map((img, i) => {
          const last = i === shown - 1 && more > 0;
          return (
            <motion.button
              type="button"
              key={img.id}
              onClick={() => onOpen(i, last)}
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.8, delay: i * 0.07, ease: EASE }}
              aria-label={last ? t.viewAllPhotos(images.length) : t.enlarge}
              className={cn('group relative overflow-hidden rounded-[22px] bg-sand ring-1 ring-ink/[0.06]', tileClass(i, shown))}
            >
              <img
                src={img.url}
                alt={i === 0 ? name : ''}
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition duration-[1400ms] ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent opacity-0 transition duration-500 group-hover:opacity-100" />
              {last ? (
                <div className="absolute inset-0 grid place-items-center bg-ink/55 text-paper backdrop-blur-[3px] transition duration-500 group-hover:bg-ink/40">
                  <div className="text-center">
                    <div className="font-display text-[clamp(30px,3.4vw,44px)] leading-none">+{more}</div>
                    <div className="mt-1.5 text-[12px] tracking-wide text-paper/75">{t.morePhotos}</div>
                  </div>
                </div>
              ) : (
                <span className="absolute right-3 bottom-3 grid size-9 translate-y-2 place-items-center rounded-full bg-paper/90 text-ink opacity-0 shadow-lg transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  <Expand className="size-4" />
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

/** Full-screen viewer: one photo at a time with a filmstrip, or every photo uncropped in a wall. */
export function Lightbox({
  images,
  name,
  start,
  onClose,
}: {
  images: Photos;
  name: string;
  start: { index: number; grid: boolean } | null;
  onClose: (lastIndex: number) => void;
}) {
  const t = useMessages().detail;
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(0);
  const [grid, setGrid] = useState(false);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const open = start !== null;
  const n = images.length;

  // Each opening starts where it was asked to (adjusted during render, so there's no flash of the old photo).
  const [opened, setOpened] = useState(start);
  if (start !== opened) {
    setOpened(start);
    if (start) {
      setIndex(start.index);
      setGrid(start.grid);
      setDir(0);
    }
  }

  const go = useCallback(
    (delta: number) => {
      setDir(delta);
      setIndex((i) => wrap(i + delta, n));
    },
    [n],
  );
  const close = useCallback(() => onClose(index), [onClose, index]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (!grid && e.key === 'ArrowRight') go(1);
      else if (!grid && e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, grid, go, close]);

  useEffect(() => {
    if (open && !grid) thumbs.current[index]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [open, grid, index]);

  // Warm the neighbours so moving feels instant.
  useEffect(() => {
    if (!open || n < 2) return;
    for (const i of [wrap(index + 1, n), wrap(index - 1, n)]) new Image().src = images[i].url;
  }, [open, index, n, images]);

  const current = images[index];

  return createPortal(
    <AnimatePresence>
      {open && current && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={name}
          className="fixed inset-0 z-[120] flex flex-col bg-[color-mix(in_srgb,var(--color-ink)_70%,black)] text-paper"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          <AnimatePresence initial={false}>
            <motion.img
              key={`glow-${current.id}`}
              src={current.url}
              alt=""
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full scale-125 object-cover blur-3xl saturate-150"
              initial={{ opacity: 0 }}
              animate={{ opacity: grid ? 0.12 : 0.32 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1 }}
            />
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,color-mix(in_srgb,var(--color-ink)_85%,transparent))]" />

          <header className="relative z-10 flex items-center gap-3 px-4 py-4 md:px-8">
            <div className="min-w-0 flex-1">
              <div className="truncate font-display text-[19px] leading-tight md:text-[22px]">{name}</div>
              <div className="mt-0.5 text-[12px] text-paper/50 tabular-nums">{grid ? t.galleryEyebrow(n) : `${index + 1} / ${n}`}</div>
            </div>
            {n > 1 && (
              <button
                type="button"
                onClick={() => setGrid((g) => !g)}
                aria-pressed={grid}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-medium ring-1 transition',
                  grid ? 'bg-paper text-ink ring-paper' : 'bg-paper/10 text-paper ring-paper/15 hover:bg-paper/20',
                )}
              >
                <LayoutGrid className="size-4" />
                <span className="hidden sm:inline">{t.allPhotos}</span>
              </button>
            )}
            <GlassButton onClick={close} label={t.closeGallery}>
              <X className="size-5" />
            </GlassButton>
          </header>

          {grid ? (
            <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-10 md:px-8">
              <div className="mx-auto max-w-7xl columns-2 gap-3 md:columns-3 lg:columns-4">
                {images.map((img, i) => (
                  <motion.button
                    type="button"
                    key={img.id}
                    onClick={() => {
                      setDir(0);
                      setIndex(i);
                      setGrid(false);
                    }}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: Math.min(i, 12) * 0.045, ease: EASE }}
                    className={cn(
                      'group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-2xl ring-1 transition duration-300 hover:-translate-y-1',
                      i === index ? 'ring-2 ring-brass-light' : 'ring-paper/10 hover:ring-paper/40',
                    )}
                    aria-label={t.image(i + 1)}
                  >
                    <img src={img.url} alt="" loading="lazy" className="block h-auto w-full transition duration-700 group-hover:scale-[1.04]" />
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-ink/60 px-2 py-0.5 text-[11px] text-paper/90 tabular-nums backdrop-blur">
                      {i + 1}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="relative z-10 flex-1 overflow-hidden">
                <AnimatePresence initial={false} custom={dir} mode="popLayout">
                  <motion.img
                    key={current.id}
                    src={current.url}
                    alt={`${name} — ${t.image(index + 1)}`}
                    draggable={false}
                    custom={dir}
                    variants={slide}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.6, ease: EASE }}
                    drag={n > 1 ? 'x' : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.55}
                    onDragEnd={(_, info) => {
                      const step = swipeOf(info);
                      if (step) go(step);
                    }}
                    className="absolute inset-0 m-auto size-full object-contain px-2 select-none md:px-24"
                  />
                </AnimatePresence>
                {n > 1 && (
                  <>
                    <GlassButton onClick={() => go(-1)} label={t.previousImage} className="absolute top-1/2 left-4 hidden size-14 -translate-y-1/2 md:grid">
                      <ChevronLeft className="size-6" />
                    </GlassButton>
                    <GlassButton onClick={() => go(1)} label={t.nextImage} className="absolute top-1/2 right-4 hidden size-14 -translate-y-1/2 md:grid">
                      <ChevronRight className="size-6" />
                    </GlassButton>
                  </>
                )}
              </div>

              {n > 1 && (
                <div className="relative z-10 pt-3 pb-5">
                  <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 md:justify-center md:px-8">
                    {images.map((img, i) => (
                      <button
                        type="button"
                        key={img.id}
                        ref={(el) => {
                          thumbs.current[i] = el;
                        }}
                        onClick={() => {
                          setDir(i > index ? 1 : -1);
                          setIndex(i);
                        }}
                        aria-label={t.image(i + 1)}
                        aria-current={i === index || undefined}
                        className={cn(
                          'relative h-14 w-20 shrink-0 overflow-hidden rounded-xl transition duration-300 md:h-16 md:w-24',
                          i === index ? 'scale-105 opacity-100 ring-2 ring-brass-light' : 'opacity-45 ring-1 ring-paper/10 hover:opacity-90',
                        )}
                      >
                        <img src={img.url} alt="" loading="lazy" className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 hidden text-center text-[11.5px] tracking-wide text-paper/35 md:block">{t.swipeHint}</div>
                </div>
              )}
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
