import { motion, Reorder, useDragControls } from 'motion/react';
import { Eye, EyeOff, GripVertical, Lock } from 'lucide-react';
import { cn } from '@/lib/cn';
import { completeLayout, type LayoutSectionId } from '@/site/useSite';
import type { SiteContent } from '@/types/api';
import { LANDING } from './meta';
import { Panel, type SectionProps } from './parts';

type Row = SiteContent['layout'][number];

/**
 * Which landing sections show, in what order. Rows drag to reorder; the miniature page on the right follows along
 * so the effect is visible before publishing. The hero always opens the page and the footer always closes it.
 */
export function LayoutEditor({ draft, update }: SectionProps) {
  const rows = completeLayout(draft.layout);
  const setRows = (next: Row[]) => update((d) => void (d.layout = next));
  const toggle = (id: string) => setRows(rows.map((r) => (r.id === id ? { ...r, visible: !r.visible } : r)));
  const shown = rows.filter((r) => r.visible).length;

  return (
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <Panel title="Sections" subtitle={`Drag to reorder · ${shown} of ${rows.length} shown. Links to a hidden section disappear from the header and footer.`}>
        <FixedRow label="Hero" />
        {/* Ids, not row objects: every edit clones the draft, and Reorder tracks items by identity. */}
        <Reorder.Group
          axis="y"
          values={rows.map((r) => r.id)}
          onReorder={(ids: string[]) => setRows(ids.map((id) => rows.find((r) => r.id === id)!))}
          className="my-2 space-y-2"
        >
          {rows.map((row) => (
            <LayoutRow key={row.id} row={row} onToggle={() => toggle(row.id)} />
          ))}
        </Reorder.Group>
        <FixedRow label="Footer" />
      </Panel>
      <div className="xl:sticky xl:top-6 xl:self-start">
        <Panel title="Page outline" subtitle="Top to bottom, as visitors scroll.">
          <MiniPage rows={rows} />
        </Panel>
      </div>
    </div>
  );
}

function LayoutRow({ row, onToggle }: { row: Row; onToggle: () => void }) {
  const meta = LANDING[row.id as LayoutSectionId];
  const controls = useDragControls();
  const Icon = meta.icon;
  return (
    <Reorder.Item
      value={row.id}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.02, boxShadow: '0 24px 50px -20px color-mix(in srgb, var(--color-ink-soft) 45%, transparent)', zIndex: 10 }}
      className={cn(
        'relative flex items-center gap-3 rounded-2xl border bg-paper px-3 py-3 transition-colors',
        row.visible ? 'border-ink/[0.08]' : 'border-dashed border-ink/15 bg-sand/40',
      )}
    >
      <button
        type="button"
        onPointerDown={(e) => controls.start(e)}
        className="cursor-grab touch-none rounded-lg p-1 text-mute hover:bg-ink/5 hover:text-ink active:cursor-grabbing"
        aria-label={`Drag ${meta.label}`}
      >
        <GripVertical className="size-4" />
      </button>
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-xl transition-colors',
          row.visible ? 'bg-ink text-brass-light' : 'bg-ink/[0.06] text-mute',
        )}
      >
        <Icon className="size-[18px]" />
      </span>
      <span className={cn('min-w-0 flex-1 transition-opacity', !row.visible && 'opacity-55')}>
        <span className="block truncate text-[14.5px] font-semibold text-ink">{meta.label}</span>
        <span className="block truncate text-[12.5px] text-mute">{meta.description}</span>
      </span>
      <Switch on={row.visible} onClick={onToggle} label={row.visible ? `Hide ${meta.label}` : `Show ${meta.label}`} />
    </Reorder.Item>
  );
}

function FixedRow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-ink/[0.03] px-4 py-2.5 text-[13px] text-mute">
      <Lock className="size-3.5" /> {label} <span className="ml-auto text-[11.5px]">Always shown</span>
    </div>
  );
}

function Switch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn('relative flex h-7 w-[52px] shrink-0 items-center rounded-full px-1 transition-colors', on ? 'bg-moss' : 'bg-ink/15')}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={cn('grid size-5 place-items-center rounded-full bg-paper shadow', on && 'ml-auto')}
      >
        {on ? <Eye className="size-3 text-moss" /> : <EyeOff className="size-3 text-mute" />}
      </motion.span>
    </button>
  );
}

/** A wireframe of the page: hero, the visible sections in order (hidden ones fade out), footer. */
function MiniPage({ rows }: { rows: Row[] }) {
  return (
    <div className="mx-auto w-full max-w-[260px] overflow-hidden rounded-[22px] border border-ink/10 bg-cream p-2 shadow-[0_30px_60px_-35px_color-mix(in_srgb,var(--color-ink-soft)_60%,transparent)]">
      <div className="mb-1.5 flex gap-1 px-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1.5 rounded-full bg-ink/15" />
        ))}
      </div>
      <div className="grid h-20 place-items-center rounded-xl bg-ink text-[10px] font-semibold tracking-wide text-brass-light">HERO</div>
      <motion.div layout className="mt-1.5 space-y-1.5">
        {rows.map((row) => {
          const meta = LANDING[row.id as LayoutSectionId];
          const Icon = meta.icon;
          return (
            <motion.div
              key={row.id}
              layout
              animate={{ opacity: row.visible ? 1 : 0.25, height: row.visible ? 34 : 14 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className={cn(
                'flex items-center gap-1.5 overflow-hidden rounded-lg px-2 text-[10px] font-medium',
                row.visible ? 'bg-paper text-umber shadow-sm' : 'bg-ink/10 text-mute',
              )}
            >
              <Icon className="size-3 shrink-0" />
              {row.visible && <span className="truncate">{meta.label}</span>}
            </motion.div>
          );
        })}
      </motion.div>
      <div className="mt-1.5 grid h-10 place-items-center rounded-xl bg-ink/90 text-[10px] font-semibold tracking-wide text-paper/60">FOOTER</div>
    </div>
  );
}
