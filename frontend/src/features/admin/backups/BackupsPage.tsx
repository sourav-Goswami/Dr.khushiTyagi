import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArchiveRestore,
  CalendarClock,
  Check,
  ChevronDown,
  CloudUpload,
  DatabaseBackup,
  Download,
  FolderTree,
  HardDrive,
  History,
  Loader2,
  PauseCircle,
  PlugZap,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { downloadBackup, useBackups, useDeleteBackup, useRunBackup, useSaveBackupSettings, useTestBackupDestination } from '@/api/admin';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { PageLoader } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { dateTime, fileSize, relativeTime } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import type { BackupConnectionCheck, BackupFile, BackupOverview, BackupRun, BackupSettings, Weekday } from '@/types/api';

const WEEK: { day: Weekday; short: string }[] = [
  { day: 'MONDAY', short: 'Mon' },
  { day: 'TUESDAY', short: 'Tue' },
  { day: 'WEDNESDAY', short: 'Wed' },
  { day: 'THURSDAY', short: 'Thu' },
  { day: 'FRIDAY', short: 'Fri' },
  { day: 'SATURDAY', short: 'Sat' },
  { day: 'SUNDAY', short: 'Sun' },
];

const STAGES = [
  { id: 'DUMPING', label: 'Copying the database' },
  { id: 'UPLOADING', label: 'Sending to the cloud' },
  { id: 'PRUNING', label: 'Tidying old copies' },
] as const;

const FREE_TIER_BYTES = 20 * 1024 ** 3;

const hhmm = (time: string) => time.slice(0, 5);
const clean = (s: BackupSettings): BackupSettings => ({ ...s, runAt: hhmm(s.runAt), days: [...s.days].sort() });

/**
 * Database backups: a copy of the whole database, sent to object storage on a schedule or on demand. Set when they
 * run, where they go and how many to keep; follow a backup as it runs; download or delete stored copies.
 */
export function BackupsPage() {
  const { data, isLoading } = useBackups();
  const [draft, setDraft] = useState<BackupSettings>();
  const [seen, setSeen] = useState<string>();

  // The form starts as the saved settings, and follows them after each save (unless the admin is mid-edit).
  const savedKey = data ? JSON.stringify(clean(data.settings)) : undefined;
  if (savedKey && savedKey !== seen) {
    setSeen(savedKey);
    setDraft(clean(data!.settings));
  }

  if (isLoading || !data || !draft) return <PageLoader />;
  const dirty = JSON.stringify(clean(draft)) !== savedKey;

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Administration"
        title="Backups"
        subtitle="A full copy of the database, sent to cloud storage every night — and whenever you ask. Old copies are tidied away automatically."
      />
      <Vault data={data} />

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <div className="space-y-5">
          <Schedule draft={draft} onChange={setDraft} />
          <Destination draft={draft} data={data} onChange={setDraft} />
          <Retention draft={draft} data={data} onChange={setDraft} />
        </div>
        <div className="space-y-5">
          <Stored data={data} />
          <Timeline runs={data.runs} />
          <Restore />
        </div>
      </div>

      <SaveBar dirty={dirty} draft={draft} onDiscard={() => setDraft(clean(data.settings))} />
    </div>
  );
}

// ------------------------------------------------------------------ the vault (status, countdown, back up now)

function Vault({ data }: { data: BackupOverview }) {
  const run = useRunBackup();
  const running = data.runs.find((r) => r.status === 'RUNNING');
  const lastDone = data.runs.find((r) => r.status !== 'RUNNING');
  const lastGood = data.runs.find((r) => r.status === 'SUCCEEDED');
  const now = useNow(60_000);
  const stale = !lastGood || now - new Date(lastGood.startedAt).getTime() > 1000 * 60 * 60 * 30;
  const health: 'running' | 'paused' | 'failed' | 'stale' | 'ok' = running
    ? 'running'
    : !data.settings.enabled
      ? 'paused'
      : lastDone?.status === 'FAILED'
        ? 'failed'
        : stale
          ? 'stale'
          : 'ok';
  const status = {
    running: { label: 'Backing up…', tone: 'text-brass-light', ring: 'var(--color-brass-light)' },
    paused: { label: 'Automatic backups paused', tone: 'text-paper/70', ring: 'var(--color-mute)' },
    failed: { label: 'Last backup failed', tone: 'text-[color-mix(in_srgb,var(--color-rust)_55%,white)]', ring: 'var(--color-rust)' },
    stale: { label: 'No recent backup', tone: 'text-[color-mix(in_srgb,var(--color-amber)_80%,white)]', ring: 'var(--color-amber-ink)' },
    ok: { label: 'Protected', tone: 'text-glow', ring: 'var(--color-glow)' },
  }[health];

  // Celebrate the moment a backup we watched finishes.
  const [watching, setWatching] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  if (running && watching !== running.id) setWatching(running.id);
  if (!running && watching) {
    const finished = data.runs.find((r) => r.id === watching);
    setWatching(null);
    if (finished?.status === 'SUCCEEDED') {
      setBurst((b) => b + 1);
      toast.success('Backup complete', { description: `${fileSize(finished.sizeBytes ?? 0)} safely in ${finished.bucket}.` });
    } else if (finished?.status === 'FAILED') {
      toast.error('Backup failed', { description: finished.error ?? undefined });
    }
  }

  const start = () =>
    run.mutate(undefined, {
      onError: (e) => toast.error(errorMessage(e)),
    });

  return (
    <div className="grain relative overflow-hidden rounded-[32px] bg-ink p-6 text-paper md:p-8">
      <motion.div
        className="absolute -top-32 -left-24 size-96 rounded-full blur-3xl"
        animate={{ backgroundColor: status.ring, opacity: 0.18 }}
        transition={{ duration: 1 }}
      />
      <div className="absolute -right-20 -bottom-40 size-96 rounded-full bg-brass/15 blur-3xl" />

      <div className="relative grid items-center gap-8 lg:grid-cols-[auto_1fr_auto]">
        <VaultOrb color={status.ring} spinning={!!running} burst={burst} />

        <div className="min-w-0">
          <div className={cn('flex items-center gap-2 text-[13px] font-semibold tracking-[0.12em] uppercase', status.tone)}>
            {health === 'ok' && <ShieldCheck className="size-4" />}
            {health === 'paused' && <PauseCircle className="size-4" />}
            {(health === 'failed' || health === 'stale') && <AlertTriangle className="size-4" />}
            {health === 'running' && <Loader2 className="size-4 animate-spin" />}
            {status.label}
          </div>
          <div className="mt-2 font-display text-[30px] leading-tight md:text-[36px]">
            {lastGood ? (
              <>
                Last copy <span className="text-gradient-brass">{relativeTime(lastGood.finishedAt ?? lastGood.startedAt)}</span>
              </>
            ) : (
              'No backups yet'
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-paper/60">
            {lastGood?.sizeBytes != null && <span>{fileSize(lastGood.sizeBytes)}</span>}
            <span className="font-mono text-[12px] text-paper/50">
              {data.remote ? 'oci' : 'local'}://{data.settings.bucket}/{data.settings.prefix}
            </span>
            <span>
              {data.files.length} {data.files.length === 1 ? 'copy' : 'copies'} stored · {fileSize(data.totalBytes)}
            </span>
          </div>
          {health === 'failed' && lastDone?.error && (
            <p className="mt-3 line-clamp-2 max-w-xl rounded-xl bg-rust/20 px-3 py-2 font-mono text-[12px] text-paper/80">{lastDone.error}</p>
          )}
          <AnimatePresence>{running && <Pipeline run={running} />}</AnimatePresence>
        </div>

        <div className="flex flex-col items-stretch gap-3 lg:items-end">
          <Countdown at={data.nextRunAt} enabled={data.settings.enabled} />
          <motion.div whileHover={{ scale: running ? 1 : 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button
              size="lg"
              variant="brass"
              className="w-full lg:w-auto"
              loading={run.isPending}
              disabled={!!running}
              icon={running ? <Loader2 className="size-5 animate-spin" /> : <CloudUpload className="size-5" />}
              onClick={start}
            >
              {running ? 'Backing up…' : 'Back up now'}
            </Button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/** Concentric rings around the database: they turn while a backup runs and flare when one lands. */
function VaultOrb({ color, spinning, burst }: { color: string; spinning: boolean; burst: number }) {
  return (
    <div className="relative mx-auto grid size-36 place-items-center md:size-40">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute rounded-full border border-dashed"
          style={{ inset: i * 14, borderColor: color, opacity: 0.25 + i * 0.2 }}
          animate={{ rotate: (i % 2 ? -360 : 360) * (spinning ? 1 : 0.15) }}
          transition={{ duration: spinning ? 3 + i : 40 + i * 10, repeat: Infinity, ease: 'linear' }}
        />
      ))}
      <motion.span
        className="relative grid size-16 place-items-center rounded-2xl bg-paper/[0.08] ring-1 ring-paper/15 backdrop-blur"
        animate={{ boxShadow: `0 0 50px -6px ${color}` }}
        transition={{ duration: 0.8 }}
      >
        <DatabaseBackup className="size-8 text-paper" strokeWidth={1.5} />
      </motion.span>
      <AnimatePresence>
        {burst > 0 &&
          Array.from({ length: 14 }).map((_, i) => (
            <motion.span
              key={`${burst}-${i}`}
              className="absolute size-1.5 rounded-full"
              style={{ background: ['var(--color-glow)', 'var(--color-brass-light)', 'var(--color-terra)'][i % 3] }}
              initial={{ x: 0, y: 0, opacity: 1 }}
              animate={{ x: Math.cos((i / 14) * Math.PI * 2) * 90, y: Math.sin((i / 14) * Math.PI * 2) * 90, opacity: 0, scale: 0.4 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
            />
          ))}
      </AnimatePresence>
    </div>
  );
}

/** The three steps of a running backup, the current one alive. */
function Pipeline({ run }: { run: BackupRun }) {
  const current = Math.max(
    0,
    STAGES.findIndex((s) => s.id === run.stage),
  );
  const elapsed = useElapsed(run.startedAt);
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
      <div className="mt-5 flex items-center gap-2">
        {STAGES.map((stage, i) => (
          <div key={stage.id} className="flex flex-1 items-center gap-2">
            <div
              className={cn(
                'flex min-w-0 flex-1 items-center gap-2 rounded-full px-3 py-1.5 text-[12px] transition-colors duration-500',
                i < current ? 'bg-glow/15 text-glow' : i === current ? 'bg-brass/25 text-brass-light' : 'bg-paper/[0.06] text-paper/40',
              )}
            >
              {i < current ? (
                <Check className="size-3.5 shrink-0" />
              ) : i === current ? (
                <Loader2 className="size-3.5 shrink-0 animate-spin" />
              ) : (
                <span className="size-1.5 shrink-0 rounded-full bg-current" />
              )}
              <span className="truncate">{stage.label}</span>
            </div>
            {i < STAGES.length - 1 && <span className={cn('h-px w-3 shrink-0', i < current ? 'bg-glow/50' : 'bg-paper/15')} />}
          </div>
        ))}
      </div>
      <div className="mt-2 text-[12px] text-paper/45 tabular-nums">{elapsed} elapsed</div>
    </motion.div>
  );
}

function useNow(every = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(timer);
  }, [every]);
  return now;
}

function useElapsed(since: string) {
  const now = useNow();
  const s = Math.max(0, Math.round((now - new Date(since).getTime()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function Countdown({ at, enabled }: { at?: string | null; enabled: boolean }) {
  const now = useNow();
  if (!enabled || !at) {
    return <div className="text-right text-[13px] text-paper/50">No backups scheduled</div>;
  }
  const left = Math.max(0, new Date(at).getTime() - now);
  const days = Math.floor(left / 86_400_000);
  const [values, units] =
    days > 0
      ? [
          [days, Math.floor((left / 3_600_000) % 24), Math.floor((left / 60_000) % 60)],
          ['d', 'h', 'm'],
        ]
      : [
          [Math.floor(left / 3_600_000), Math.floor((left / 60_000) % 60), Math.floor((left / 1000) % 60)],
          ['h', 'm', 's'],
        ];
  return (
    <div className="lg:text-right">
      <div className="text-[11px] font-semibold tracking-[0.14em] text-paper/45 uppercase">Next backup in</div>
      <div className="mt-1 flex gap-1 font-display text-[28px] leading-none tabular-nums lg:justify-end">
        {values.map((value, i) => (
          <span key={i} className="flex items-baseline">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={value}
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 10, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="inline-block"
              >
                {String(value).padStart(2, '0')}
              </motion.span>
            </AnimatePresence>
            <span className="ml-0.5 font-sans text-[11px] text-paper/40">{units[i]}</span>
          </span>
        ))}
      </div>
      <div className="mt-1 text-[12px] text-paper/45">{dateTime(at)}</div>
    </div>
  );
}

// ------------------------------------------------------------------ settings

function Panel({ icon, title, subtitle, action, children }: { icon: ReactNode; title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-6 md:p-7">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="flex gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brass/15 text-brass-deep">{icon}</span>
          <div>
            <h3 className="font-display text-xl text-ink">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[13px] text-mute">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-moss' : 'bg-ink/20')}
    >
      <motion.span
        className="absolute top-1 size-5 rounded-full bg-paper shadow"
        animate={{ left: on ? 24 : 4 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </button>
  );
}

function Schedule({ draft, onChange }: { draft: BackupSettings; onChange: (s: BackupSettings) => void }) {
  const every = draft.days.length === 7;
  const summary = !draft.enabled
    ? 'Automatic backups are off — only “Back up now” makes copies.'
    : `${
        every
          ? 'Every day'
          : WEEK.filter((w) => draft.days.includes(w.day))
              .map((w) => w.short)
              .join(', ')
      } at ${draft.runAt} India time.`;
  return (
    <Panel
      icon={<CalendarClock className="size-5" />}
      title="Schedule"
      subtitle="When the automatic backup runs. Pick a quiet hour."
      action={<Toggle on={draft.enabled} onChange={(enabled) => onChange({ ...draft, enabled })} label="Automatic backups" />}
    >
      <motion.div animate={{ opacity: draft.enabled ? 1 : 0.45 }} className={cn(!draft.enabled && 'pointer-events-none')}>
        <div className="flex flex-wrap gap-2">
          {WEEK.map(({ day, short }) => {
            const on = draft.days.includes(day);
            return (
              <motion.button
                key={day}
                type="button"
                whileTap={{ scale: 0.9 }}
                aria-pressed={on}
                onClick={() => {
                  const days = on ? draft.days.filter((d) => d !== day) : [...draft.days, day];
                  if (days.length) onChange({ ...draft, days });
                }}
                className={cn(
                  'relative grid h-12 w-12 place-items-center rounded-2xl text-[13px] font-semibold transition-colors',
                  on ? 'text-paper' : 'bg-ink/[0.05] text-umber hover:bg-ink/[0.09]',
                )}
              >
                {on && <motion.span layoutId={`day-${day}`} className="absolute inset-0 rounded-2xl bg-ink" />}
                <span className="relative">{short}</span>
              </motion.button>
            );
          })}
          <button
            type="button"
            onClick={() => onChange({ ...draft, days: WEEK.map((w) => w.day) })}
            className="ml-1 rounded-full px-3 text-[12.5px] font-medium text-brass-deep hover:underline"
          >
            Every day
          </button>
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-4">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-ink">Time (India)</span>
            <input
              type="time"
              value={draft.runAt}
              onChange={(e) => e.target.value && onChange({ ...draft, runAt: e.target.value })}
              className="h-12 rounded-2xl border border-ink/12 bg-paper px-4 font-display text-[20px] text-ink tabular-nums outline-none focus:border-brass focus:ring-4 focus:ring-brass/15"
            />
          </label>
          <div className="flex flex-wrap gap-1.5 pb-1">
            {['02:00', '03:00', '04:30'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onChange({ ...draft, runAt: t })}
                className={cn(
                  'rounded-full px-3 py-1.5 text-[12.5px] transition',
                  draft.runAt === t ? 'bg-brass/20 text-brass-deep' : 'bg-ink/[0.04] text-umber hover:bg-ink/[0.08]',
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </motion.div>
      <p className="mt-4 rounded-2xl bg-sand/70 px-4 py-3 text-[13px] text-umber">{summary}</p>
    </Panel>
  );
}

function Destination({ draft, data, onChange }: { draft: BackupSettings; data: BackupOverview; onChange: (s: BackupSettings) => void }) {
  const test = useTestBackupDestination();
  const [result, setResult] = useState<BackupConnectionCheck | null>(null);
  const folder = draft.prefix.replace(/^\/+/, '');
  const shownFolder = folder && !folder.endsWith('/') ? `${folder}/` : folder;
  const bucket = draft.bucket.trim() || data.defaultBucket;
  return (
    <Panel
      icon={<FolderTree className="size-5" />}
      title="Destination"
      subtitle={
        data.remote
          ? 'Where copies go in OCI Object Storage (same account as the site’s files).'
          : 'Local development: copies go to data/backups on this machine.'
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Bucket"
          placeholder={data.defaultBucket}
          value={draft.bucket === data.defaultBucket ? '' : draft.bucket}
          hint={`Blank uses the site’s bucket (${data.defaultBucket}).`}
          onChange={(e) => {
            setResult(null);
            onChange({ ...draft, bucket: e.target.value });
          }}
        />
        <Input
          label="Folder"
          placeholder="backups/"
          value={draft.prefix}
          hint="Folders nest with “/”. Blank = the bucket’s top level."
          onChange={(e) => {
            setResult(null);
            onChange({ ...draft, prefix: e.target.value });
          }}
        />
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl bg-ink px-4 py-3 font-mono text-[12.5px] text-paper/70">
        <span className="text-paper/40">{data.remote ? 'oci' : 'local'}://</span>
        <span className="text-brass-light">{bucket}</span>/<span className="text-glow">{shownFolder}</span>
        <span className="text-paper/45">mittimoney-20261102T213000Z.sql.gz</span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          loading={test.isPending}
          icon={<PlugZap className="size-4" />}
          onClick={() =>
            test.mutate(
              { bucket: draft.bucket === data.defaultBucket ? '' : draft.bucket, prefix: draft.prefix },
              { onSuccess: setResult, onError: (e) => setResult({ ok: false, bucket, prefix: draft.prefix, millis: 0, backups: 0, error: errorMessage(e) }) },
            )
          }
        >
          Test connection
        </Button>
        <AnimatePresence mode="wait">
          {result && (
            <motion.span
              key={String(result.ok) + result.millis}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className={cn('flex items-center gap-1.5 text-[13px]', result.ok ? 'text-moss' : 'text-rust')}
            >
              {result.ok ? <Check className="size-4" /> : <X className="size-4" />}
              {result.ok
                ? `Wrote and removed a test file in ${result.millis} ms · ${result.backups} backup${result.backups === 1 ? '' : 's'} there now`
                : result.error}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </Panel>
  );
}

function Retention({ draft, data, onChange }: { draft: BackupSettings; data: BackupOverview; onChange: (s: BackupSettings) => void }) {
  const average = data.files.length ? data.totalBytes / data.files.length : 60 * 1024;
  const estimate = average * draft.keep;
  const share = Math.min(1, estimate / FREE_TIER_BYTES);
  const shown = Math.min(draft.keep, 60);
  return (
    <Panel icon={<HardDrive className="size-5" />} title="Copies to keep" subtitle="After each backup, copies beyond this number are deleted — oldest first.">
      <div className="flex items-end justify-between gap-4">
        <div className="font-display text-[44px] leading-none text-ink tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={draft.keep} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 14, opacity: 0 }} className="inline-block">
              {draft.keep}
            </motion.span>
          </AnimatePresence>
          <span className="ml-2 font-sans text-[14px] text-mute">copies</span>
        </div>
        <input
          type="number"
          min={1}
          max={365}
          value={draft.keep}
          onChange={(e) => onChange({ ...draft, keep: Math.min(365, Math.max(1, Number(e.target.value) || 1)) })}
          className="h-10 w-20 rounded-xl border border-ink/12 bg-paper px-3 text-center text-[14px] text-ink outline-none focus:border-brass"
          aria-label="Copies to keep"
        />
      </div>
      <input
        type="range"
        min={1}
        max={90}
        value={Math.min(90, draft.keep)}
        onChange={(e) => onChange({ ...draft, keep: Number(e.target.value) })}
        className="mt-4 w-full"
        aria-label="Copies to keep"
      />
      <div className="mt-4 flex flex-wrap gap-1">
        {Array.from({ length: shown }).map((_, i) => (
          <motion.span
            key={i}
            layout
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className={cn('h-5 w-2.5 rounded-sm', i < data.files.length ? 'bg-brass' : 'bg-brass/25')}
            title={i < data.files.length ? 'Stored now' : 'Room for another copy'}
          />
        ))}
        {draft.keep > shown && <span className="ml-1 self-center text-[11.5px] text-mute">+{draft.keep - shown}</span>}
      </div>
      <div className="mt-4 rounded-2xl bg-sand/70 px-4 py-3">
        <div className="flex justify-between text-[12.5px] text-umber">
          <span>About {fileSize(estimate)} when full</span>
          <span className="text-mute">of the 20 GB free storage</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/[0.08]">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-moss to-glow" animate={{ width: `${Math.max(1.5, share * 100)}%` }} />
        </div>
      </div>
    </Panel>
  );
}

function SaveBar({ dirty, draft, onDiscard }: { dirty: boolean; draft: BackupSettings; onDiscard: () => void }) {
  const save = useSaveBackupSettings();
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
          <span className="flex-1 truncate text-[13.5px]">Unsaved backup settings</span>
          <Button size="sm" variant="ghost" className="text-paper hover:bg-paper/10" icon={<RotateCcw className="size-3.5" />} onClick={onDiscard}>
            Discard
          </Button>
          <Button
            size="sm"
            variant="brass"
            icon={<Save className="size-4" />}
            loading={save.isPending}
            onClick={() =>
              save.mutate(draft, {
                onSuccess: () => toast.success('Backup settings saved'),
                onError: (e) => toast.error(errorMessage(e)),
              })
            }
          >
            Save
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ------------------------------------------------------------------ stored copies, history, restore

function Stored({ data }: { data: BackupOverview }) {
  const largest = Math.max(1, ...data.files.map((f) => f.sizeBytes));
  return (
    <Panel
      icon={<Sparkles className="size-5" />}
      title="In storage"
      subtitle={`${data.files.length} ${data.files.length === 1 ? 'copy' : 'copies'} · ${fileSize(data.totalBytes)}`}
    >
      {data.filesError ? (
        <p className="rounded-2xl bg-blush px-4 py-3 text-[13px] text-rust">Couldn’t read the folder: {data.filesError}</p>
      ) : data.files.length === 0 ? (
        <p className="rounded-2xl bg-sand/70 px-4 py-6 text-center text-[13px] text-mute">No copies here yet — press “Back up now”.</p>
      ) : (
        <ul className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {data.files.map((file, i) => (
              <FileRow key={file.name} file={file} index={i} largest={largest} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Panel>
  );
}

function FileRow({ file, index, largest }: { file: BackupFile; index: number; largest: number }) {
  const remove = useDeleteBackup();
  const [confirm, setConfirm] = useState(false);
  const [downloading, setDownloading] = useState(false);
  useEffect(() => {
    if (!confirm) return;
    const timer = window.setTimeout(() => setConfirm(false), 3000);
    return () => window.clearTimeout(timer);
  }, [confirm]);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ delay: Math.min(index, 8) * 0.03 }}
      className="group relative overflow-hidden rounded-2xl border border-ink/[0.06] bg-paper px-3.5 py-2.5"
    >
      <motion.span
        className="absolute inset-y-0 left-0 bg-brass/[0.09]"
        initial={{ width: 0 }}
        animate={{ width: `${(file.sizeBytes / largest) * 100}%` }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      />
      <div className="relative flex items-center gap-3">
        <span className={cn('size-2 shrink-0 rounded-full', index === 0 ? 'bg-glow ring-4 ring-glow/20' : 'bg-brass/60')} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] text-ink">{dateTime(file.lastModified)}</div>
          <div className="truncate font-mono text-[11px] text-mute">{file.name}</div>
        </div>
        <span className="text-[12.5px] text-umber tabular-nums">{fileSize(file.sizeBytes)}</span>
        <button
          type="button"
          title="Download"
          aria-label={`Download ${file.name}`}
          onClick={async () => {
            setDownloading(true);
            try {
              await downloadBackup(file.name);
            } catch (e) {
              toast.error(errorMessage(e));
            } finally {
              setDownloading(false);
            }
          }}
          className="grid size-8 place-items-center rounded-full text-umber transition hover:bg-ink/[0.06] hover:text-ink"
        >
          {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        </button>
        <button
          type="button"
          aria-label={`Delete ${file.name}`}
          onClick={() => {
            if (!confirm) return setConfirm(true);
            remove.mutate(file.name, { onSuccess: () => toast.success('Backup deleted'), onError: (e) => toast.error(errorMessage(e)) });
          }}
          className={cn(
            'flex h-8 items-center gap-1 rounded-full px-2 text-[12px] font-medium transition',
            confirm ? 'bg-rust text-paper' : 'text-mute hover:bg-blush hover:text-rust',
          )}
        >
          {remove.isPending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
          {confirm && 'Delete?'}
        </button>
      </div>
    </motion.li>
  );
}

function Timeline({ runs }: { runs: BackupRun[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? runs : runs.slice(0, 8);
  const sizes = useMemo(
    () =>
      runs
        .filter((r) => r.sizeBytes)
        .slice(0, 20)
        .reverse(),
    [runs],
  );
  const max = Math.max(1, ...sizes.map((r) => r.sizeBytes ?? 0));
  const min = Math.min(...sizes.map((r) => r.sizeBytes ?? 0));
  // Scaled to the range, so growth shows even when copies are much the same size.
  const height = (size: number) => (max === min ? 70 : 25 + ((size - min) / (max - min)) * 75);
  return (
    <Panel icon={<History className="size-5" />} title="History" subtitle="Every backup, nightly and on demand.">
      {sizes.length > 1 && (
        <div className="mb-5 flex h-14 items-end gap-1" aria-hidden>
          {sizes.map((r, i) => (
            <motion.span
              key={r.id}
              className="flex-1 rounded-t bg-gradient-to-t from-brass/50 to-brass"
              initial={{ height: 0 }}
              animate={{ height: `${height(r.sizeBytes ?? 0)}%` }}
              transition={{ delay: i * 0.03, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              title={`${fileSize(r.sizeBytes ?? 0)} · ${dateTime(r.startedAt)}`}
            />
          ))}
        </div>
      )}
      {runs.length === 0 ? (
        <p className="text-[13px] text-mute">Nothing yet.</p>
      ) : (
        <ol className="relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[11px] before:w-px before:bg-ink/10">
          {shown.map((r) => (
            <RunRow key={r.id} run={r} />
          ))}
        </ol>
      )}
      {runs.length > 8 && (
        <button type="button" onClick={() => setAll(!all)} className="mt-3 flex items-center gap-1 text-[12.5px] font-medium text-brass-deep">
          {all ? 'Show fewer' : `Show all ${runs.length}`}
          <ChevronDown className={cn('size-3.5 transition', all && 'rotate-180')} />
        </button>
      )}
    </Panel>
  );
}

function RunRow({ run }: { run: BackupRun }) {
  const seconds = run.finishedAt ? Math.max(1, Math.round((new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime()) / 1000)) : null;
  const icon =
    run.status === 'SUCCEEDED' ? (
      <Check className="size-3.5" />
    ) : run.status === 'FAILED' ? (
      <X className="size-3.5" />
    ) : (
      <Loader2 className="size-3.5 animate-spin" />
    );
  return (
    <motion.li layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="relative flex gap-3 pl-0">
      <span
        className={cn(
          'relative z-10 grid size-6 shrink-0 place-items-center rounded-full ring-4 ring-paper',
          run.status === 'SUCCEEDED' ? 'bg-moss text-paper' : run.status === 'FAILED' ? 'bg-rust text-paper' : 'bg-brass text-ink',
        )}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 pb-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-[13.5px] font-medium text-ink">{run.trigger === 'SCHEDULED' ? 'Scheduled' : 'Manual'}</span>
          {run.triggeredByName && <span className="text-[12px] text-mute">by {run.triggeredByName}</span>}
          <span className="text-[12px] text-mute">· {relativeTime(run.startedAt)}</span>
        </div>
        <div className="text-[12px] text-umber tabular-nums">
          {run.status === 'RUNNING'
            ? 'In progress…'
            : [
                run.sizeBytes != null && fileSize(run.sizeBytes),
                seconds && `${seconds}s`,
                run.pruned ? `${run.pruned} old ${run.pruned === 1 ? 'copy' : 'copies'} removed` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
        </div>
        {run.error && <p className="mt-1 line-clamp-3 rounded-lg bg-blush px-2.5 py-1.5 font-mono text-[11.5px] text-rust">{run.error}</p>}
      </div>
    </motion.li>
  );
}

function Restore() {
  const [open, setOpen] = useState(false);
  return (
    <Card className="overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-6 text-left md:px-7">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-ink/[0.05] text-umber">
          <ArchiveRestore className="size-5" />
        </span>
        <div className="flex-1">
          <div className="font-display text-xl text-ink">How to restore</div>
          <div className="text-[13px] text-mute">Bringing a copy back is done on the server, on purpose — it replaces live data.</div>
        </div>
        <ChevronDown className={cn('size-5 text-mute transition', open && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <ol className="space-y-3 px-6 pb-6 text-[13px] text-umber md:px-7">
              <li>1. Download the copy you want (above) and copy it to the server.</li>
              <li>2. Take a fresh backup first, so today’s data is safe too.</li>
              <li>
                3. Load it into a new database and check it, then swap:
                <pre className="mt-2 overflow-x-auto rounded-xl bg-ink p-3 font-mono text-[11.5px] leading-relaxed text-paper/80">
                  {`docker compose exec -T db createdb -U mittimoney mittimoney_restore
gunzip -c mittimoney-….sql.gz | docker compose exec -T db psql -q -U mittimoney mittimoney_restore`}
                </pre>
              </li>
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
