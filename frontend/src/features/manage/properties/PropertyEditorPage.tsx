import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useManagedProperty, useSaveProperty } from '@/api/manage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Spinner';
import { toProblem } from '@/lib/http';
import { PropertyForm } from './PropertyForm';
import { CapTablePanel, DocumentsPanel, MediaPanel, StatusPanel, ValuationPanel } from './PropertyPanels';
import type { PropertyUpsert } from '@/types/api';

export function PropertyEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: detail, isLoading } = useManagedProperty(id);
  const save = useSaveProperty();
  const [serverErrors, setServerErrors] = useState<Record<string, string>>();

  if (id && (isLoading || !detail)) return <PageLoader />;
  const p = detail?.summary;
  const termsLocked = !!p && (p.unitsSold > 0 || p.subscribedPercent > 0);

  const onSubmit = async (body: PropertyUpsert) => {
    setServerErrors(undefined);
    try {
      const saved = await save.mutateAsync({ id, body });
      toast.success(id ? 'Offering updated' : 'Draft created — now add images and open it');
      if (!id) navigate(`/manage/properties/${saved.summary.id}`, { replace: true });
    } catch (error) {
      const problem = toProblem(error);
      setServerErrors(problem.errors);
      toast.error(problem.detail);
    }
  };

  return (
    <>
      <Link to="/manage/properties" className="mb-6 inline-flex items-center gap-2 text-[13px] text-mute hover:text-ink">
        <ArrowLeft className="size-4" /> All offerings
      </Link>
      <PageHeader
        eyebrow={p ? 'Edit offering' : 'New offering'}
        title={p?.name ?? 'Put a new asset on the book'}
        subtitle={p ? `${p.locality}, ${p.city}` : 'Start with the essentials — it stays a private draft until you open it.'}
        actions={
          p &&
          p.status !== 'DRAFT' && (
            <Link to={`/properties/${p.slug}`} target="_blank">
              <Button variant="outline" icon={<ExternalLink className="size-4" />}>
                View public page
              </Button>
            </Link>
          )
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <PropertyForm detail={detail} saving={save.isPending} termsLocked={termsLocked} serverErrors={serverErrors} onSubmit={onSubmit} />
        {detail && (
          <div className="space-y-5">
            <StatusPanel detail={detail} />
            <MediaPanel detail={detail} />
            <DocumentsPanel detail={detail} />
            <ValuationPanel detail={detail} />
            <CapTablePanel propertyId={detail.summary.id} totalUnits={detail.summary.totalUnits} />
          </div>
        )}
      </div>
    </>
  );
}
