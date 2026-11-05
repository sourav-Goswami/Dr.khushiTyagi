import { useState } from 'react';
import { Link } from 'react-router';
import { Plus, Search } from 'lucide-react';
import { useManagedProperties } from '@/api/manage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { compactRupees, percent, titleCase } from '@/lib/format';
import type { PropertyStatus } from '@/types/api';

type Filter = 'ALL' | PropertyStatus;

export function ManagePropertiesPage() {
  const [status, setStatus] = useState<Filter>('ALL');
  const [q, setQ] = useState('');
  const { data, isLoading } = useManagedProperties({ status: status === 'ALL' ? undefined : status, q: q || undefined });

  return (
    <>
      <PageHeader
        eyebrow="Offerings"
        title="The book"
        subtitle="Create offerings, manage media and documents, record valuations and follow the cap table."
        actions={
          <Link to="/manage/properties/new">
            <Button icon={<Plus className="size-4" />}>New offering</Button>
          </Link>
        }
      />
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <Tabs
          value={status}
          onChange={setStatus}
          layoutId="manage-props"
          items={[
            { value: 'ALL', label: 'All' },
            { value: 'DRAFT', label: 'Drafts' },
            { value: 'COMING_SOON', label: 'Coming soon' },
            { value: 'OPEN', label: 'Open' },
            { value: 'FULLY_FUNDED', label: 'Funded' },
            { value: 'EXITED', label: 'Exited' },
          ]}
        />
        <div className="relative">
          <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mute" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or locality"
            className="h-11 w-full rounded-full border border-ink/10 bg-paper pr-4 pl-10 text-sm outline-none focus:border-brass md:w-72"
          />
        </div>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {isLoading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-80 rounded-[28px]" />)}
        {data?.content.map((p) => (
          <Link
            key={p.id}
            to={`/manage/properties/${p.id}`}
            className="group overflow-hidden rounded-[28px] bg-paper ring-1 ring-ink/[0.06] transition hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="relative h-44 overflow-hidden bg-sand">
              {p.coverImageUrl && (
                <img src={p.coverImageUrl} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
              )}
              <div className="absolute top-3 left-3">
                <StatusBadge status={p.status} className="shadow-sm" />
              </div>
            </div>
            <div className="p-5">
              <div className="font-display text-xl">{p.name}</div>
              <div className="text-[12.5px] text-mute">
                {titleCase(p.type)} · {p.locality}, {p.city}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
                <div>
                  <div className="text-mute">Value</div>
                  <div className="font-medium">{compactRupees(p.currentValuation)}</div>
                </div>
                <div>
                  <div className="text-mute">Units</div>
                  <div className="font-medium">
                    {p.unitsSold}/{p.totalUnits}
                  </div>
                </div>
                <div>
                  <div className="text-mute">Promised</div>
                  <div className="font-medium">{percent(p.promisedReturn)}</div>
                </div>
              </div>
              <ProgressBar value={p.fundedPercent} reserved={p.subscribedPercent} className="mt-4" />
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
