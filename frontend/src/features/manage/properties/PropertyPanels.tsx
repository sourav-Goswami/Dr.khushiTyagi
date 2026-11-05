import { useRef, useState } from 'react';
import { FileText, ImagePlus, Link2, Star, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useCapTable, useChangePropertyStatus, usePropertyMedia, useRecordValuation } from '@/api/manage';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { compactRupees, date, fileSize, percent, rupees, titleCase } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import type { PropertyDetail, PropertyStatus } from '@/types/api';

/** Mirrors the backend's allowed manual transitions (see PropertyStatus.manualTransitions). */
const TRANSITIONS: Record<PropertyStatus, PropertyStatus[]> = {
  DRAFT: ['COMING_SOON', 'OPEN'],
  COMING_SOON: ['DRAFT', 'OPEN'],
  OPEN: ['COMING_SOON', 'DRAFT'],
  FULLY_FUNDED: [],
  EXITED: [],
};

const TRANSITION_LABEL: Partial<Record<PropertyStatus, string>> = {
  OPEN: 'Open for subscription',
  COMING_SOON: 'Mark coming soon',
  DRAFT: 'Move back to draft',
};

export function StatusPanel({ detail }: { detail: PropertyDetail }) {
  const change = useChangePropertyStatus();
  const p = detail.summary;
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl">Lifecycle</h3>
        <StatusBadge status={p.status} />
      </div>
      <p className="mt-2 text-[13px] text-mute">
        {p.status === 'FULLY_FUNDED' && `Fully funded ${date(detail.fundedAt)} — declare distributions or record the exit from Distributions.`}
        {p.status === 'EXITED' && `Exited ${date(detail.exitedAt)}.`}
        {p.status === 'OPEN' && `${p.unitsSold} of ${p.totalUnits} units allotted. Closes automatically when fully allotted.`}
        {(p.status === 'DRAFT' || p.status === 'COMING_SOON') && 'Add at least one image before opening for subscription.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {TRANSITIONS[p.status].map((target) => (
          <Button
            key={target}
            size="sm"
            variant={target === 'OPEN' ? 'primary' : 'outline'}
            loading={change.isPending && change.variables?.status === target}
            onClick={() =>
              change.mutate(
                { id: p.id, status: target },
                { onSuccess: () => toast.success(`Now ${titleCase(target)}`), onError: (e) => toast.error(errorMessage(e)) },
              )
            }
          >
            {TRANSITION_LABEL[target]}
          </Button>
        ))}
      </div>
    </Card>
  );
}

export function MediaPanel({ detail }: { detail: PropertyDetail }) {
  const media = usePropertyMedia(detail.summary.id);
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const onError = (e: unknown) => toast.error(errorMessage(e));

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl">Images</h3>
        <span className="text-[12px] text-mute">{detail.images.length}/12</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {detail.images.map((img, i) => (
          <div key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-sand">
            <img src={img.url} alt="" className="size-full object-cover" />
            {i === 0 && <span className="absolute top-1.5 left-1.5 rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-paper">Cover</span>}
            <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-ink/60 opacity-0 transition group-hover:opacity-100">
              {i > 0 && (
                <button onClick={() => media.makeCover.mutate(img.id, { onError })} className="rounded-full bg-paper p-1.5 text-ink" title="Make cover">
                  <Star className="size-3.5" />
                </button>
              )}
              <button onClick={() => media.remove.mutate(img.id, { onError })} className="rounded-full bg-paper p-1.5 text-rust" title="Remove">
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        <button
          onClick={() => input.current?.click()}
          disabled={media.upload.isPending}
          className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-ink/15 text-mute transition hover:border-brass hover:text-brass-deep"
        >
          {media.upload.isPending ? <span className="text-[11px]">Uploading…</span> : <ImagePlus className="size-6" />}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          for (const file of files) {
            await media.upload.mutateAsync(file).catch(onError);
          }
        }}
      />
      <div className="mt-4 flex gap-2">
        <Input
          placeholder="…or paste an https image URL"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          leading={<Link2 className="size-4" />}
          className="flex-1"
        />
        <Button
          variant="outline"
          disabled={!url.startsWith('https://')}
          loading={media.addUrl.isPending}
          onClick={() => media.addUrl.mutate(url, { onSuccess: () => setUrl(''), onError })}
        >
          Add
        </Button>
      </div>
    </Card>
  );
}

export function DocumentsPanel({ detail }: { detail: PropertyDetail }) {
  const media = usePropertyMedia(detail.summary.id);
  const input = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');

  return (
    <Card className="p-6">
      <h3 className="font-display text-xl">Documents</h3>
      <p className="mt-1 text-[13px] text-mute">PDFs visible to signed-in users — IM, title report, lease deed.</p>
      <div className="mt-4 space-y-2">
        {detail.documents.map((d) => (
          <div key={d.id} className="flex items-center gap-3 rounded-xl bg-sand/60 px-3 py-2.5">
            <FileText className="size-4 text-brass-deep" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-medium">{d.title}</div>
              <div className="text-[11.5px] text-mute">{fileSize(d.sizeBytes)}</div>
            </div>
            <button
              onClick={() => media.removeDocument.mutate(d.id, { onError: (e) => toast.error(errorMessage(e)) })}
              className="text-mute hover:text-rust"
              aria-label="Remove document"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <Input placeholder="Document title" value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1" />
        <Button
          variant="outline"
          icon={<Upload className="size-4" />}
          disabled={title.trim().length < 2}
          loading={media.uploadDocument.isPending}
          onClick={() => input.current?.click()}
        >
          PDF
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          media.uploadDocument.mutate({ title: title.trim(), file }, { onSuccess: () => setTitle(''), onError: (err) => toast.error(errorMessage(err)) });
        }}
      />
    </Card>
  );
}

export function ValuationPanel({ detail }: { detail: PropertyDetail }) {
  const record = useRecordValuation(detail.summary.id);
  const [value, setValue] = useState('');
  const [valuedOn, setValuedOn] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  if (detail.summary.status === 'EXITED' || detail.summary.status === 'DRAFT') return null;

  return (
    <Card className="p-6">
      <h3 className="font-display text-xl">Valuation</h3>
      <p className="mt-1 text-[13px] text-mute">
        Current {compactRupees(detail.summary.currentValuation)} · unit value {rupees(detail.summary.unitValue)}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Input placeholder="New valuation ₹" type="number" value={value} onChange={(e) => setValue(e.target.value)} />
        <Input type="date" value={valuedOn} onChange={(e) => setValuedOn(e.target.value)} />
      </div>
      <Input className="mt-2" placeholder="Valuer / note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <Button
        className="mt-3 w-full"
        variant="outline"
        disabled={Number(value) < 100000}
        loading={record.isPending}
        onClick={() =>
          record.mutate(
            { valuation: Number(value), valuedOn, note: note || undefined },
            {
              onSuccess: () => {
                setValue('');
                setNote('');
                toast.success('Valuation recorded — investor portfolios re-marked');
              },
              onError: (e) => toast.error(errorMessage(e)),
            },
          )
        }
      >
        Record valuation
      </Button>
      {detail.valuations.length > 0 && (
        <div className="mt-4 space-y-1.5 text-[12.5px]">
          {detail.valuations
            .slice(-4)
            .reverse()
            .map((v) => (
              <div key={v.valuedOn + v.valuation} className="flex justify-between text-mute">
                <span>{date(v.valuedOn)}</span>
                <span className="font-medium text-ink">{compactRupees(v.valuation)}</span>
              </div>
            ))}
        </div>
      )}
    </Card>
  );
}

export function CapTablePanel({ propertyId, totalUnits }: { propertyId: string; totalUnits: number }) {
  const { data } = useCapTable(propertyId);
  if (!data?.length) return null;
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl">Cap table</h3>
        <span className="text-[12px] text-mute">{data.length} co-owners</span>
      </div>
      <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
        {data.map((row) => (
          <div key={row.investorId} className="flex items-center gap-3 text-[13px]">
            <div className="grid size-8 place-items-center rounded-full bg-sand font-medium">{row.investorName.charAt(0)}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{row.investorName}</div>
              <div className="h-1 overflow-hidden rounded-full bg-ink/[0.06]">
                <div className="h-full bg-brass" style={{ width: `${Math.min(100, (row.units / totalUnits) * 400)}%` }} />
              </div>
            </div>
            <div className="text-right">
              <div className="font-medium">{row.units}</div>
              <div className="text-[11px] text-mute">{percent(row.ownershipPercent, 2)}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
