import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Download, Inbox, Languages, Star, Trash2, UserPlus, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { useDeleteFormResponse, useFormResponses } from '@/api/admin';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLoader } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { dateTime, relativeTime } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import type { AdminForm, FormAnswer, FormField, FormResponse } from '@/types/api';
import { themeOf } from '@/forms/themes';
import { kindOf, SYSTEM_NAMES } from '../fieldTypes';
import { Segmented } from './controls';

const DAY = 86_400_000;
const istDay = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);

/** Everything people have sent through a form: the totals, a summary per question, and each response. */
export function ResponsesPanel({ form }: { form: AdminForm }) {
  const { data, isLoading } = useFormResponses(form.id);
  const [now] = useState(() => Date.now());
  const [view, setView] = useState<'summary' | 'each'>('summary');
  const accent = themeOf(form.content.settings.theme).accent;

  if (isLoading || !data) return <PageLoader />;
  if (data.length === 0) {
    return (
      <EmptyState
        icon={<Inbox className="size-6" />}
        title="No responses yet"
        body={
          form.placement
            ? 'They’ll appear here as people use the form on the site.'
            : form.status === 'OPEN'
              ? 'Share the link — answers appear here the moment they’re sent.'
              : 'Open the form and share its link to start collecting answers.'
        }
        className="bg-paper"
      />
    );
  }

  const week = data.filter((r) => now - new Date(r.createdAt).getTime() < 7 * DAY).length;
  const leads = data.filter((r) => r.leadId).length;
  const hindi = data.filter((r) => r.locale === 'hi').length;

  return (
    <div style={{ '--fa': accent } as React.CSSProperties}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Responses" value={data.length} />
        <Kpi label="Last 7 days" value={week} />
        <Kpi
          label={form.placement === 'SIGNUP' ? 'New accounts' : 'Leads created'}
          value={form.placement === 'SIGNUP' ? data.filter((r) => r.userId).length : leads}
        />
        <Kpi label="Answered in Hindi" value={hindi} suffix={` · ${Math.round((hindi / data.length) * 100)}%`} />
      </div>

      <Daily responses={data} now={now} />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          layoutId="responses-view"
          value={view}
          onChange={setView}
          items={[
            { value: 'summary', label: 'Summary' },
            { value: 'each', label: `Each response · ${data.length}` },
          ]}
        />
        <Button variant="outline" size="sm" icon={<Download className="size-4" />} onClick={() => exportCsv(form, data)}>
          Download spreadsheet
        </Button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={view} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-5">
          {view === 'summary' ? <Summary form={form} responses={data} /> : <EachResponse form={form} responses={data} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Kpi({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  return (
    <div className="rounded-[22px] border border-ink/[0.07] bg-paper p-4">
      <div className="text-[11.5px] tracking-wide text-mute uppercase">{label}</div>
      <div className="mt-1 font-display text-[34px] leading-none text-ink tabular-nums">
        <AnimatedNumber value={value} format={(n) => String(Math.round(n))} />
        {suffix && <span className="ml-1 font-sans text-[13px] text-mute">{suffix}</span>}
      </div>
    </div>
  );
}

/** Responses per day for the last 30 days (India time). One series, one colour. */
function Daily({ responses, now }: { responses: FormResponse[]; now: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const days = useMemo(() => {
    const counts = new Map<string, number>();
    responses.forEach((r) => counts.set(istDay(r.createdAt), (counts.get(istDay(r.createdAt)) ?? 0) + 1));
    const today = istDay(new Date(now).toISOString());
    return Array.from({ length: 30 }, (_, i) => {
      const day = new Date(new Date(today).getTime() - (29 - i) * DAY).toISOString().slice(0, 10);
      return { day, n: counts.get(day) ?? 0 };
    });
  }, [responses, now]);
  const max = Math.max(1, ...days.map((d) => d.n));
  const label = (day: string) => new Date(day + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return (
    <div className="mt-4 rounded-[22px] border border-ink/[0.07] bg-paper p-5">
      <div className="flex items-baseline justify-between">
        <div className="text-[13px] font-medium text-ink">Responses per day</div>
        <div className="text-[12px] text-mute">Last 30 days</div>
      </div>
      <div className="relative mt-4 h-28" onMouseLeave={() => setHover(null)}>
        <div className="absolute inset-x-0 bottom-0 h-px bg-ink/10" />
        <div className="absolute inset-x-0 top-0 h-px border-t border-dashed border-ink/[0.07]" />
        <span className="absolute -top-2 right-0 bg-paper pl-1 text-[10.5px] text-mute tabular-nums">{max}</span>
        <div className="flex h-full items-end gap-[2px]">
          {days.map((d, i) => (
            <div key={d.day} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)}>
              <motion.div
                className={cn('w-full rounded-t-[4px] bg-[var(--fa)] transition-opacity', hover !== null && hover !== i && 'opacity-40')}
                initial={{ height: 0 }}
                animate={{ height: d.n ? `${Math.max(4, (d.n / max) * 100)}%` : 2 }}
                style={d.n ? undefined : { opacity: 0.15 }}
                transition={{ delay: i * 0.012, type: 'spring', stiffness: 160, damping: 20 }}
              />
            </div>
          ))}
        </div>
        <AnimatePresence>
          {hover !== null && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute -top-9 z-10 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1 text-[12px] whitespace-nowrap text-paper"
              style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}
            >
              {label(days[hover].day)} · <strong>{days[hover].n}</strong>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-1.5 flex justify-between text-[10.5px] text-mute">
        <span>{label(days[0].day)}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

const answerOf = (r: FormResponse, id: string) => r.answers.find((a) => a.field === id);

function Summary({ form, responses }: { form: AdminForm; responses: FormResponse[] }) {
  const fields = form.content.fields.filter((f) => f.type !== 'STATEMENT' && f.system !== 'password');
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {fields.map((field, i) => (
        <motion.div
          key={field.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className="rounded-[22px] border border-ink/[0.07] bg-paper p-5"
        >
          <QuestionSummary field={field} responses={responses} />
        </motion.div>
      ))}
    </div>
  );
}

function QuestionSummary({ field, responses }: { field: FormField; responses: FormResponse[] }) {
  const kind = kindOf(field.type);
  const given = responses.map((r) => answerOf(r, field.id)).filter((a): a is FormAnswer => !!a);
  const title = field.label?.en?.trim() || (field.system ? SYSTEM_NAMES[field.system] : 'Question');

  let body: React.ReactNode;
  if (['SINGLE_CHOICE', 'DROPDOWN', 'MULTI_CHOICE', 'YES_NO'].includes(field.type)) {
    const options =
      field.type === 'YES_NO'
        ? [
            { id: 'yes', label: 'Yes' },
            { id: 'no', label: 'No' },
          ]
        : (field.options ?? []).map((o) => ({ id: o.id, label: o.label.en }));
    const counts = options.map((o) => ({
      ...o,
      n: given.filter((a) => (Array.isArray(a.value) ? a.value.includes(o.id) : a.value === o.id)).length,
    }));
    const top = Math.max(1, ...counts.map((c) => c.n));
    body = (
      <div className="space-y-2.5">
        {counts.map((c, i) => (
          <Bar key={c.id} label={c.label} n={c.n} of={given.length} width={c.n / top} delay={i * 0.06} />
        ))}
      </div>
    );
  } else if (field.type === 'RATING') {
    const scale = field.max ?? 5;
    const values = given.map((a) => Number(a.value)).filter(Number.isFinite);
    const average = values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;
    const dist = Array.from({ length: scale }, (_, i) => values.filter((v) => v === scale - i).length);
    const top = Math.max(1, ...dist);
    body = (
      <div className="flex gap-6">
        <div className="shrink-0">
          <div className="font-display text-[44px] leading-none text-ink tabular-nums">{average.toFixed(1)}</div>
          <div className="mt-1 flex gap-0.5">
            {Array.from({ length: Math.min(scale, 5) }, (_, i) => (
              <Star
                key={i}
                className={cn('size-3.5', i < Math.round((average / scale) * Math.min(scale, 5)) ? 'fill-[var(--fa)] text-[var(--fa)]' : 'text-ink/15')}
              />
            ))}
          </div>
          <div className="mt-1 text-[11.5px] text-mute">out of {scale}</div>
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          {dist.map((n, i) => (
            <Bar key={i} label={String(scale - i)} n={n} of={values.length} width={n / top} delay={i * 0.04} compact />
          ))}
        </div>
      </div>
    );
  } else if (field.type === 'NUMBER') {
    const values = given.map((a) => Number(a.value)).filter(Number.isFinite);
    const stat = (label: string, v: number) => (
      <div>
        <div className="text-[11px] tracking-wide text-mute uppercase">{label}</div>
        <div className="font-display text-2xl text-ink tabular-nums">{Number.isFinite(v) ? +v.toFixed(2) : '—'}</div>
      </div>
    );
    body = (
      <div className="grid grid-cols-3 gap-3">
        {stat('Average', values.reduce((s, v) => s + v, 0) / (values.length || NaN))}
        {stat('Lowest', Math.min(...values))}
        {stat('Highest', Math.max(...values))}
      </div>
    );
  } else if (field.type === 'CONSENT') {
    body = <Bar label="Agreed" n={given.length} of={responses.length} width={given.length / Math.max(1, responses.length)} />;
  } else {
    body = (
      <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
        {given.slice(0, 30).map((a, i) => (
          <li key={i} className="rounded-xl bg-cream px-3 py-2 text-[13px] leading-snug break-words text-umber">
            {a.display}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      <div className="flex items-start gap-3">
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', kind.tint)}>
          <kind.icon className="size-4" />
        </span>
        <div className="min-w-0">
          <div className="text-[14px] leading-snug font-medium text-ink">{title}</div>
          <div className="mt-0.5 text-[11.5px] text-mute">
            {given.length} of {responses.length} answered
          </div>
        </div>
      </div>
      <div className="mt-4">{given.length ? body : <p className="text-[13px] text-mute">No answers yet.</p>}</div>
    </>
  );
}

function Bar({ label, n, of, width, delay = 0, compact }: { label: string; n: number; of: number; width: number; delay?: number; compact?: boolean }) {
  const pct = of ? Math.round((n / of) * 100) : 0;
  return (
    <div
      className={cn('group grid items-center gap-3', compact ? 'grid-cols-[18px_1fr_56px]' : 'grid-cols-[minmax(0,1fr)_64px]')}
      title={`${label}: ${n} (${pct}%)`}
    >
      {compact && <span className="text-[11.5px] text-mute tabular-nums">{label}</span>}
      <div className="min-w-0">
        {!compact && <div className="mb-1 truncate text-[13px] text-umber">{label}</div>}
        <div className={cn('overflow-hidden rounded-full bg-ink/[0.05]', compact ? 'h-2' : 'h-2.5')}>
          <motion.div
            className="h-full rounded-full bg-[var(--fa)] transition-opacity group-hover:opacity-80"
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(width * 100, n ? 3 : 0)}%` }}
            transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>
      <span className={cn('text-right text-[12px] text-ink tabular-nums', !compact && 'self-end')}>
        {n} <span className="text-mute">· {pct}%</span>
      </span>
    </div>
  );
}

function EachResponse({ form, responses }: { form: AdminForm; responses: FormResponse[] }) {
  const [open, setOpen] = useState<string | null>(responses[0]?.id ?? null);
  return (
    <div className="space-y-2.5">
      {responses.map((r, i) => (
        <ResponseRow
          key={r.id}
          form={form}
          response={r}
          number={responses.length - i}
          open={open === r.id}
          onToggle={() => setOpen(open === r.id ? null : r.id)}
        />
      ))}
    </div>
  );
}

function ResponseRow({
  form,
  response,
  number,
  open,
  onToggle,
}: {
  form: AdminForm;
  response: FormResponse;
  number: number;
  open: boolean;
  onToggle: () => void;
}) {
  const remove = useDeleteFormResponse(form.id);
  const [confirm, setConfirm] = useState(false);
  const headline = response.answers.find((a) => a.type === 'SHORT_TEXT' || a.type === 'EMAIL')?.display ?? response.answers[0]?.display ?? '—';
  return (
    <motion.div layout className={cn('overflow-hidden rounded-[20px] border bg-paper transition-colors', open ? 'border-ink/20' : 'border-ink/[0.07]')}>
      <button type="button" onClick={onToggle} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--fa)_14%,var(--color-paper))] text-[11.5px] font-semibold text-[var(--fa)] tabular-nums">
          {number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] text-ink">{headline}</span>
          <span className="block text-[11.5px] text-mute">
            {relativeTime(response.createdAt)} · {response.answers.length} answers
          </span>
        </span>
        <span className="hidden items-center gap-1.5 sm:flex">
          {response.locale === 'hi' && (
            <Tag>
              <Languages className="size-3" /> हिंदी
            </Tag>
          )}
          {response.leadId && (
            <Tag tone="moss">
              <UserPlus className="size-3" /> Lead
            </Tag>
          )}
          {response.userId && (
            <Tag tone="sky">
              <UserRound className="size-3" /> Investor
            </Tag>
          )}
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="text-mute">
          <ChevronDown className="size-4" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
            <dl className="grid gap-x-6 gap-y-3 border-t border-ink/[0.06] px-4 py-4 sm:grid-cols-2">
              {response.answers.map((a) => (
                <div key={a.field} className="min-w-0">
                  <dt className="text-[11.5px] text-mute">{a.label}</dt>
                  <dd className="mt-0.5 text-[14px] leading-snug break-words whitespace-pre-line text-ink">{a.display}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center gap-2 border-t border-ink/[0.06] bg-cream/50 px-4 py-2.5 text-[12px] text-mute">
              <span>{dateTime(response.createdAt)}</span>
              {response.leadId && (
                <Link to="/manage/leads" className="text-moss underline underline-offset-2">
                  Open Leads
                </Link>
              )}
              {response.userId && (
                <Link to={`/manage/analytics/investors/${response.userId}`} className="text-sky-ink underline underline-offset-2">
                  See the investor
                </Link>
              )}
              <span className="flex-1" />
              {confirm ? (
                <span className="flex items-center gap-2">
                  <span className="text-rust">Delete this response?</span>
                  <button type="button" className="rounded-lg px-2 py-1 hover:bg-sand" onClick={() => setConfirm(false)}>
                    No
                  </button>
                  <button
                    type="button"
                    className="rounded-lg bg-rust px-2.5 py-1 text-paper"
                    onClick={() =>
                      remove.mutate(response.id, {
                        onSuccess: () => toast.success('Response deleted'),
                        onError: (e) => toast.error(errorMessage(e)),
                      })
                    }
                  >
                    Delete
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirm(true)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-blush hover:text-rust"
                >
                  <Trash2 className="size-3.5" /> Delete
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Tag({ children, tone }: { children: React.ReactNode; tone?: 'moss' | 'sky' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
        tone === 'moss' ? 'bg-sage text-moss' : tone === 'sky' ? 'bg-sky text-sky-ink' : 'bg-sand text-umber',
      )}
    >
      {children}
    </span>
  );
}

/** A spreadsheet with one row per response and one column per question (Excel opens it with Hindi intact). */
function exportCsv(form: AdminForm, responses: FormResponse[]) {
  const columns: { id: string; label: string }[] = [];
  form.content.fields
    .filter((f) => f.type !== 'STATEMENT' && f.system !== 'password')
    .forEach((f) => columns.push({ id: f.id, label: f.label?.en?.trim() || (f.system ? SYSTEM_NAMES[f.system] : f.id) }));
  responses.forEach((r) => r.answers.forEach((a) => columns.some((c) => c.id === a.field) || columns.push({ id: a.field, label: a.label })));
  const cell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const header = ['Sent at', 'Language', ...columns.map((c) => c.label), 'Lead created'];
  const rows = responses.map((r) => [
    dateTime(r.createdAt),
    r.locale === 'hi' ? 'Hindi' : 'English',
    ...columns.map((c) => answerOf(r, c.id)?.display ?? ''),
    r.leadId ? 'Yes' : '',
  ]);
  const csv = '﻿' + [header, ...rows].map((row) => row.map((v) => cell(String(v))).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${form.slug}-responses-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success('Spreadsheet downloaded', { description: `${responses.length} responses` });
}
