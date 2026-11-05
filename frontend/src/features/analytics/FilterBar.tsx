import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarRange, SlidersHorizontal, X } from 'lucide-react';
import { useAnalyticsOptions } from '@/api/analytics';
import { useManagedProperties } from '@/api/manage';
import { cn } from '@/lib/cn';
import { RANGES, todayIst, useAnalyticsFilters, type FilterKey, type RangeKey } from './filters';
import { DEVICE_LABEL, LANGUAGE_LABEL } from './labels';

const pill = 'h-9 rounded-full border border-ink/10 bg-paper/80 px-3.5 text-[12.5px] text-ink outline-none transition hover:border-ink/25 focus:border-brass';

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value?: string;
  options: { value: string; label: string }[];
  onChange: (value: string | undefined) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || undefined)}
      className={cn(pill, 'appearance-none pr-8', value && 'border-brass/60 bg-brass/10 font-medium')}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%236e6558' fill='none' stroke-width='1.5'/%3E%3C/svg%3E\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 12px center',
      }}
    >
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

const ADMIN_FILTERS: { key: FilterKey; label: string; option: 'browser' | 'os' | 'region' | 'city' | 'country' | 'source' | 'language' }[] = [
  { key: 'browser', label: 'Any browser', option: 'browser' },
  { key: 'os', label: 'Any system', option: 'os' },
  { key: 'region', label: 'Any state', option: 'region' },
  { key: 'city', label: 'Any city', option: 'city' },
  { key: 'country', label: 'Any country', option: 'country' },
  { key: 'source', label: 'Any source', option: 'source' },
  { key: 'language', label: 'Any language', option: 'language' },
];

/** Today · 7 days · … · All time, or a custom range — shared by every analytics view. */
export function RangePicker({ defaultRange = '7d' }: { defaultRange?: RangeKey }) {
  const { params, range, update } = useAnalyticsFilters(defaultRange);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-ink/10 bg-paper/70 p-1">
        {[...RANGES, { value: 'custom' as const, label: 'Custom' }].map((r) => {
          const on = range === r.value;
          return (
            <button
              key={r.value}
              type="button"
              onClick={() =>
                update({
                  range: r.value === defaultRange ? undefined : r.value,
                  ...(r.value === 'custom' ? { from: params.from, to: params.to } : { from: undefined, to: undefined }),
                })
              }
              className={cn(
                'relative shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors',
                on ? 'text-paper' : 'text-mute hover:text-ink',
              )}
            >
              {on && (
                <motion.span
                  layoutId="analytics-range"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative flex items-center gap-1.5">
                {r.value === 'custom' && <CalendarRange className="size-3.5" />}
                {r.label}
              </span>
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {range === 'custom' && (
          <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="flex items-center gap-1.5">
            <input type="date" aria-label="From" className={pill} value={params.from} max={params.to} onChange={(e) => update({ from: e.target.value })} />
            <span className="text-mute">→</span>
            <input
              type="date"
              aria-label="To"
              className={pill}
              value={params.to}
              min={params.from}
              max={todayIst()}
              onChange={(e) => update({ to: e.target.value })}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Date range, audience, device and offering for everyone; browser, system, place, source and language for admins. */
export function FilterBar({ admin }: { admin: boolean }) {
  const { params, update, active, clear } = useAnalyticsFilters();
  const { data: options } = useAnalyticsOptions(admin);
  const { data: properties } = useManagedProperties();
  const [more, setMore] = useState(() => ADMIN_FILTERS.some((f) => params[f.key]));

  return (
    <div className="space-y-3">
      <RangePicker />

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full border border-ink/10 bg-paper/70 p-1">
          {(
            [
              [undefined, 'Everyone'],
              ['INVESTORS', 'Investors'],
              ['GUESTS', 'Guests'],
            ] as const
          ).map(([value, label]) => {
            const on = (params.audience ?? undefined) === value;
            return (
              <button
                key={label}
                type="button"
                onClick={() => update({ audience: value })}
                className={cn('relative rounded-full px-3 py-1 text-[12px] font-medium transition-colors', on ? 'text-ink' : 'text-mute hover:text-ink')}
              >
                {on && (
                  <motion.span
                    layoutId="analytics-audience"
                    className="absolute inset-0 rounded-full bg-brass/25"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>
        <Choice
          label="Any device"
          value={params.device}
          options={Object.entries(DEVICE_LABEL).map(([value, label]) => ({ value, label }))}
          onChange={(device) => update({ device })}
        />
        <Choice
          label="All offerings"
          value={params.propertyId}
          options={(properties?.content ?? []).map((p) => ({ value: p.id, label: p.name }))}
          onChange={(propertyId) => update({ propertyId })}
        />
        {admin && (
          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            className={cn(pill, 'inline-flex items-center gap-1.5', more && 'border-ink bg-ink text-paper hover:border-ink')}
          >
            <SlidersHorizontal className="size-3.5" /> More filters
          </button>
        )}
        <AnimatePresence>
          {active.length > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={clear}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-rust transition hover:bg-rust/10"
            >
              <X className="size-3.5" /> Clear {active.length} filter{active.length > 1 ? 's' : ''}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {admin && more && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-2 pt-1">
              {ADMIN_FILTERS.map((f) => (
                <Choice
                  key={f.key}
                  label={f.label}
                  value={params[f.key] as string | undefined}
                  options={(options?.values[f.option] ?? []).map((v) => ({ value: v, label: f.option === 'language' ? (LANGUAGE_LABEL[v] ?? v) : v }))}
                  onChange={(value) => update({ [f.key]: value })}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
