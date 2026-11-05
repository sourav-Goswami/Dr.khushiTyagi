import { useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { useLeads, useUpdateLead } from '@/api/manage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { relativeTime, titleCase } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { LeadStatus } from '@/types/api';

const STATUSES: LeadStatus[] = ['NEW', 'CONTACTED', 'CLOSED'];

export function LeadsPage() {
  const [status, setStatus] = useState<LeadStatus | 'ALL'>('NEW');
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
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        {data?.content.length === 0 && <EmptyState title="All caught up" className="lg:col-span-2" />}
        {data?.content.map((lead) => (
          <Card key={lead.id} className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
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
              <Badge tone={lead.type === 'CALLBACK' ? 'brass' : 'info'}>{titleCase(lead.type)}</Badge>
            </div>
            {lead.message && <p className="mt-4 rounded-2xl bg-sand/60 p-4 text-[14px] leading-relaxed text-umber">{lead.message}</p>}
            <div className="mt-5 flex items-center justify-between">
              <span className="text-[12px] text-mute">{relativeTime(lead.createdAt)}</span>
              <div className="flex gap-1 rounded-full bg-sand/60 p-1">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => update.mutate({ id: lead.id, status: s })}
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
        ))}
      </div>
    </>
  );
}
