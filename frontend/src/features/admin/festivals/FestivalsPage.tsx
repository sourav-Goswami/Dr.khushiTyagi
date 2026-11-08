import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CalendarDays, ExternalLink, Eye, Moon, Palette, PartyPopper, RotateCcw, Save, Sparkles, Undo2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminFestivals, useSaveFestivals } from '@/api/admin';
import { Button } from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/http';
import type { FestivalSettings, FestivalWindow } from '@/types/api';
import {
  activeFestival,
  daysBetween,
  FESTIVALS,
  isEnabled,
  nextOccurrence,
  suggestedWindow,
  todayInIndia,
  windowFor,
  type FestivalId,
  type Occurrence,
} from '@/festivals/calendar';
import { startStage } from '@/festivals/effects';
import { Garland } from '@/festivals/Garland';
import { LOOKS } from '@/festivals/looks';
import { Motif } from '@/festivals/Motif';
import { useFestivalPreview } from '@/festivals/preview';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const shortDate = (day: string) => {
  const [, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
};

const span = (w: FestivalWindow) => (w.start === w.end ? shortDate(w.start) : `${shortDate(w.start)} – ${shortDate(w.end)}`);

function windowError(w: FestivalWindow | undefined): string | null {
  if (!w) return null;
  if (!w.start || !w.end) return 'Pick both days.';
  if (w.end < w.start) return 'The last day is before the first.';
  if (daysBetween(w.start, w.end) > 21) return 'At most three weeks.';
  return null;
}

/** Admin → Festivals: which festival looks the site wears, and when. */
export function FestivalsPage() {
  const { data, isError, refetch } = useAdminFestivals();
  // Unsaved edits; until the first one, the page shows what's published.
  const [edited, setDraft] = useState<FestivalSettings | null>(null);
  const draft = edited ?? data ?? null;
  const [today] = useState(todayInIndia);
  const [filter, setFilter] = useState<'all' | 'on' | 'off'>('all');

  const dirty = !!data && !!draft && JSON.stringify(data) !== JSON.stringify(draft);
  const occurrences = useMemo(
    () =>
      draft ? FESTIVALS.map((f) => nextOccurrence(f, today, draft)).sort((a, b) => (a.window?.start ?? '9999').localeCompare(b.window?.start ?? '9999')) : [],
    [draft, today],
  );
  const errors = useMemo(() => (draft ? Object.values(draft.festivals).some((f) => Object.values(f.dates ?? {}).some((w) => windowError(w))) : false), [draft]);

  if (!draft) {
    return isError ? (
      <div className="grid min-h-[50vh] place-items-center text-center">
        <div>
          <p className="text-[15px] text-umber">Couldn’t load the festival settings.</p>
          <Button className="mt-4" variant="outline" icon={<RotateCcw className="size-4" />} onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      </div>
    ) : (
      <PageLoader />
    );
  }

  const live = activeFestival(draft, today);
  const next = occurrences.find((o) => isEnabled(o.festival, draft) && o.window && o.window.start > today);
  const spotlight = live ? nextOccurrence(live, today, draft) : next;
  const shown = occurrences.filter((o) => filter === 'all' || (filter === 'on') === isEnabled(o.festival, draft));

  const update = (change: Partial<FestivalSettings>) => setDraft({ ...draft, ...change });
  const updateFestival = (id: FestivalId, change: { enabled?: boolean; year?: number; window?: FestivalWindow | null }) => {
    const current = draft.festivals[id] ?? { enabled: true, dates: {} };
    const dates = { ...current.dates };
    if (change.year !== undefined) {
      if (change.window) dates[String(change.year)] = change.window;
      else delete dates[String(change.year)];
    }
    setDraft({ ...draft, festivals: { ...draft.festivals, [id]: { enabled: change.enabled ?? current.enabled, dates } } });
  };

  return (
    <div className="pb-28">
      <Spotlight occurrence={spotlight} live={!!live} today={today} settings={draft} onToggle={(enabled) => update({ enabled })} />

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Switch
          icon={Palette}
          title="Festival colours"
          hint="Accents take on the festival’s colours."
          on={draft.colours}
          disabled={!draft.enabled}
          onChange={(colours) => update({ colours })}
        />
        <Switch
          icon={Sparkles}
          title="Decorations & animation"
          hint="Garlands, fireworks, petals, snow…"
          on={draft.effects}
          disabled={!draft.enabled}
          onChange={(effects) => update({ effects })}
        />
        <Switch
          icon={PartyPopper}
          title="Greeting card"
          hint="A wish in English and Hindi, once per visitor."
          on={draft.greeting}
          disabled={!draft.enabled}
          onChange={(greeting) => update({ greeting })}
        />
        <Switch
          icon={Users}
          title="Investor app too"
          hint="Signed-in investors see a lighter version."
          on={draft.investorApp}
          disabled={!draft.enabled}
          onChange={(investorApp) => update({ investorApp })}
        />
      </div>

      <Timeline occurrences={occurrences} settings={draft} today={today} />

      <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl">The calendar</h2>
          <p className="mt-1 text-[13.5px] text-mute">
            Soonest first. Fixed-date festivals repeat every year; the ones that follow the lunar calendar come with suggested dates — check them and adjust if
            your calendar differs.
          </p>
        </div>
        <Tabs
          value={filter}
          onChange={setFilter}
          layoutId="festival-filter"
          items={[
            { value: 'all', label: 'All', count: FESTIVALS.length },
            { value: 'on', label: 'On', count: FESTIVALS.filter((f) => isEnabled(f, draft)).length },
            { value: 'off', label: 'Off', count: FESTIVALS.filter((f) => !isEnabled(f, draft)).length },
          ]}
        />
      </div>

      <motion.div layout className="mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {shown.map((o) => (
            <FestivalCard
              key={o.festival.id}
              occurrence={o}
              settings={draft}
              today={today}
              masterOn={draft.enabled}
              onEnabled={(enabled) => updateFestival(o.festival.id, { enabled })}
              onWindow={(window) => updateFestival(o.festival.id, { year: o.year, window })}
            />
          ))}
        </AnimatePresence>
      </motion.div>

      <SaveBar dirty={dirty} invalid={errors} draft={draft} onDiscard={() => setDraft(null)} />
    </div>
  );
}

/** The hero: today's festival (or the next one) playing live, with the master switch. */
function Spotlight({
  occurrence,
  live,
  today,
  settings,
  onToggle,
}: {
  occurrence?: Occurrence;
  live: boolean;
  today: string;
  settings: FestivalSettings;
  onToggle: (on: boolean) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(800);
  const reduced = useReducedMotion();
  const id = occurrence?.festival.id;
  const look = id ? LOOKS[id] : null;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!look || !canvas.current || reduced || !settings.enabled) return;
    const stage = startStage(canvas.current, look.effects, look.colours, 0.9);
    return () => stage.stop();
  }, [look, reduced, settings.enabled]);

  const days = occurrence?.window ? daysBetween(today, occurrence.window.start) : null;
  return (
    <div
      ref={box}
      className="relative isolate overflow-hidden rounded-[32px] bg-ink text-paper"
      style={
        look
          ? {
              background: `radial-gradient(900px 380px at 15% 0%, color-mix(in srgb, ${look.hue} 38%, transparent), transparent), radial-gradient(700px 320px at 100% 100%, color-mix(in srgb, ${look.second} 30%, transparent), transparent), var(--color-ink)`,
            }
          : undefined
      }
    >
      <canvas ref={canvas} className={cn('pointer-events-none absolute inset-0 size-full transition-opacity duration-700', !settings.enabled && 'opacity-0')} />
      {look && settings.enabled && (
        <div className="pointer-events-none absolute inset-x-0 top-0">
          <Garland kind={look.garland} colours={look.colours} width={width} still={!!reduced} />
        </div>
      )}
      <div className="relative flex flex-col gap-8 px-6 pt-20 pb-8 md:flex-row md:items-end md:justify-between md:px-10 md:pb-10">
        <div className="max-w-xl">
          <div className="flex items-center gap-2 text-[12px] font-medium tracking-[0.16em] text-paper/60 uppercase">
            {live && settings.enabled ? (
              <>
                <span className="relative flex size-2">
                  <span className="absolute inset-0 animate-ping rounded-full bg-glow opacity-70" />
                  <span className="relative size-2 rounded-full bg-glow" />
                </span>
                Live on the site now
              </>
            ) : (
              <>
                <CalendarDays className="size-3.5" />
                {days === null ? 'Festival looks' : days <= 0 ? 'Today' : days === 1 ? 'Up next · tomorrow' : `Up next · in ${days} days`}
              </>
            )}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={id ?? 'none'}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4 }}
            >
              <h1 className="mt-3 font-display text-[clamp(34px,5vw,60px)] leading-[0.95]">
                {occurrence ? LOOKS[occurrence.festival.id].greeting.hi : 'Festival looks'}
              </h1>
              <p className="mt-3 text-[15px] text-paper/70">
                {occurrence
                  ? `${occurrence.festival.name}${occurrence.window ? ` · ${span(occurrence.window)}` : ''} — ${LOOKS[occurrence.festival.id].message.en}`
                  : 'Dress the whole site for India’s festivals: colours, decorations, a greeting.'}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex items-center gap-4 rounded-3xl bg-paper/[0.07] px-5 py-4 ring-1 ring-paper/10 backdrop-blur">
          {look && (
            <motion.div
              key={id}
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 16 }}
            >
              <Motif look={look} size={52} />
            </motion.div>
          )}
          <div>
            <div className="text-[13px] font-medium">{settings.enabled ? 'Festival looks are on' : 'Festival looks are off'}</div>
            <div className="text-[12px] text-paper/55">{settings.enabled ? 'The site dresses up on each festival.' : 'The site keeps its usual look.'}</div>
          </div>
          <Toggle on={settings.enabled} onChange={onToggle} label="Festival looks" dark />
        </div>
      </div>
    </div>
  );
}

function Switch({
  icon: Icon,
  title,
  hint,
  on,
  disabled,
  onChange,
}: {
  icon: typeof Palette;
  title: string;
  hint: string;
  on: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className={cn('flex items-start gap-3 rounded-3xl border border-ink/[0.07] bg-paper p-4 transition-opacity', disabled && 'opacity-50')}>
      <span
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-2xl transition-colors',
          on && !disabled ? 'bg-brass/20 text-brass-deep' : 'bg-sand text-mute',
        )}
      >
        <Icon className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-medium text-ink">{title}</div>
        <div className="mt-0.5 text-[12.5px] leading-snug text-mute">{hint}</div>
      </div>
      <Toggle on={on && !disabled} onChange={(v) => !disabled && onChange(v)} label={title} />
    </div>
  );
}

function Toggle({ on, onChange, label, dark }: { on: boolean; onChange: (on: boolean) => void; label: string; dark?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-moss' : dark ? 'bg-paper/20' : 'bg-ink/20')}
    >
      <motion.span
        className="absolute top-1 size-5 rounded-full bg-paper shadow"
        animate={{ left: on ? 24 : 4 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </button>
  );
}

/** The year at a glance: every festival on a strip of months, today marked. */
function Timeline({ occurrences, settings, today }: { occurrences: Occurrence[]; settings: FestivalSettings; today: string }) {
  const year = Number(today.slice(0, 4));
  const start = `${year}-01-01`;
  const length = daysBetween(start, `${year + 1}-01-01`);
  const pos = (day: string) => Math.min(100, Math.max(0, (daysBetween(start, day) / length) * 100));
  const items = FESTIVALS.map((f) => ({ festival: f, window: windowFor(f, year, settings) })).filter((i) => i.window);
  const [hover, setHover] = useState<FestivalId | null>(null);

  return (
    <div className="mt-5 rounded-[28px] border border-ink/[0.07] bg-paper px-5 pt-5 pb-4 md:px-7">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-ink">{year} at a glance</span>
        <span className="text-mute">{occurrences.filter((o) => isEnabled(o.festival, settings)).length} festivals on</span>
      </div>
      <div className="relative mt-6 h-16">
        <div className="absolute inset-x-0 top-7 h-1.5 rounded-full bg-sand" />
        <motion.div
          className="absolute top-7 left-0 h-1.5 rounded-full bg-gradient-to-r from-brass/40 to-brass"
          initial={{ width: 0 }}
          animate={{ width: `${pos(today)}%` }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        />
        {items.map(({ festival, window }, i) => {
          const look = LOOKS[festival.id];
          const on = isEnabled(festival, settings) && settings.enabled;
          const isHover = hover === festival.id;
          return (
            <motion.button
              key={festival.id}
              type="button"
              onMouseEnter={() => setHover(festival.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(festival.id)}
              onBlur={() => setHover(null)}
              onClick={() => document.getElementById(`festival-${festival.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              initial={{ scale: 0 }}
              animate={{ scale: isHover ? 1.5 : 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18, delay: isHover ? 0 : 0.2 + i * 0.03 }}
              className="absolute top-[22px] size-4 -translate-x-1/2 rounded-full ring-2 ring-paper"
              style={{ left: `${pos(window!.start)}%`, background: on ? look.hue : 'var(--color-dune)', zIndex: isHover ? 2 : 1 }}
              aria-label={`${festival.name}, ${span(window!)}`}
            />
          );
        })}
        <div className="absolute top-3 bottom-4 w-px bg-ink" style={{ left: `${pos(today)}%` }}>
          <span className="absolute -top-3 -translate-x-1/2 rounded-full bg-ink px-1.5 py-0.5 text-[9.5px] font-medium tracking-wide text-paper uppercase">
            Today
          </span>
        </div>
        <AnimatePresence>
          {hover && (
            <motion.div
              key={hover}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute top-11 z-10 -translate-x-1/2 rounded-xl bg-ink px-2.5 py-1 text-[12px] whitespace-nowrap text-paper shadow-lg"
              style={{
                left: `${Math.min(
                  92,
                  Math.max(
                    8,
                    pos(
                      windowFor(
                        FESTIVALS.find((f) => f.id === hover)!,
                        year,
                        settings,
                      )!.start,
                    ),
                  ),
                )}%`,
              }}
            >
              {FESTIVALS.find((f) => f.id === hover)!.name} ·{' '}
              {span(
                windowFor(
                  FESTIVALS.find((f) => f.id === hover)!,
                  year,
                  settings,
                )!,
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-1 grid grid-cols-12 text-[10.5px] text-mute">
        {MONTHS.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
    </div>
  );
}

function FestivalCard({
  occurrence,
  settings,
  today,
  masterOn,
  onEnabled,
  onWindow,
}: {
  occurrence: Occurrence;
  settings: FestivalSettings;
  today: string;
  masterOn: boolean;
  onEnabled: (on: boolean) => void;
  onWindow: (w: FestivalWindow | null) => void;
}) {
  const { festival, year, window } = occurrence;
  const look = LOOKS[festival.id];
  const on = isEnabled(festival, settings);
  const setPreview = useFestivalPreview((s) => s.setId);
  const suggested = suggestedWindow(festival, year);
  const custom = settings.festivals[festival.id]?.dates?.[String(year)];
  const error = windowError(custom);
  const status = statusOf(window, today, on && masterOn);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const setDay = (which: 'start' | 'end', value: string) => {
    const base = custom ?? window ?? { start: value, end: value };
    const next = { ...base, [which]: value };
    if (which === 'start' && (!next.end || next.end < value) && !custom) next.end = value;
    onWindow(next);
  };

  return (
    <motion.div
      layout
      id={`festival-${festival.id}`}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={cn(
        'group overflow-hidden rounded-[28px] border border-ink/[0.07] bg-paper shadow-[0_18px_50px_-30px_color-mix(in_srgb,var(--color-ink)_45%,transparent)] transition-[filter,opacity] duration-500',
        !on && 'opacity-70 grayscale-[0.7]',
      )}
    >
      <div
        ref={box}
        className="relative h-32 overflow-hidden"
        style={{
          background: `radial-gradient(260px 140px at 20% 0%, color-mix(in srgb, ${look.glow} 55%, transparent), transparent), linear-gradient(135deg, ${look.hue}, ${look.second})`,
        }}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 opacity-95">
          <Garland kind={look.garland} colours={look.colours} width={width} still />
        </div>
        <div className="absolute right-4 bottom-3 transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[-6deg] group-hover:scale-110">
          <div className="rounded-2xl bg-paper/90 p-2 shadow-lg">
            <Motif look={look} size={56} />
          </div>
        </div>
        <span className={cn('absolute bottom-3 left-4 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium shadow', status.tone)}>
          {status.live && (
            <span className="relative flex size-1.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-70" />
              <span className="relative size-1.5 rounded-full bg-current" />
            </span>
          )}
          {status.label}
        </span>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-display text-[22px] leading-tight text-ink">{festival.name}</div>
            <div className="text-[13px] text-mute">{festival.hindi}</div>
          </div>
          <Toggle on={on} onChange={onEnabled} label={`Show ${festival.name}`} />
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-umber">
          <span className="font-medium text-ink">“{look.greeting.en}”</span> · {look.greeting.hi}
        </p>

        <div className="mt-4 rounded-2xl bg-sand/60 p-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-umber">Shows in {year}</span>
            {festival.rule.kind === 'lunar' && !custom && suggested && (
              <span className="flex items-center gap-1 rounded-full bg-amber px-2 py-0.5 text-amber-ink">
                <Moon className="size-3" /> Lunar · check date
              </span>
            )}
            {custom && (
              <button
                type="button"
                onClick={() => onWindow(null)}
                className="flex items-center gap-1 text-brass-deep hover:text-ink"
                title="Back to the suggested dates"
              >
                <Undo2 className="size-3" /> Suggested
              </button>
            )}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(['start', 'end'] as const).map((which) => (
              <label key={which} className="text-[11px] text-mute">
                {which === 'start' ? 'From' : 'To'}
                <input
                  type="date"
                  value={(custom ?? window)?.[which] ?? ''}
                  onChange={(e) => setDay(which, e.target.value)}
                  className={cn(
                    'mt-0.5 block w-full rounded-xl border bg-paper px-2.5 py-1.5 text-[13px] text-ink outline-none focus:border-brass focus:ring-2 focus:ring-brass/20',
                    error ? 'border-rust' : 'border-ink/10',
                  )}
                />
              </label>
            ))}
          </div>
          {error && <p className="mt-1.5 text-[12px] text-rust">{error}</p>}
          {!window && !custom && <p className="mt-1.5 text-[12px] text-amber-ink">No dates for {year} yet — pick them to show it.</p>}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Button size="sm" variant="outline" icon={<Eye className="size-3.5" />} onClick={() => setPreview(festival.id)}>
            Preview here
          </Button>
          <a
            href={`/?festival=${festival.id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-mute transition hover:bg-ink/5 hover:text-ink"
          >
            On the site <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>
    </motion.div>
  );
}

function statusOf(window: FestivalWindow | null, today: string, on: boolean): { label: string; tone: string; live?: boolean } {
  if (!window) return { label: 'Dates needed', tone: 'bg-amber text-amber-ink' };
  if (!on) return { label: 'Off', tone: 'bg-paper text-mute' };
  if (window.start <= today && window.end >= today) return { label: 'Live now', tone: 'bg-paper text-moss', live: true };
  const days = daysBetween(today, window.start);
  return { label: days === 1 ? 'Tomorrow' : days < 45 ? `In ${days} days` : span(window), tone: 'bg-paper/90 text-ink' };
}

function SaveBar({ dirty, invalid, draft, onDiscard }: { dirty: boolean; invalid: boolean; draft: FestivalSettings; onDiscard: () => void }) {
  const save = useSaveFestivals();
  return (
    <AnimatePresence>
      {dirty && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="fixed inset-x-4 bottom-5 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-full bg-ink py-2.5 pr-2.5 pl-6 text-paper shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--color-ink)_80%,transparent)] lg:left-[288px]"
        >
          <span className="relative flex size-2.5 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brass opacity-70" />
            <span className="relative inline-flex size-2.5 rounded-full bg-brass" />
          </span>
          <span className="flex-1 truncate text-[13.5px]">{invalid ? 'Fix the dates marked in red' : 'Unsaved festival changes'}</span>
          <Button size="sm" variant="ghost" className="text-paper hover:bg-paper/10" icon={<RotateCcw className="size-3.5" />} onClick={onDiscard}>
            Discard
          </Button>
          <Button
            size="sm"
            variant="brass"
            icon={<Save className="size-4" />}
            loading={save.isPending}
            disabled={invalid}
            onClick={() =>
              save.mutate(draft, {
                onSuccess: () => toast.success('Festival looks saved', { description: 'Visitors see the change within a few minutes.' }),
                onError: (e) => toast.error(errorMessage(e)),
              })
            }
          >
            Publish
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
