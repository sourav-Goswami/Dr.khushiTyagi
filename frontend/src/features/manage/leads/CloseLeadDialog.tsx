import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Stamp } from 'lucide-react';
import { useCloseLead } from '@/api/manage';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input, Textarea } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { date, relativeTime } from '@/lib/format';
import { toProblem } from '@/lib/http';
import type { Lead, LeadChannel, LeadOutcome } from '@/types/api';
import { CHANNEL_ORDER, CHANNELS, monthsFromNow, OUTCOME_ORDER, OUTCOMES, today } from './closingMeta';

const NOTE_MAX = 2000;
const SLAM_DELAY = 0.2;
const QUICK_DATES = [
  { label: 'In 1 month', months: 1 },
  { label: 'In 3 months', months: 3 },
  { label: 'In 6 months', months: 6 },
];

/** The rubber stamp a closed lead carries. */
export function LeadStamp({ outcome, size = 'md', className }: { outcome: LeadOutcome; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const meta = OUTCOMES[outcome];
  return (
    <span
      className={cn(
        'inline-flex -rotate-[7deg] flex-col items-center rounded-lg border-[3px] border-double border-current font-semibold tracking-[0.14em] uppercase select-none',
        meta.ink,
        size === 'sm' && 'px-2 py-0.5 text-[10px] leading-tight',
        size === 'md' && 'px-3 py-1 text-[12px] leading-tight',
        size === 'lg' && 'border-[5px] px-6 py-2.5 text-[22px] leading-none',
        className,
      )}
    >
      {outcome !== 'OTHER' && <span className={cn('tracking-[0.3em] opacity-70', size === 'lg' ? 'mb-1.5 text-[10px]' : 'text-[7px]')}>Closed</span>}
      {meta.stamp}
    </span>
  );
}

/** Asks what happened when the desk contacted a lead, then stamps the lead closed. Also edits an existing report. */
export function CloseLeadDialog({ lead, onClose }: { lead: Lead | null; onClose: () => void }) {
  const [closed, setClosed] = useState<Lead | null>(null);

  const dismiss = () => {
    setClosed(null);
    onClose();
  };

  const editing = !!lead?.closingReport && lead.status === 'CLOSED';
  return (
    <Dialog
      open={!!lead}
      onClose={dismiss}
      title={closed ? `${closed.name}'s enquiry is closed` : editing ? 'Update the closing report' : 'How did it end?'}
      description={closed ? undefined : lead ? `A few words now save the next person a phone call to ${lead.name}.` : undefined}
      className="sm:max-w-xl"
    >
      {lead && (closed?.closingReport ? <StampedSlip lead={closed} onDone={dismiss} /> : <ReportForm lead={lead} onClosed={setClosed} />)}
    </Dialog>
  );
}

function ReportForm({ lead, onClosed }: { lead: Lead; onClosed: (lead: Lead) => void }) {
  const close = useCloseLead();
  const previous = lead.closingReport;
  const [outcome, setOutcome] = useState<LeadOutcome | null>(previous?.outcome ?? null);
  const [channel, setChannel] = useState<LeadChannel>(previous?.channel ?? (lead.phone ? 'PHONE' : 'EMAIL'));
  const [note, setNote] = useState(previous?.note ?? '');
  const [followUpOn, setFollowUpOn] = useState(previous?.followUpOn ?? '');
  const [error, setError] = useState<string>();
  const reduced = useReducedMotion();
  const ready = !!outcome && note.trim().length > 0;
  const meta = outcome ? OUTCOMES[outcome] : null;

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!ready || close.isPending) return;
    setError(undefined);
    try {
      const saved = await close.mutateAsync({
        id: lead.id,
        outcome,
        channel,
        note: note.trim(),
        followUpOn: outcome === 'INTERESTED_LATER' && followUpOn ? followUpOn : undefined,
      });
      onClosed(saved);
    } catch (err) {
      setError(toProblem(err).detail);
    }
  };

  const submitOnShortcut = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit();
  };

  return (
    <form onSubmit={submit} onKeyDown={submitOnShortcut} className="space-y-6">
      {/* The dialog takes on the colour of the chosen outcome. */}
      <AnimatePresence>
        {meta && (
          <motion.div
            key={outcome}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-72"
            style={{ background: `radial-gradient(460px 240px at 90% 0%, color-mix(in srgb, ${meta.color} 24%, transparent), transparent)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />
        )}
      </AnimatePresence>

      {lead.message && (
        <figure className="relative rounded-2xl border-l-[3px] border-brass bg-sand/60 px-4 py-3">
          <figcaption className="text-[11px] font-medium tracking-wide text-mute uppercase">They wrote, {relativeTime(lead.createdAt)}</figcaption>
          <blockquote className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-umber">{lead.message}</blockquote>
        </figure>
      )}

      <fieldset className="relative">
        <legend className="mb-2.5 text-[13px] font-medium text-umber">What was the outcome?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {OUTCOME_ORDER.map((id, i) => {
            const m = OUTCOMES[id];
            const selected = outcome === id;
            const Icon = m.icon;
            return (
              <motion.button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => setOutcome(id)}
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.035, type: 'spring', stiffness: 380, damping: 28 }}
                whileHover={reduced ? undefined : { y: -2 }}
                whileTap={reduced ? undefined : { scale: 0.96 }}
                className={cn(
                  'flex min-h-[84px] flex-col items-start justify-between gap-2 rounded-2xl p-3 text-left text-[13px] leading-snug font-medium ring-1 transition-colors duration-200',
                  selected ? cn(m.tile, 'ring-2') : 'bg-paper text-umber ring-ink/10 hover:ring-ink/25',
                )}
              >
                <motion.span
                  key={String(selected)}
                  initial={selected && !reduced ? { scale: 0.5, rotate: -18 } : false}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 14 }}
                >
                  <Icon className="size-[18px]" strokeWidth={selected ? 2.25 : 1.75} />
                </motion.span>
                {m.label}
              </motion.button>
            );
          })}
        </div>
      </fieldset>

      <AnimatePresence initial={false}>
        {outcome === 'INTERESTED_LATER' && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="relative overflow-hidden"
          >
            <div className="rounded-2xl bg-amber/60 p-4">
              <Input
                label="When should we call back? (optional)"
                type="date"
                min={today()}
                value={followUpOn}
                onChange={(e) => setFollowUpOn(e.target.value)}
              />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_DATES.map((q) => (
                  <button
                    key={q.months}
                    type="button"
                    onClick={() => setFollowUpOn(monthsFromNow(q.months))}
                    className={cn(
                      'rounded-full px-3 py-1 text-[12px] font-medium ring-1 transition',
                      followUpOn === monthsFromNow(q.months)
                        ? 'bg-amber-ink text-paper ring-amber-ink'
                        : 'bg-paper text-amber-ink ring-amber-ink/25 hover:ring-amber-ink/60',
                    )}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <fieldset className="relative">
        <legend className="mb-2.5 text-[13px] font-medium text-umber">How did you reach them?</legend>
        <div className="flex flex-wrap gap-1.5">
          {CHANNEL_ORDER.map((id) => {
            const c = CHANNELS[id];
            const Icon = c.icon;
            const selected = channel === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => setChannel(id)}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors',
                  selected ? 'text-paper' : 'text-umber ring-1 ring-ink/10 hover:ring-ink/25',
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="lead-channel"
                    className="absolute inset-0 rounded-full bg-ink"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <Icon className="relative size-3.5" />
                <span className="relative">{c.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="relative">
        <Textarea
          label="What happened?"
          rows={3}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={meta?.prompt ?? 'What happened when you contacted them?'}
          hint={note.length > NOTE_MAX - 200 ? `${NOTE_MAX - note.length} characters left` : undefined}
        />
      </div>

      {error && <p className="relative rounded-2xl bg-blush px-4 py-3 text-[13px] text-rust">{error}</p>}

      <div className="relative flex items-center justify-between gap-4">
        <p className="text-[12.5px] text-mute">{ready ? 'Ready to stamp.' : !outcome ? 'Pick an outcome to continue.' : 'Add a line about what happened.'}</p>
        <Button type="submit" size="md" disabled={!ready} loading={close.isPending} icon={close.isPending ? undefined : <Stamp className="size-4" />}>
          Stamp it closed
        </Button>
      </div>
    </form>
  );
}

/** The payoff: the stamp lands on the report, then the dialog clears itself. */
function StampedSlip({ lead, onDone }: { lead: Lead; onDone: () => void }) {
  const reduced = useReducedMotion();
  const report = lead.closingReport!;
  const meta = OUTCOMES[report.outcome];

  useEffect(() => {
    const timer = setTimeout(onDone, reduced ? 1200 : 2100);
    return () => clearTimeout(timer);
  }, [onDone, reduced]);

  return (
    <div role="status" className="relative pb-2">
      <motion.div
        className="relative rounded-2xl border border-dashed border-ink/20 bg-sand/60 p-5"
        animate={reduced ? undefined : { y: [0, 0, 7, -3, 1, 0], rotate: [0, 0, -0.5, 0.3, 0, 0] }}
        transition={{ duration: 0.5, delay: SLAM_DELAY - 0.02, times: [0, 0.05, 0.2, 0.45, 0.7, 1] }}
      >
        <p className="line-clamp-4 pr-2 text-[14px] leading-relaxed text-umber">{report.note}</p>
        <p className="mt-3 text-[12px] text-mute">
          {CHANNELS[report.channel].label} · {report.closedBy}
          {report.followUpOn && ` · call back ${date(report.followUpOn)}`}
        </p>
        <div className="relative mt-5 grid min-h-[76px] place-items-center">
          {!reduced && (
            <motion.span
              aria-hidden
              className="absolute size-20 rounded-full"
              style={{ background: meta.color }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 0, 3.2], opacity: [0, 0.3, 0] }}
              transition={{ duration: 0.75, delay: SLAM_DELAY, times: [0, 0.05, 1], ease: 'easeOut' }}
            />
          )}
          {!reduced &&
            report.outcome === 'INVESTED' &&
            Array.from({ length: 22 }).map((_, i) => (
              <motion.span
                key={i}
                aria-hidden
                className="absolute size-2 rounded-[2px]"
                style={{ background: ['var(--color-moss)', 'var(--color-brass)', 'var(--color-terra)', 'var(--color-glow)'][i % 4] }}
                initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
                animate={{
                  x: Math.cos((i / 22) * Math.PI * 2) * (110 + (i % 3) * 45),
                  y: Math.sin((i / 22) * Math.PI * 2) * (70 + (i % 4) * 25) + 26,
                  opacity: [0, 1, 1, 0],
                  rotate: 220 + i * 40,
                }}
                transition={{ duration: 1.25, delay: SLAM_DELAY + 0.03, ease: 'easeOut' }}
              />
            ))}
          <motion.span
            className="relative"
            initial={reduced ? false : { scale: 3.4, opacity: 0, y: -34 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ delay: SLAM_DELAY, duration: 0.2, ease: [0.5, 0, 1, 0.6] }}
          >
            <LeadStamp outcome={report.outcome} size="lg" />
          </motion.span>
        </div>
      </motion.div>
    </div>
  );
}
