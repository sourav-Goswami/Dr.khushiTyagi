import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ClipboardList, Copy, ExternalLink, Inbox, Link2, Plus, RotateCcw, Sparkles, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminForms, useCreateForm, useDeleteForm, useDuplicateForm } from '@/api/admin';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { PageLoader } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { relativeTime } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import type { FormSummary } from '@/types/api';
import { themeOf } from '@/forms/themes';
import { PLACEMENTS } from './fieldTypes';
import { TEMPLATES, type Template } from './templates';
import { copyLink } from './share';

/** Admin → Forms: the two forms living on the site, the forms shared by link, and a gallery to start new ones. */
export function FormsPage() {
  const { data, isError, refetch } = useAdminForms();
  const [gallery, setGallery] = useState(false);

  if (!data) {
    return isError ? (
      <div className="grid min-h-[50vh] place-items-center text-center">
        <div>
          <p className="text-[15px] text-umber">Couldn’t load the forms.</p>
          <Button className="mt-4" variant="outline" icon={<RotateCcw className="size-4" />} onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      </div>
    ) : (
      <PageLoader />
    );
  }

  const placed = data.filter((f) => f.placement);
  const shared = data.filter((f) => !f.placement);
  const total = data.reduce((sum, f) => sum + f.responses, 0);
  const fortnight = data.reduce((sum, f) => sum + f.trend.reduce((a, b) => a + b, 0), 0);
  const live = shared.filter((f) => f.status === 'OPEN').length;

  return (
    <div className="pb-16">
      <Hero total={total} fortnight={fortnight} live={live} onNew={() => setGallery(true)} />

      <section className="mt-10">
        <SectionTitle
          title="On the site"
          body="These two already live on mittimoney.com. Add questions, reorder, relabel — the look stays exactly as visitors know it."
        />
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {placed.map((form, i) => (
            <PlacedCard key={form.id} form={form} index={i} />
          ))}
        </div>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle title="Shared by link" body="Forms of their own, each at mittimoney.com/f/… — for WhatsApp, Instagram, events and emails." />
          {shared.length > 0 && (
            <Button variant="outline" icon={<Plus className="size-4" />} onClick={() => setGallery(true)}>
              New form
            </Button>
          )}
        </div>
        {shared.length === 0 ? (
          <EmptyShared onNew={() => setGallery(true)} />
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence>
              {shared.map((form, i) => (
                <SharedCard key={form.id} form={form} index={i} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      <TemplateGallery open={gallery} onClose={() => setGallery(false)} />
    </div>
  );
}

function SectionTitle({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      <p className="mt-1 max-w-2xl text-[13.5px] text-mute">{body}</p>
    </div>
  );
}

function Hero({ total, fortnight, live, onNew }: { total: number; fortnight: number; live: number; onNew: () => void }) {
  return (
    <div className="grain relative overflow-hidden rounded-[32px] bg-ink px-6 py-8 text-paper md:px-10 md:py-10">
      <FloatingCards />
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-8">
        <div className="max-w-xl">
          <div className="eyebrow text-brass-light">Forms</div>
          <h1 className="mt-3 font-display text-[clamp(32px,4.4vw,52px)] leading-[1.02] tracking-[-0.02em]">
            Ask anything. <span className="text-gradient-brass">Hear back beautifully.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-paper/65">
            Build forms with every kind of question, decide what’s required, and share them by link — or shape the forms already on the site.
          </p>
          <Button variant="brass" size="lg" className="mt-7" icon={<Sparkles className="size-4" />} onClick={onNew}>
            Create a form
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Responses" value={total} />
          <Stat label="Last 14 days" value={fortnight} />
          <Stat label="Live links" value={live} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-[96px] rounded-2xl border border-paper/10 bg-paper/[0.05] px-4 py-3 backdrop-blur">
      <div className="font-display text-3xl text-paper tabular-nums">
        <AnimatedNumber value={value} format={(n) => String(Math.round(n))} />
      </div>
      <div className="mt-0.5 text-[11.5px] tracking-wide text-paper/50 uppercase">{label}</div>
    </div>
  );
}

/** Little form cards drifting behind the hero — a hint of what this page makes. */
function FloatingCards() {
  const cards = [
    { x: '62%', y: '-12%', r: -8, d: 0, w: 150 },
    { x: '80%', y: '38%', r: 10, d: 1.2, w: 120 },
    { x: '48%', y: '62%', r: 4, d: 2.1, w: 110 },
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
      {cards.map((c, i) => (
        <motion.div
          key={i}
          className="absolute rounded-2xl border border-paper/10 bg-paper/[0.04] p-3 backdrop-blur-sm"
          style={{ left: c.x, top: c.y, width: c.w, rotate: c.r }}
          animate={{ y: [0, -14, 0], rotate: [c.r, c.r + 3, c.r] }}
          transition={{ duration: 7 + i, repeat: Infinity, ease: 'easeInOut', delay: c.d }}
        >
          <div className="h-1.5 w-2/3 rounded-full bg-paper/25" />
          <div className="mt-2.5 h-5 rounded-lg border border-paper/15" />
          <div className="mt-2 flex gap-1.5">
            <span className="size-3 rounded-full bg-brass/70" />
            <span className="h-3 flex-1 rounded-full bg-paper/10" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export function Sparkline({ values, className, colour = 'currentColor' }: { values: number[]; className?: string; colour?: string }) {
  const max = Math.max(1, ...values);
  const w = 120;
  const h = 32;
  const step = w / Math.max(1, values.length - 1);
  const points = values.map((v, i) => [i * step, h - 3 - (v / max) * (h - 6)] as const);
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const id = `spark-${colour.replace(/[^a-z0-9]/gi, '')}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={colour} stopOpacity={0.35} />
          <stop offset="100%" stopColor={colour} stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} />
      <motion.path
        d={line}
        fill="none"
        stroke={colour}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

export function StatusPill({ status, dark }: { status: FormSummary['status']; dark?: boolean }) {
  const map = {
    OPEN: { label: 'Open', dot: 'bg-glow', ring: dark ? 'bg-paper/10 text-paper' : 'bg-sage text-moss' },
    DRAFT: { label: 'Draft', dot: 'bg-mute', ring: dark ? 'bg-paper/10 text-paper/70' : 'bg-sand text-umber' },
    CLOSED: { label: 'Closed', dot: 'bg-rust', ring: dark ? 'bg-paper/10 text-paper/70' : 'bg-blush text-rust' },
  }[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium', map.ring)}>
      <span className="relative flex size-2">
        {status === 'OPEN' && <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-70', map.dot)} />}
        <span className={cn('relative inline-flex size-2 rounded-full', map.dot)} />
      </span>
      {map.label}
    </span>
  );
}

function PlacedCard({ form, index }: { form: FormSummary; index: number }) {
  const meta = PLACEMENTS[form.placement!];
  const dark = form.placement === 'CALLBACK';
  const sum = form.trend.reduce((a, b) => a + b, 0);
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08, duration: 0.5 }}>
      <Link
        to={`/admin/forms/${form.id}`}
        className={cn(
          'group relative flex h-full overflow-hidden rounded-[28px] border p-6 transition-all duration-300 hover:-translate-y-1',
          dark
            ? 'grain border-ink bg-ink text-paper hover:shadow-[0_30px_60px_-30px_var(--color-ink)]'
            : 'border-ink/[0.07] bg-paper hover:shadow-[0_30px_60px_-34px_var(--color-brass)]',
        )}
      >
        <div className="relative z-10 flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide uppercase',
                dark ? 'bg-brass/20 text-brass-light' : 'bg-brass/15 text-brass-deep',
              )}
            >
              Always live
            </span>
            <span className={cn('text-[12px]', dark ? 'text-paper/50' : 'text-mute')}>{meta.where}</span>
          </div>
          <h3 className="mt-4 font-display text-[28px] leading-tight">{meta.name}</h3>
          <div className={cn('mt-1 text-[13px]', dark ? 'text-paper/55' : 'text-mute')}>
            {form.questions} {form.questions === 1 ? 'field' : 'fields'} · {form.responses} {form.responses === 1 ? 'response' : 'responses'}
            {form.lastResponseAt && <> · last {relativeTime(form.lastResponseAt)}</>}
          </div>
          <div className="mt-auto flex items-end justify-between gap-4 pt-6">
            <div>
              <Sparkline values={form.trend} className="h-9 w-32" colour={dark ? '#d9bf8c' : '#816537'} />
              <div className={cn('mt-1 text-[11px]', dark ? 'text-paper/40' : 'text-mute/80')}>{sum} in the last 14 days</div>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1 text-[13.5px] font-medium transition-transform group-hover:translate-x-1',
                dark ? 'text-brass-light' : 'text-brass-deep',
              )}
            >
              Shape it <ArrowUpRight className="size-4" />
            </span>
          </div>
        </div>
        <MiniForm dark={dark} />
      </Link>
    </motion.div>
  );
}

/** A tiny sketch of the real form, so each card reads at a glance. */
function MiniForm({ dark }: { dark: boolean }) {
  return (
    <div aria-hidden className="relative -mr-2 ml-4 hidden w-40 shrink-0 sm:block">
      <motion.div
        className={cn('space-y-2 rounded-2xl border p-3', dark ? 'border-paper/10 bg-paper/[0.04]' : 'border-ink/[0.07] bg-cream')}
        initial={{ rotate: 4 }}
        whileHover={{ rotate: 0 }}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        {!dark && <div className="h-1.5 w-12 rounded-full bg-umber/30" />}
        {[0, 1, 2].map((i) => (
          <div key={i} className={cn('h-6 rounded-lg border', dark ? 'border-paper/15 bg-paper/[0.06]' : 'border-ink/10 bg-paper')} />
        ))}
        <div className={cn('h-10 rounded-lg border', dark ? 'border-paper/15 bg-paper/[0.06]' : 'border-ink/10 bg-paper')} />
        <div className={cn('h-6 rounded-full', dark ? 'bg-paper' : 'bg-ink')} />
      </motion.div>
    </div>
  );
}

function SharedCard({ form, index }: { form: FormSummary; index: number }) {
  const navigate = useNavigate();
  const theme = themeOf(form.theme);
  const duplicate = useDuplicateForm();
  const remove = useDeleteForm();
  const [confirm, setConfirm] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.05, duration: 0.45 }}
      className="group relative overflow-hidden rounded-[26px] border border-ink/[0.07] bg-paper transition-shadow duration-300 hover:shadow-[0_30px_60px_-36px_var(--fa)]"
      style={{ '--fa': theme.accent } as React.CSSProperties}
    >
      <button type="button" onClick={() => navigate(`/admin/forms/${form.id}`)} className="block w-full text-left">
        <div className="relative h-28 overflow-hidden" style={{ background: `linear-gradient(135deg, ${theme.soft}, ${theme.glow})` }}>
          <motion.div
            className="absolute -right-6 -bottom-10 font-display text-[150px] leading-none text-paper/40"
            initial={{ rotate: 8 }}
            whileHover={{ rotate: -4 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14 }}
          >
            ?
          </motion.div>
          <div className="absolute top-4 left-4">
            <StatusPill status={form.status} />
          </div>
          <Sparkline values={form.trend} className="absolute right-4 bottom-3 left-4 h-10 w-[calc(100%-2rem)]" colour={theme.accent} />
        </div>
        <div className="p-5 pb-3">
          <h3 className="line-clamp-2 font-display text-[21px] leading-tight text-ink">{form.title.en}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-mute">
            <span className="inline-flex items-center gap-1">
              <ClipboardList className="size-3.5" /> {form.questions} {form.questions === 1 ? 'question' : 'questions'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Inbox className="size-3.5" /> {form.responses} responses
            </span>
          </div>
          <div className="mt-1 text-[12px] text-mute/80">
            {form.lastResponseAt ? `Last response ${relativeTime(form.lastResponseAt)}` : `Edited ${relativeTime(form.updatedAt)}`}
          </div>
        </div>
      </button>
      <div className="flex items-center gap-1 border-t border-ink/[0.06] px-3 py-2">
        <IconButton label="Copy link" onClick={() => copyLink(form.slug)} disabled={form.status === 'DRAFT'}>
          <Link2 className="size-4" />
        </IconButton>
        <IconButton label="Open the form" onClick={() => window.open(`/f/${form.slug}`, '_blank', 'noopener')} disabled={form.status === 'DRAFT'}>
          <ExternalLink className="size-4" />
        </IconButton>
        <IconButton
          label="Duplicate"
          onClick={() =>
            duplicate.mutate(form.id, {
              onSuccess: (copy) => toast.success('Copied', { description: copy.content.title.en }),
              onError: (e) => toast.error(errorMessage(e)),
            })
          }
        >
          <Copy className="size-4" />
        </IconButton>
        <span className="flex-1" />
        <IconButton label="Delete" danger onClick={() => setConfirm(true)}>
          <Trash2 className="size-4" />
        </IconButton>
      </div>
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Delete this form?" description={form.title.en}>
        <p className="text-[14px] leading-relaxed text-umber">
          The link stops working and {form.responses ? <strong>all {form.responses} responses are deleted</strong> : 'it has no responses yet'}. Leads it
          already created stay in Leads.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Keep it
          </Button>
          <Button
            variant="danger"
            loading={remove.isPending}
            icon={<Trash2 className="size-4" />}
            onClick={() =>
              remove.mutate(form.id, {
                onSuccess: () => {
                  setConfirm(false);
                  toast.success('Form deleted');
                },
                onError: (e) => toast.error(errorMessage(e)),
              })
            }
          >
            Delete form
          </Button>
        </div>
      </Dialog>
    </motion.div>
  );
}

function IconButton({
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
      title={disabled ? `${label} — publish the form first` : label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'grid size-9 place-items-center rounded-xl text-mute transition-colors disabled:opacity-35',
        danger ? 'hover:bg-blush hover:text-rust' : 'hover:bg-sand hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

function EmptyShared({ onNew }: { onNew: () => void }) {
  return (
    <div className="mt-5 grid gap-4 md:grid-cols-[1.1fr_2fr]">
      <button
        type="button"
        onClick={onNew}
        className="group flex flex-col items-center justify-center rounded-[26px] border-2 border-dashed border-ink/15 p-8 text-center transition-colors hover:border-brass hover:bg-brass/5"
      >
        <motion.span
          className="grid size-14 place-items-center rounded-2xl bg-ink text-paper"
          whileHover={{ rotate: 90 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <Plus className="size-6" />
        </motion.span>
        <span className="mt-4 font-display text-xl text-ink">Your first shared form</span>
        <span className="mt-1 text-[13px] text-mute">Start blank or from a template</span>
      </button>
      <div className="grid gap-3 sm:grid-cols-2">
        {TEMPLATES.slice(1, 5).map((tpl, i) => (
          <TemplateTile key={tpl.id} template={tpl} index={i} compact />
        ))}
      </div>
    </div>
  );
}

function TemplateGallery({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Start a new form"
      description="Pick a starting point — every question, colour and word can be changed."
      className="sm:max-w-4xl"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((tpl, i) => (
          <TemplateTile key={tpl.id} template={tpl} index={i} onDone={onClose} />
        ))}
      </div>
    </Dialog>
  );
}

function TemplateTile({ template, index, compact, onDone }: { template: Template; index: number; compact?: boolean; onDone?: () => void }) {
  const create = useCreateForm();
  const navigate = useNavigate();
  const theme = themeOf(template.content.settings.theme);
  const Icon = template.icon;
  const questions = template.content.fields.filter((f) => f.type !== 'STATEMENT').length;
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.04 * index }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      disabled={create.isPending}
      onClick={() =>
        create.mutate(template.content, {
          onSuccess: (form) => {
            onDone?.();
            toast.success('Form created', { description: 'It’s a draft — publish when it’s ready.' });
            navigate(`/admin/forms/${form.id}`);
          },
          onError: (e) => toast.error(errorMessage(e)),
        })
      }
      className="group relative overflow-hidden rounded-[22px] border border-ink/[0.07] bg-paper p-4 text-left transition-shadow hover:shadow-[0_24px_50px_-30px_var(--tpl)] disabled:opacity-60"
      style={{ '--tpl': theme.accent } as React.CSSProperties}
    >
      <div className="absolute inset-x-0 top-0 h-16 opacity-80" style={{ background: `linear-gradient(120deg, ${theme.soft}, transparent)` }} />
      <div className="relative flex items-start gap-3">
        <span
          className="grid size-11 shrink-0 place-items-center rounded-2xl text-paper shadow-sm transition-transform group-hover:-rotate-6"
          style={{ background: theme.accent }}
        >
          {create.isPending ? <span className="size-4 animate-spin rounded-full border-2 border-paper/40 border-t-paper" /> : <Icon className="size-5" />}
        </span>
        <div className="min-w-0">
          <div className="font-display text-[18px] leading-tight text-ink">{template.name}</div>
          {!compact && <div className="mt-1 text-[12.5px] leading-snug text-mute">{template.blurb}</div>}
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-umber/80">
            <span className="rounded-full bg-sand px-2 py-0.5">
              {questions} {questions === 1 ? 'question' : 'questions'}
            </span>
            <span className="rounded-full bg-sand px-2 py-0.5">{template.content.settings.layout === 'conversational' ? 'One at a time' : 'One page'}</span>
            {template.content.settings.createLead && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sage px-2 py-0.5 text-moss">
                <UserPlus className="size-3" /> Leads
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.button>
  );
}
