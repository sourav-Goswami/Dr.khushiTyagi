import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { useProperties } from '@/api/public';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { PropertyCard, PropertyCardSkeleton } from './PropertyCard';
import type { PropertyStatus, PropertyType } from '@/types/api';
import { useMessages } from '@/i18n';

type StatusFilter = 'ALL' | PropertyStatus;
type TypeFilter = 'ALL' | PropertyType;

const STATUS_FILTERS: StatusFilter[] = ['ALL', 'OPEN', 'COMING_SOON', 'FULLY_FUNDED', 'EXITED'];
const TYPE_FILTERS: TypeFilter[] = ['ALL', 'PENTHOUSE', 'APARTMENT', 'BUNGALOW', 'FARMHOUSE', 'COMMERCIAL', 'LAND', 'VILLA'];

/** Filterable grid of offerings, shared by the public catalogue and the investor "Discover" page. */
export function PropertyGrid({ linkTo }: { linkTo?: (slug: string) => string }) {
  const m = useMessages();
  const t = m.catalogue;
  const STATUS_TABS = STATUS_FILTERS.map((value) => ({ value, label: value === 'ALL' ? t.statusAll : m.status[value] }));
  const TYPE_OPTIONS = TYPE_FILTERS.map((value) => ({ value, label: value === 'ALL' ? t.everyType : t.typePlural[value] }));
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [type, setType] = useState<TypeFilter>('ALL');
  const { data, isLoading } = useProperties({ status: status === 'ALL' ? undefined : status, type: type === 'ALL' ? undefined : type });

  return (
    <div>
      <div className="flex flex-col gap-4">
        <Tabs value={status} onChange={setStatus} items={STATUS_TABS} layoutId="status-tabs" />
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {TYPE_OPTIONS.map((o) => (
            <button
              key={o.value}
              onClick={() => setType(o.value)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition ${type === o.value ? 'border-brass bg-brass/15 text-brass-deep' : 'border-ink/10 text-mute hover:text-ink'}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading && Array.from({ length: 6 }).map((_, i) => <PropertyCardSkeleton key={i} />)}
        {data?.content.map((p, i) => (
          <PropertyCard key={p.id} property={p} index={i} to={linkTo?.(p.slug)} />
        ))}
      </div>
      {data && data.content.length === 0 && <EmptyState icon={<Building2 className="size-6" />} title={t.emptyTitle} body={t.emptyBody} className="mt-10" />}
    </div>
  );
}
