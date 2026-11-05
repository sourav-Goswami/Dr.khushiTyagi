import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Dices, Link2, Link2Off, MonitorSmartphone, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import {
  contrast,
  cssVars,
  DEFAULT_PALETTE,
  fromAccent,
  linkedShades,
  presetOf,
  PRESETS,
  randomAccent,
  READABILITY,
  resolvePalette,
  TOKEN_GROUPS,
  TOKEN_META,
  toStored,
  type Palette,
  type ThemeToken,
} from '@/site/theme';
import { useThemePreview } from '@/site/useTheme';
import { Panel, type SectionProps } from './parts';

/**
 * Every colour on the platform — the public site, the investor app and this console. Start from a palette, grow
 * one from a single brand colour, or fine-tune each colour; the console repaints as you go so you see it everywhere.
 */
export function ThemeEditor({ draft, update, errors }: SectionProps) {
  const palette = useMemo(() => resolvePalette(draft.theme), [draft.theme]);
  const [live, setLive] = useState(true);
  const [linked, setLinked] = useState(true);
  const setPreview = useThemePreview((s) => s.setPreview);
  const themeErrors = Object.keys(errors).filter((k) => k.startsWith('theme'));

  // While this editor is open the whole console wears the draft; leaving it puts the published theme back.
  useEffect(() => {
    setPreview(live ? palette : null);
  }, [live, palette, setPreview]);
  useEffect(() => () => setPreview(null), [setPreview]);

  const setPalette = (next: Palette) => update((d) => void (d.theme = toStored(next)));
  const setToken = (token: ThemeToken, value: string) => setPalette({ ...palette, [token]: value, ...(linked ? linkedShades(token, value, palette) : {}) });

  return (
    <div className="space-y-5">
      {themeErrors.length > 0 && (
        <div className="rounded-2xl bg-blush px-4 py-3 text-[13px] text-rust">Some colours aren't valid. Use six-digit colours like #b08d57.</div>
      )}

      <Panel
        title="Start from a palette"
        subtitle="Each one recolours the whole platform — the site, the investor app and this console."
        action={<LiveSwitch on={live} onChange={setLive} />}
      >
        <Presets palette={palette} onPick={setPalette} />
      </Panel>

      <Generator palette={palette} onBuild={setPalette} />

      <Panel title="Preview" subtitle="Real pieces of the platform, in this theme.">
        <Preview palette={palette} />
      </Panel>

      <Panel
        title="Fine-tune every colour"
        subtitle="Click a swatch to pick, or type a colour."
        action={
          <button
            type="button"
            onClick={() => setLinked(!linked)}
            aria-pressed={linked}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition',
              linked ? 'bg-brass/15 text-brass-deep' : 'bg-ink/[0.05] text-mute hover:text-ink',
            )}
            title="When on, changing a colour also updates its lighter and deeper shades."
          >
            {linked ? <Link2 className="size-3.5" /> : <Link2Off className="size-3.5" />}
            {linked ? 'Shades follow' : 'Shades free'}
          </button>
        }
      >
        <div className="space-y-6">
          {TOKEN_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="mb-2 flex items-baseline gap-2">
                <h4 className="eyebrow text-brass-deep">{group.title}</h4>
                <span className="text-[12px] text-mute">{group.hint}</span>
              </div>
              <div className="grid gap-1 md:grid-cols-2">
                {group.tokens.map((token) => (
                  <TokenRow key={token} token={token} value={palette[token]} onChange={(v) => setToken(token, v)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Readability palette={palette} />
    </div>
  );
}

function LiveSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="inline-flex shrink-0 items-center gap-2 rounded-full bg-ink/[0.05] py-1.5 pr-1.5 pl-3 text-[12.5px] font-medium text-umber transition hover:bg-ink/[0.08]"
      title="Repaint this console with the theme while you edit"
    >
      <MonitorSmartphone className="size-3.5" />
      <span className="hidden sm:inline">Paint the console</span>
      <span className={cn('relative h-5 w-9 rounded-full transition-colors', on ? 'bg-moss' : 'bg-ink/20')}>
        <motion.span
          className="absolute top-0.5 size-4 rounded-full bg-paper shadow"
          animate={{ left: on ? 18 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </span>
    </button>
  );
}

// ------------------------------------------------------------------ presets

function Presets({ palette, onPick }: { palette: Palette; onPick: (p: Palette) => void }) {
  const current = presetOf(palette);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {PRESETS.map((preset, i) => {
        const on = current?.id === preset.id;
        return (
          <motion.button
            key={preset.id}
            type="button"
            onClick={() => onPick(preset.palette)}
            aria-pressed={on}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.97 }}
            style={cssVars(preset.palette) as CSSProperties}
            className="relative rounded-[22px] bg-cream p-2 text-left ring-1 ring-ink/10"
          >
            <PaletteChip />
            <div className="px-1.5 pt-2.5 pb-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[16px] text-ink">{preset.name}</span>
                {on && <Check className="size-4 text-brass-deep" />}
              </div>
              <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-mute">{preset.mood}</p>
            </div>
            {on && (
              <motion.span
                layoutId="theme-preset"
                className="pointer-events-none absolute -inset-1 rounded-[26px] ring-2 ring-brass"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
          </motion.button>
        );
      })}
      {!current && (
        <div style={cssVars(palette) as CSSProperties} className="relative rounded-[22px] bg-cream p-2 ring-1 ring-ink/10">
          <PaletteChip />
          <div className="px-1.5 pt-2.5 pb-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[16px] text-ink">Your own</span>
              <Check className="size-4 text-brass-deep" />
            </div>
            <p className="mt-0.5 text-[11.5px] leading-snug text-mute">A custom palette.</p>
          </div>
          <motion.span layoutId="theme-preset" className="pointer-events-none absolute -inset-1 rounded-[26px] ring-2 ring-brass" />
        </div>
      )}
    </div>
  );
}

/** A tiny dark band in the palette it sits in (its wrapper sets the colours). */
function PaletteChip() {
  return (
    <div className="grain relative h-20 overflow-hidden rounded-2xl bg-ink p-3">
      <div className="absolute -top-8 -right-6 size-20 rounded-full bg-brass/45 blur-2xl" />
      <div className="relative font-display text-[24px] leading-none text-paper">
        Aa <span className="text-gradient-brass">₹</span>
      </div>
      <div className="relative mt-3 flex gap-1">
        {(['brass', 'terra', 'moss', 'glow', 'paper'] as const).map((t) => (
          <span key={t} className="size-3 rounded-full ring-1 ring-paper/20" style={{ background: `var(--color-${t})` }} />
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ one-colour generator

function Generator({ palette, onBuild }: { palette: Palette; onBuild: (p: Palette) => void }) {
  const [accent, setAccent] = useState(palette.brass);
  const [seen, setSeen] = useState(palette.brass);
  // A preset or a fine-tuned accent moves the brand colour well along with it.
  if (palette.brass !== seen) {
    setSeen(palette.brass);
    setAccent(palette.brass);
  }
  const [spin, setSpin] = useState(0);
  const surprise = () => {
    const next = randomAccent();
    setAccent(next);
    setSpin((s) => s + 1);
    onBuild(fromAccent(next));
  };
  return (
    <div className="grain relative overflow-hidden rounded-[28px] bg-ink p-6 text-paper md:p-7">
      <motion.div
        className="absolute -top-24 -right-16 size-72 rounded-full blur-3xl"
        animate={{ backgroundColor: accent, opacity: 0.35 }}
        transition={{ duration: 0.8 }}
      />
      <motion.div
        className="absolute -bottom-28 left-10 size-64 rounded-full blur-3xl"
        animate={{ backgroundColor: palette.terra, opacity: 0.2 }}
        transition={{ duration: 0.8 }}
      />
      <div className="relative flex flex-wrap items-center gap-5">
        <label className="group relative size-20 shrink-0 cursor-pointer">
          <motion.span
            className="absolute inset-0 rounded-[22px] shadow-[0_20px_40px_-18px_rgba(0,0,0,0.7)] ring-2 ring-paper/20"
            animate={{ backgroundColor: accent }}
            transition={{ duration: 0.4 }}
          />
          <Wand2 className="absolute right-1.5 bottom-1.5 size-4 text-paper/80 drop-shadow" />
          <input
            type="color"
            value={accent}
            onChange={(e) => setAccent(e.target.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label="Brand colour"
          />
        </label>
        <div className="min-w-0 flex-1">
          <div className="eyebrow text-brass-light">Build from one colour</div>
          <h3 className="mt-1 font-display text-[22px] leading-tight">Pick your brand colour — we'll grow the rest.</h3>
          <p className="mt-1 text-[13px] text-paper/60">Pages, cards and text take a hint of its hue; the accents and their shades follow it.</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            className="text-paper hover:bg-paper/10"
            onClick={surprise}
            icon={
              <motion.span animate={{ rotate: spin * 360 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} className="inline-flex">
                <Dices className="size-4" />
              </motion.span>
            }
          >
            Surprise me
          </Button>
          <Button variant="brass" icon={<Sparkles className="size-4" />} onClick={() => onBuild(fromAccent(accent))}>
            Build palette
          </Button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ fine-tuning

function TokenRow({ token, value, onChange }: { token: ThemeToken; value: string; onChange: (value: string) => void }) {
  const meta = TOKEN_META[token];
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  // Follow outside changes (a preset, linked shades) without fighting the admin's typing.
  if (value !== shown) {
    setShown(value);
    setText(value);
  }
  const changed = value !== DEFAULT_PALETTE[token];
  return (
    <div className="group flex items-center gap-3 rounded-2xl p-2 transition hover:bg-ink/[0.03]">
      <label className="relative size-11 shrink-0 cursor-pointer">
        <motion.span
          className="absolute inset-0 rounded-xl ring-1 ring-ink/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition group-hover:scale-105"
          animate={{ backgroundColor: value }}
          transition={{ duration: 0.35 }}
        />
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label={meta.label}
        />
      </label>
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium text-ink">{meta.label}</div>
        <div className="truncate text-[12px] text-mute" title={meta.usage}>
          {meta.usage}
        </div>
      </div>
      <input
        value={text}
        spellCheck={false}
        maxLength={7}
        onChange={(e) => {
          const next = e.target.value.trim().toLowerCase();
          setText(next);
          const hex = next.startsWith('#') ? next : `#${next}`;
          if (/^#[0-9a-f]{6}$/.test(hex)) onChange(hex);
        }}
        onBlur={() => setText(value)}
        aria-label={`${meta.label} colour code`}
        className="w-[84px] rounded-xl border border-ink/12 bg-paper px-2.5 py-1.5 font-mono text-[12.5px] text-ink uppercase outline-none focus:border-brass focus:ring-4 focus:ring-brass/15"
      />
      <button
        type="button"
        onClick={() => onChange(DEFAULT_PALETTE[token])}
        title="Back to the original colour"
        aria-label={`Reset ${meta.label}`}
        className={cn('grid size-7 shrink-0 place-items-center rounded-full text-mute transition hover:bg-ink/5 hover:text-ink', !changed && 'invisible')}
      >
        <RotateCcw className="size-3.5" />
      </button>
    </div>
  );
}

// ------------------------------------------------------------------ preview

function Preview({ palette }: { palette: Palette }) {
  return (
    <div style={cssVars(palette) as CSSProperties} className="overflow-hidden rounded-[24px] bg-cream ring-1 ring-ink/10">
      <div className="grain relative overflow-hidden bg-ink px-5 pt-4 pb-7 text-paper md:px-7">
        <div className="absolute -top-20 right-0 size-64 rounded-full bg-brass/25 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <span className="font-display text-[17px]">mittimoney</span>
          <div className="flex items-center gap-4 text-[12px] text-paper/60">
            <span className="hidden sm:inline">Offerings</span>
            <span className="hidden sm:inline">How it works</span>
            <span className="rounded-full bg-brass px-3 py-1.5 font-medium text-ink">Start investing</span>
          </div>
        </div>
        <div className="relative mt-7 max-w-md">
          <div className="eyebrow text-brass-light">Fractional real estate</div>
          <div className="mt-2 font-display text-[30px] leading-[1.05]">
            Own a piece of <span className="text-gradient-brass">Gurugram</span>.
          </div>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-glow/15 px-3 py-1 text-[12px] text-glow">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-glow opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-glow" />
            </span>
            12 investors online
          </span>
        </div>
      </div>

      <div className="grid gap-3 p-4 md:grid-cols-2 md:p-5">
        <div className="overflow-hidden rounded-[20px] bg-paper shadow-[0_20px_40px_-30px_color-mix(in_srgb,var(--color-ink-soft)_60%,transparent)] ring-1 ring-ink/[0.06]">
          <div className="relative h-20 bg-gradient-to-br from-sand to-dune">
            <span className="absolute top-3 left-3">
              <Badge tone="success" dot>
                Open
              </Badge>
            </span>
          </div>
          <div className="p-4">
            <div className="font-display text-[18px] text-ink">Cyber Hub Tower</div>
            <div className="text-[12.5px] text-umber">DLF Phase 2, Gurugram</div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand">
              <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-brass to-terra" />
            </div>
            <div className="mt-2 flex justify-between text-[11.5px] text-mute">
              <span>68% subscribed</span>
              <span className="font-medium text-brass-deep">8.4% yield</span>
            </div>
          </div>
        </div>

        <div className="grain relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[color-mix(in_srgb,var(--color-moss)_45%,var(--color-ink))] via-ink to-ink p-4 text-paper">
          <div className="flex items-center gap-1.5 text-[11.5px] text-glow">
            <span className="size-1.5 rounded-full bg-glow" /> Earning now
          </div>
          <div className="mt-2 font-display text-[28px] leading-none">₹1,24,580</div>
          <div className="mt-1 text-[12px] text-paper/55">+₹38 since you opened this</div>
          <div className="mt-4 flex h-14 items-end gap-1.5">
            {[38, 52, 44, 66, 58, 80, 72, 95].map((h, i) => (
              <motion.span
                key={i}
                className="flex-1 rounded-t-md bg-gradient-to-t from-moss to-brass"
                initial={{ height: 0 }}
                animate={{ height: `${h}%` }}
                transition={{ delay: 0.1 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-[20px] bg-paper p-4 ring-1 ring-ink/[0.06] md:col-span-2">
          <Badge tone="success">Confirmed</Badge>
          <Badge tone="warning">Pending</Badge>
          <Badge tone="danger">Rejected</Badge>
          <Badge tone="info">KYC review</Badge>
          <Badge tone="brass">Featured</Badge>
          <Badge tone="neutral">Draft</Badge>
          <span className="flex-1" />
          <Button size="sm" variant="outline">
            Details
          </Button>
          <Button size="sm" variant="brass">
            Invest
          </Button>
          <Button size="sm">Continue</Button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ readability

function Readability({ palette }: { palette: Palette }) {
  const rows = READABILITY.map((pair) => {
    const ratio = contrast(palette[pair.fg], palette[pair.bg]);
    const pass = ratio >= (pair.large ? 3 : 4.5);
    return { ...pair, ratio, pass };
  });
  const passing = rows.filter((r) => r.pass).length;
  return (
    <Panel
      title="Readability"
      subtitle="Checked against the web's accessibility standard (WCAG) as you change colours."
      action={
        <motion.span
          key={passing}
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          className={cn(
            'shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold',
            passing === rows.length ? 'bg-sage text-moss' : 'bg-amber text-amber-ink',
          )}
        >
          {passing} of {rows.length} readable
        </motion.span>
      }
    >
      <div className="grid gap-2 md:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-3 rounded-2xl border border-ink/[0.06] p-2.5">
            <span
              className="grid h-10 w-14 shrink-0 place-items-center rounded-xl font-display text-[18px] transition-colors duration-500"
              style={{ color: palette[r.fg], background: palette[r.bg] }}
            >
              Aa
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] text-ink">{r.label}</div>
              <div className="text-[11.5px] text-mute">
                {TOKEN_META[r.fg].label} on {TOKEN_META[r.bg].label.toLowerCase()} · {r.ratio.toFixed(1)}:1
              </div>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={r.pass ? 'ok' : 'low'}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', r.pass ? 'bg-sage text-moss' : 'bg-blush text-rust')}
              >
                {r.pass ? (r.ratio >= 7 ? 'AAA' : 'AA') : 'Hard to read'}
              </motion.span>
            </AnimatePresence>
          </div>
        ))}
      </div>
    </Panel>
  );
}
