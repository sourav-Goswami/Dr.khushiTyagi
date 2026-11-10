import { useState } from 'react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import { ArrowDown, ArrowUp, ChevronDown, ClipboardPaste, Copy, EyeOff, GitBranch, GripVertical, Lock, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { FieldType, FormField, FormOption, FormPlacement } from '@/types/api';
import { CHOICE_TYPES, newId, text } from '@/forms/logic';
import { FIELD_KINDS, kindOf, LOCKED, SYSTEM_NAMES } from '../fieldTypes';
import { BilingualInput, NumberInput, Segmented, selectClass, SwitchRow } from './controls';

interface QuestionCardProps {
  field: FormField;
  number?: number;
  fields: FormField[];
  placement?: FormPlacement;
  selected: boolean;
  onSelect: () => void;
  onChange: (field: FormField) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onMove: (by: -1 | 1) => void;
}

const CONDITION_SOURCES: FieldType[] = ['SINGLE_CHOICE', 'MULTI_CHOICE', 'DROPDOWN', 'YES_NO'];

export function QuestionCard({ field, number, fields, placement, selected, onSelect, onChange, onRemove, onDuplicate, onMove }: QuestionCardProps) {
  const controls = useDragControls();
  const kind = kindOf(field.type);
  const Icon = kind.icon;
  const system = field.system;
  const locked = !!system && LOCKED.has(system);
  const title = field.label?.en?.trim() || (system ? SYSTEM_NAMES[system] : 'Untitled question');
  const position = fields.findIndex((f) => f.id === field.id);
  const source = field.showIf ? fields.find((f) => f.id === field.showIf!.field) : undefined;
  const brokenCondition = !!field.showIf && (!source || fields.indexOf(source) > position);

  return (
    <Reorder.Item
      value={field}
      dragListener={false}
      dragControls={controls}
      id={`q-${field.id}`}
      className="relative"
      whileDrag={{ scale: 1.02, boxShadow: '0 30px 60px -30px rgba(21,17,13,0.45)', zIndex: 20 }}
      layout="position"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'overflow-hidden rounded-[22px] border bg-paper transition-[border-color,box-shadow] duration-200',
          selected
            ? 'border-brass shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brass)_18%,transparent),0_24px_50px_-34px_var(--color-brass)]'
            : 'border-ink/[0.08] hover:border-ink/20',
          field.hidden && !selected && 'opacity-60',
        )}
      >
        <div className="flex items-center gap-2 py-2.5 pr-2 pl-1.5">
          <button
            type="button"
            aria-label="Drag to reorder"
            onPointerDown={(e) => controls.start(e)}
            className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-mute/60 hover:bg-sand hover:text-ink active:cursor-grabbing"
          >
            <GripVertical className="size-4" />
          </button>
          <button type="button" onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', kind.tint)}>
              <Icon className="size-[17px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                {number !== undefined && <span className="text-[11.5px] font-semibold text-brass-deep tabular-nums">{String(number).padStart(2, '0')}</span>}
                <span className={cn('truncate text-[14.5px] text-ink', !field.label?.en?.trim() && !system && 'text-mute italic')}>{title}</span>
              </span>
              <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-mute">{system ? 'Built-in · ' + kind.name : kind.name}</span>
                {field.required && <Chip className="bg-brass/15 text-brass-deep">Required</Chip>}
                {field.hidden && (
                  <Chip className="bg-ink/[0.06] text-umber">
                    <EyeOff className="size-3" /> Hidden
                  </Chip>
                )}
                {locked && (
                  <Chip className="bg-ink/[0.06] text-umber">
                    <Lock className="size-3" /> Always asked
                  </Chip>
                )}
                {field.showIf && (
                  <Chip className={brokenCondition ? 'bg-blush text-rust' : 'bg-sky text-sky-ink'}>
                    <GitBranch className="size-3" /> {brokenCondition ? 'Move below its trigger' : 'Conditional'}
                  </Chip>
                )}
                {field.contact && (
                  <Chip className="bg-sage text-moss">
                    <UserPlus className="size-3" /> Lead {field.contact}
                  </Chip>
                )}
              </span>
            </span>
          </button>
          <motion.span animate={{ rotate: selected ? 180 : 0 }} className="text-mute">
            <ChevronDown className="size-4" />
          </motion.span>
        </div>

        <AnimatePresence initial={false}>
          {selected && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <Editor field={field} fields={fields} placement={placement} onChange={onChange} />
              <div className="flex items-center gap-1 border-t border-ink/[0.06] bg-cream/50 px-3 py-2">
                <SmallButton label="Move up" onClick={() => onMove(-1)} disabled={position === 0}>
                  <ArrowUp className="size-4" />
                </SmallButton>
                <SmallButton label="Move down" onClick={() => onMove(1)} disabled={position === fields.length - 1}>
                  <ArrowDown className="size-4" />
                </SmallButton>
                <span className="flex-1" />
                {!system && (
                  <>
                    <SmallButton label="Duplicate" onClick={onDuplicate}>
                      <Copy className="size-4" />
                    </SmallButton>
                    <SmallButton label="Delete question" onClick={onRemove} danger>
                      <Trash2 className="size-4" />
                    </SmallButton>
                  </>
                )}
                {system && <span className="pr-2 text-[11.5px] text-mute">Built-in fields can be moved and relabelled, not removed.</span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </Reorder.Item>
  );
}

function Chip({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-1.5 py-px font-medium', className)}>{children}</span>;
}

function SmallButton({
  label,
  onClick,
  children,
  danger,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'grid size-8 place-items-center rounded-lg text-mute transition-colors disabled:opacity-30',
        danger ? 'hover:bg-blush hover:text-rust' : 'hover:bg-sand hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

function Editor({
  field,
  fields,
  placement,
  onChange,
}: {
  field: FormField;
  fields: FormField[];
  placement?: FormPlacement;
  onChange: (f: FormField) => void;
}) {
  const system = field.system;
  const locked = !!system && LOCKED.has(system);
  const set = (change: Partial<FormField>) => onChange({ ...field, ...change });
  const position = fields.findIndex((f) => f.id === field.id);
  const sources = fields.slice(0, position).filter((f) => !f.system && CONDITION_SOURCES.includes(f.type));
  const textual = ['SHORT_TEXT', 'LONG_TEXT', 'EMAIL', 'PHONE', 'NUMBER', 'DROPDOWN'].includes(field.type);
  const contactRole = field.type === 'SHORT_TEXT' ? 'name' : field.type === 'EMAIL' ? 'email' : field.type === 'PHONE' ? 'phone' : null;
  const contactTaken = contactRole ? fields.some((f) => f.id !== field.id && f.contact === contactRole) : false;

  return (
    <div className="space-y-4 border-t border-ink/[0.06] px-4 pt-4 pb-5">
      {!system && (
        <div>
          <div className="mb-1.5 text-[12px] font-medium tracking-wide text-umber/80 uppercase">Kind</div>
          <TypePicker
            value={field.type}
            onChange={(type) => {
              const toChoice = CHOICE_TYPES.includes(type);
              set({
                type,
                options: toChoice
                  ? field.options?.length
                    ? field.options
                    : [
                        { id: newId('o'), label: text('First choice') },
                        { id: newId('o'), label: text('Second choice') },
                      ]
                  : undefined,
                min: undefined,
                max: type === 'RATING' ? 5 : undefined,
                contact: undefined,
                required: type === 'STATEMENT' ? false : field.required,
              });
            }}
          />
        </div>
      )}

      <BilingualInput
        label={field.type === 'STATEMENT' ? 'Heading' : system ? 'Label' : 'Question'}
        value={field.label}
        onChange={(label) => set({ label })}
        placeholder={system ? `Leave blank to keep the site’s wording (“${SYSTEM_NAMES[system]}”)` : 'Ask something…'}
        required={!system}
        autoFocus={!system && !field.label?.en}
      />
      {field.type !== 'CONSENT' && (
        <BilingualInput
          label={field.type === 'STATEMENT' ? 'Text under the heading' : 'Help text'}
          value={field.help}
          onChange={(help) => set({ help })}
          placeholder="Optional — a line of guidance"
          multiline={field.type === 'STATEMENT'}
        />
      )}
      {(textual || system) && field.type !== 'STATEMENT' && system !== 'password' && (
        <BilingualInput
          label="Placeholder"
          value={field.placeholder}
          onChange={(placeholder) => set({ placeholder })}
          placeholder="Optional — shown faintly in the empty box"
        />
      )}

      {CHOICE_TYPES.includes(field.type) && <OptionsEditor options={field.options ?? []} onChange={(options) => set({ options })} />}

      {field.type === 'RATING' && (
        <div>
          <div className="mb-1.5 text-[12px] font-medium tracking-wide text-umber/80 uppercase">Scale</div>
          <Segmented
            layoutId={`scale-${field.id}`}
            value={field.max ?? 5}
            onChange={(max) => set({ max })}
            items={[3, 4, 5, 7, 10].map((n) => ({ value: n, label: n <= 7 ? `${n} ★` : `1–${n}` }))}
          />
        </div>
      )}
      {field.type === 'NUMBER' && (
        <div className="flex gap-3">
          <NumberInput label="Smallest" value={field.min} onChange={(min) => set({ min })} placeholder="No limit" />
          <NumberInput label="Largest" value={field.max} onChange={(max) => set({ max })} placeholder="No limit" />
        </div>
      )}
      {field.type === 'MULTI_CHOICE' && (
        <div className="flex gap-3">
          <NumberInput label="Tick at least" value={field.min} onChange={(min) => set({ min })} placeholder="Any" min={0} max={field.options?.length} />
          <NumberInput label="Tick at most" value={field.max} onChange={(max) => set({ max })} placeholder="Any" min={0} max={field.options?.length} />
        </div>
      )}
      {(field.type === 'SHORT_TEXT' || field.type === 'LONG_TEXT') && !system && (
        <div className="max-w-[220px]">
          <NumberInput
            label="Longest answer (characters)"
            value={field.max}
            onChange={(max) => set({ max })}
            placeholder={field.type === 'SHORT_TEXT' ? '300' : '4000'}
            min={1}
          />
        </div>
      )}

      {field.type !== 'STATEMENT' && (
        <div className="grid gap-2 sm:grid-cols-2">
          <SwitchRow
            title="Required"
            hint="People can’t send the form without it."
            on={!!field.required}
            disabled={locked || field.hidden}
            lockedNote={locked ? 'Always required — the site needs it.' : undefined}
            onChange={(required) => set({ required })}
          />
          {system && !locked && (
            <SwitchRow
              title="Hide this field"
              hint="Take it off the form for now."
              on={!!field.hidden}
              onChange={(hidden) => set({ hidden, required: hidden ? false : field.required })}
            />
          )}
          {!placement && contactRole && (
            <SwitchRow
              title={`It’s the person’s ${contactRole}`}
              hint={contactTaken ? `Another question is already the ${contactRole}.` : 'Used when responses are added to Leads.'}
              on={field.contact === contactRole}
              disabled={contactTaken && field.contact !== contactRole}
              onChange={(on) => set({ contact: on ? contactRole : undefined })}
            />
          )}
        </div>
      )}

      {!system && <ConditionEditor field={field} sources={sources} onChange={(showIf) => set({ showIf })} />}
    </div>
  );
}

function TypePicker({ value, onChange }: { value: FieldType; onChange: (t: FieldType) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {FIELD_KINDS.map((k) => {
        const on = k.type === value;
        return (
          <button
            key={k.type}
            type="button"
            onClick={() => onChange(k.type)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[12.5px] transition-all',
              on ? 'border-ink bg-ink text-paper' : 'border-ink/10 bg-paper text-umber hover:border-ink/30',
            )}
          >
            <k.icon className="size-3.5" /> {k.name}
          </button>
        );
      })}
    </div>
  );
}

function OptionsEditor({ options, onChange }: { options: FormOption[]; onChange: (o: FormOption[]) => void }) {
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[12px] font-medium tracking-wide text-umber/80 uppercase">Choices</span>
        <button type="button" onClick={() => setPasting((v) => !v)} className="inline-flex items-center gap-1 text-[12px] text-brass-deep hover:underline">
          <ClipboardPaste className="size-3.5" /> Paste a list
        </button>
      </div>
      <AnimatePresence>
        {pasting && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mb-3 rounded-2xl border border-dashed border-brass/50 bg-brass/5 p-3">
              <textarea
                rows={4}
                autoFocus
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                placeholder={'One choice per line. For Hindi, add it after a |\nMorning | सुबह\nEvening | शाम'}
                className="w-full rounded-xl border border-ink/12 bg-paper px-3 py-2 text-[13.5px] outline-none focus:border-brass"
              />
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" className="rounded-lg px-3 py-1.5 text-[12.5px] text-mute hover:bg-sand" onClick={() => setPasting(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="rounded-lg bg-ink px-3 py-1.5 text-[12.5px] text-paper"
                  onClick={() => {
                    const added = pasted
                      .split('\n')
                      .map((line) => line.split('|').map((p) => p.trim()))
                      .filter(([en]) => en)
                      .map(([en, hi]) => ({ id: newId('o'), label: text(en, hi ?? '') }));
                    const keep = options.filter((o) => o.label.en.trim());
                    onChange([...keep, ...added].slice(0, 30));
                    setPasted('');
                    setPasting(false);
                  }}
                >
                  Add these
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <Reorder.Group axis="y" values={options} onReorder={onChange} className="space-y-2">
        {options.map((option, i) => (
          <OptionRow
            key={option.id}
            option={option}
            index={i}
            canRemove={options.length > 1}
            onChange={(o) => onChange(options.map((x) => (x.id === o.id ? o : x)))}
            onRemove={() => onChange(options.filter((x) => x.id !== option.id))}
          />
        ))}
      </Reorder.Group>
      {options.length < 30 && (
        <button
          type="button"
          onClick={() => onChange([...options, { id: newId('o'), label: text('') }])}
          className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-ink/20 px-3 py-2 text-[13px] text-umber transition-colors hover:border-brass hover:text-brass-deep"
        >
          <Plus className="size-3.5" /> Add a choice
        </button>
      )}
    </div>
  );
}

function OptionRow({
  option,
  index,
  canRemove,
  onChange,
  onRemove,
}: {
  option: FormOption;
  index: number;
  canRemove: boolean;
  onChange: (o: FormOption) => void;
  onRemove: () => void;
}) {
  const controls = useDragControls();
  const input =
    'h-9 w-full min-w-0 rounded-lg border border-ink/12 bg-paper px-2.5 text-[13.5px] outline-none transition focus:border-brass focus:ring-4 focus:ring-brass/15';
  return (
    <Reorder.Item
      value={option}
      dragListener={false}
      dragControls={controls}
      className="flex items-center gap-1.5"
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
    >
      <button
        type="button"
        aria-label="Drag"
        onPointerDown={(e) => controls.start(e)}
        className="grid size-7 shrink-0 cursor-grab touch-none place-items-center text-mute/50 hover:text-ink"
      >
        <GripVertical className="size-3.5" />
      </button>
      <span className="grid size-6 shrink-0 place-items-center rounded-md bg-sand text-[10.5px] font-semibold text-umber">
        {String.fromCharCode(65 + index)}
      </span>
      <input
        className={cn(input, !option.label.en.trim() && 'border-rust/60')}
        value={option.label.en}
        placeholder={`Choice ${index + 1}`}
        aria-label={`Choice ${index + 1} in English`}
        onChange={(e) => onChange({ ...option, label: { ...option.label, en: e.target.value } })}
      />
      <input
        className={input}
        lang="hi"
        value={option.label.hi}
        placeholder="हिंदी"
        aria-label={`Choice ${index + 1} in Hindi`}
        onChange={(e) => onChange({ ...option, label: { ...option.label, hi: e.target.value } })}
      />
      <button
        type="button"
        aria-label="Remove choice"
        disabled={!canRemove}
        onClick={onRemove}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-mute hover:bg-blush hover:text-rust disabled:opacity-30"
      >
        <X className="size-4" />
      </button>
    </Reorder.Item>
  );
}

function ConditionEditor({ field, sources, onChange }: { field: FormField; sources: FormField[]; onChange: (c?: FormField['showIf']) => void }) {
  const rule = field.showIf;
  const source = sources.find((s) => s.id === rule?.field);
  if (!sources.length && !rule) {
    return <p className="text-[12px] text-mute">Tip: put a choice or yes/no question above this one to show it only for certain answers.</p>;
  }
  const answersOf = (s?: FormField) =>
    s?.type === 'YES_NO'
      ? [
          { id: 'yes', label: 'Yes' },
          { id: 'no', label: 'No' },
        ]
      : (s?.options ?? []).map((o) => ({ id: o.id, label: o.label.en || '—' }));
  return (
    <div className="rounded-2xl border border-sky-ink/15 bg-sky/50 p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-sky-ink">
          <GitBranch className="size-4" /> Show only for some answers
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={!!rule}
          onClick={() => {
            if (rule) return onChange(undefined);
            const first = sources[sources.length - 1];
            onChange({ field: first.id, equals: answersOf(first)[0]?.id ?? 'yes' });
          }}
          className="text-[12.5px] text-sky-ink underline underline-offset-2"
        >
          {rule ? 'Always show' : 'Add a condition'}
        </button>
      </div>
      {rule && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 grid items-center gap-2 text-[13px] text-sky-ink sm:grid-cols-[auto_1fr_auto_1fr]"
        >
          <span>When</span>
          <div className="relative">
            <select
              className={selectClass}
              value={rule.field}
              onChange={(e) => onChange({ field: e.target.value, equals: answersOf(sources.find((s) => s.id === e.target.value))[0]?.id ?? '' })}
            >
              {!source && <option value={rule.field}>(question moved below — pick again)</option>}
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label?.en || 'Untitled'}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-mute" />
          </div>
          <span>{source?.type === 'MULTI_CHOICE' ? 'includes' : 'is'}</span>
          <div className="relative">
            <select className={selectClass} value={rule.equals} onChange={(e) => onChange({ ...rule, equals: e.target.value })}>
              {answersOf(source).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-mute" />
          </div>
        </motion.div>
      )}
    </div>
  );
}
