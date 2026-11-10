import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, ClipboardList, Mail, Pencil, Phone, Stamp } from 'lucide-react';
import { useLeads, useUpdateLead } from '@/api/manage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { relativeTime, titleCase } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { Lead, LeadStatus } from '@/types/api';
import { CloseLeadDialog, LeadStamp } from './CloseLeadDialog';
import { CHANNELS, followUpLabel } from './closingMeta';

const STATUSES: LeadStatus[] = ['NEW', 'CONTACTED', 'CLOSED'];

export function LeadsPage() {
  const [status, setStatus] = useState<LeadStatus | 'ALL'>('NEW');
  const [closing, setClosing] = useState<Lead | null>(null);
  const { data } = useLeads(status);
  const update = useUpdateLead();

  return (
    <>
      <PageHeader
        eyebrow="Leads"
        title="Enquiries from the site"
        subtitle="Callback requests and messages from mittimoney.com. Promise on the site: a partner responds within one business day."
      />
      <Tabs
        value={status}
        onChange={setStatus}
        layoutId="lead-tabs"
        items={[
          { value: 'NEW', label: 'New' },
          { value: 'CONTACTED', label: 'Contacted' },
          { value: 'CLOSED', label: 'Closed' },
          { value: 'ALL', label: 'All' },
        ]}
      />
      <div className="mt-8 grid items-start gap-4 lg:grid-cols-2">
        {data?.content.length === 0 && <EmptyState title="All caught up" className="lg:col-span-2" />}
        <AnimatePresence mode="popLayout" initial={false}>
          {data?.content.map((lead) => (
            <motion.div
              key={lead.id}
              layout
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            >
              <Card className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-display text-xl">{lead.name}</div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-mute">
                      <a href={`mailto:${lead.email}`} className="flex items-center gap-1.5 hover:text-ink">
                        <Mail className="size-3.5" />
                        {lead.email}
                      </a>
                      {lead.phone && (
                        <a href={`tel:${lead.phone}`} className="flex items-center gap-1.5 hover:text-ink">
                          <Phone className="size-3.5" />
                          {lead.phone}
                        </a>
                      )}
                    </div>
                  </div>
                  <Badge tone={lead.type === 'CALLBACK' ? 'brass' : lead.type === 'FORM' ? 'success' : 'info'}>{titleCase(lead.type)}</Badge>
                </div>
                {lead.message && lead.type !== 'FORM' && (
                  <p className="mt-4 rounded-2xl bg-sand/60 p-4 text-[14px] leading-relaxed text-umber">{lead.message}</p>
                )}
                {lead.form && <AnswersSlip form={lead.form} />}
                <ClosingSlip lead={lead} onEdit={() => setClosing(lead)} />
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] text-mute">{relativeTime(lead.createdAt)}</span>
                  <div className="flex gap-1 rounded-full bg-sand/60 p-1">
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          if (lead.status === s) return;
                          if (s === 'CLOSED') setClosing(lead);
                          else update.mutate({ id: lead.id, status: s });
                        }}
                        className={cn(
                          'rounded-full px-3 py-1 text-[12px] font-medium transition',
                          lead.status === s ? 'bg-ink text-paper' : 'text-mute hover:text-ink',
                        )}
                      >
                        {titleCase(s)}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <CloseLeadDialog lead={closing} onClose={() => setClosing(null)} />
    </>
  );
}

/** The extra questions this person answered on the form they came through (Admin → Forms). */
function AnswersSlip({ form }: { form: NonNullable<Lead['form']> }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-ink/[0.07] bg-cream/60">
      <div className="flex items-center gap-2 border-b border-ink/[0.06] px-4 py-2 text-[11.5px] font-medium tracking-wide text-umber/80 uppercase">
        <ClipboardList className="size-3.5 text-brass-deep" /> {form.title}
      </div>
      <dl className="grid gap-x-5 gap-y-2.5 px-4 py-3 sm:grid-cols-2">
        {form.answers.map((a, i) => (
          <motion.div key={a.field} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} className="min-w-0">
            <dt className="text-[11.5px] text-mute">{a.label}</dt>
            <dd className="mt-0.5 text-[14px] leading-snug break-words whitespace-pre-line text-ink">{a.display}</dd>
          </motion.div>
        ))}
      </dl>
    </div>
  );
}

/** What happened on this lead: the closing report, its last one if reopened, or a nudge if it was closed without one. */
function ClosingSlip({ lead, onEdit }: { lead: Lead; onEdit: () => void }) {
  const report = lead.closingReport;
  const closed = lead.status === 'CLOSED';

  if (!report) {
    if (!closed) return null;
    return (
      <button
        onClick={onEdit}
        className="group mt-4 flex w-full items-center gap-3 rounded-2xl border border-dashed border-brass/50 px-4 py-3 text-left text-[13px] text-brass-deep transition hover:border-brass hover:bg-sand/50"
      >
        <Stamp className="size-4 shrink-0 transition-transform duration-300 group-hover:-rotate-12" />
        <span>Closed before reports existed. What happened? Add a report.</span>
      </button>
    );
  }

  const followUp = closed && report.followUpOn ? followUpLabel(report.followUpOn) : null;
  const Channel = CHANNELS[report.channel].icon;
  return (
    <div className={cn('relative mt-4 rounded-2xl border border-dashed border-ink/15 p-4', !closed && 'opacity-75')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {!closed && <div className="mb-1 text-[11px] font-medium tracking-wide text-mute uppercase">Reopened. Last report:</div>}
          <p className="text-[14px] leading-relaxed whitespace-pre-line text-ink">{report.note}</p>
        </div>
        <LeadStamp outcome={report.outcome} size="sm" className="mt-0.5 shrink-0" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-mute">
        <span className="flex items-center gap-1.5">
          <Channel className="size-3.5" />
          {CHANNELS[report.channel].label}
        </span>
        <span>
          {report.closedBy} · {relativeTime(report.closedAt)}
        </span>
        {followUp && (
          <span
            className={cn('flex items-center gap-1 rounded-full px-2 py-0.5 font-medium', followUp.overdue ? 'bg-blush text-rust' : 'bg-amber text-amber-ink')}
          >
            <CalendarClock className="size-3" />
            {followUp.text}
          </span>
        )}
        {closed && (
          <button onClick={onEdit} className="ml-auto flex items-center gap-1 font-medium text-brass-deep transition hover:text-ink">
            <Pencil className="size-3" />
            Edit
          </button>
        )}
      </div>
    </div>
  );
}
