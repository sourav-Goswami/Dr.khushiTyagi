import { useState } from 'react';
import { CheckCheck, DoorOpen } from 'lucide-react';
import { toast } from 'sonner';
import { useDeclareExit, useDistribution, useDistributions, useManagedProperties, useMarkDistributionPaid } from '@/api/manage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input, Select } from '@/components/ui/Field';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { EmptyRow, Table, Td, Th, Tr } from '@/components/ui/Table';
import { compactRupees, date, number, rupees, titleCase } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import type { PropertySummary } from '@/types/api';

export function DistributionsPage() {
  const { data } = useDistributions();
  const { data: funded } = useManagedProperties({ status: 'FULLY_FUNDED' });
  const [exiting, setExiting] = useState(false);
  const [selected, setSelected] = useState<string>();
  const fundedProperties = funded?.content ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Exit distributions"
        title="Pay out sale proceeds"
        subtitle="Guaranteed returns are credited to investors automatically every night. When an asset is sold, record the exit here: proceeds are split per unit from the live cap table."
        actions={
          <Button icon={<DoorOpen className="size-4" />} onClick={() => setExiting(true)} disabled={!fundedProperties.length}>
            Record exit
          </Button>
        }
      />
      <Table minWidth={900}>
        <thead>
          <tr>
            <Th>Period</Th>
            <Th>Asset</Th>
            <Th>Gross</Th>
            <Th>Expenses</Th>
            <Th>Net</Th>
            <Th>Per unit</Th>
            <Th>Status</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {data?.content.map((d) => (
            <Tr key={d.id} className="cursor-pointer" onClick={() => setSelected(d.id)}>
              <Td>
                <div className="font-medium">{d.periodLabel}</div>
                <Badge tone="ink" className="mt-1">
                  {titleCase(d.type)}
                </Badge>
              </Td>
              <Td>{d.propertyName}</Td>
              <Td>{compactRupees(d.grossAmount)}</Td>
              <Td className="text-mute">{compactRupees(d.expenses)}</Td>
              <Td className="font-display text-[16px]">{compactRupees(d.netAmount)}</Td>
              <Td>{rupees(d.perUnitAmount, true)}</Td>
              <Td>
                <StatusBadge status={d.status} />
                <div className="mt-1 text-[11px] text-mute">{d.paidAt ? `Paid ${date(d.paidAt)}` : `Declared ${date(d.declaredAt)}`}</div>
              </Td>
              <Td className="text-right text-[13px] font-medium text-brass-deep">Payouts →</Td>
            </Tr>
          ))}
          {data?.content.length === 0 && <EmptyRow colSpan={8}>No exits recorded yet.</EmptyRow>}
        </tbody>
      </Table>

      <ExitDialog open={exiting} onClose={() => setExiting(false)} properties={fundedProperties} />
      <PayoutsDialog id={selected} onClose={() => setSelected(undefined)} />
    </>
  );
}

function PropertyPicker({ properties, value, onChange }: { properties: PropertySummary[]; value?: string; onChange: (id: string) => void }) {
  return (
    <Select
      label="Asset (fully funded)"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={properties.map((p) => ({ value: p.id, label: p.name }))}
    />
  );
}

function ExitDialog({ open, onClose, properties }: { open: boolean; onClose: () => void; properties: PropertySummary[] }) {
  const declare = useDeclareExit();
  const [propertyId, setPropertyId] = useState<string>();
  const [salePrice, setSalePrice] = useState('');
  const [expenses, setExpenses] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const property = properties.find((p) => p.id === propertyId) ?? properties[0];
  const net = Number(salePrice) - Number(expenses || 0);
  const perUnit = property && net > 0 ? net / property.totalUnits : 0;
  const gain = property && perUnit ? ((perUnit - property.unitPrice) / property.unitPrice) * 100 : 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Record asset exit"
      description="Closes the SPV: sale proceeds are paid per unit, the property moves to Exited and its exchange market shuts. This cannot be undone."
    >
      <div className="space-y-4">
        <PropertyPicker properties={properties} value={property?.id} onChange={setPropertyId} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Sale price" type="number" leading="₹" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} />
          <Input
            label="Exit costs"
            type="number"
            leading="₹"
            value={expenses}
            onChange={(e) => setExpenses(e.target.value)}
            hint="Brokerage, stamp duty, taxes"
          />
        </div>
        {perUnit > 0 && property && (
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-sand/70 p-4 text-[13px]">
            <div>
              <div className="text-mute">Per unit</div>
              <div className="font-display text-lg">{rupees(perUnit)}</div>
            </div>
            <div>
              <div className="text-mute">Units</div>
              <div className="font-display text-lg">{number(property.totalUnits)}</div>
            </div>
            <div>
              <div className="text-mute">vs offer</div>
              <div className={`font-display text-lg ${gain >= 0 ? 'text-moss' : 'text-rust'}`}>{gain.toFixed(1)}%</div>
            </div>
          </div>
        )}
        <Input label={`Type "${property?.name.split(' ')[0] ?? ''}" to confirm`} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
        <Button
          variant="danger"
          className="w-full"
          size="lg"
          disabled={!property || net <= 0 || confirmText !== property.name.split(' ')[0]}
          loading={declare.isPending}
          onClick={() =>
            declare.mutate(
              { propertyId: property!.id, salePrice: Number(salePrice), expenses: Number(expenses || 0) },
              {
                onSuccess: () => {
                  toast.success('Exit recorded — proceeds declared');
                  setConfirmText('');
                  onClose();
                },
                onError: (e) => toast.error(errorMessage(e)),
              },
            )
          }
        >
          Record exit & declare proceeds
        </Button>
      </div>
    </Dialog>
  );
}

function PayoutsDialog({ id, onClose }: { id?: string; onClose: () => void }) {
  const { data } = useDistribution(id);
  const markPaid = useMarkDistributionPaid();
  const d = data?.distribution;
  const total = data?.payouts.reduce((sum, p) => sum + p.amount, 0) ?? 0;

  return (
    <Dialog
      open={!!id}
      onClose={onClose}
      title={d ? `${d.propertyName} · ${d.periodLabel}` : 'Payouts'}
      description={d ? `${data?.payouts.length} holders · ${rupees(total, true)} total` : undefined}
      className="sm:max-w-2xl"
    >
      {data && d && (
        <>
          <div className="max-h-[50vh] divide-y divide-ink/[0.06] overflow-y-auto rounded-2xl ring-1 ring-ink/[0.06]">
            {data.payouts.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-4 py-3 text-[14px]">
                <div>
                  <div className="font-medium">{p.investorName}</div>
                  <div className="text-[12px] text-mute">{number(p.units)} units</div>
                </div>
                <div className="text-right">
                  <div className="font-display">{rupees(p.amount, true)}</div>
                  <StatusBadge status={p.status} />
                </div>
              </div>
            ))}
          </div>
          {d.status === 'DECLARED' && (
            <Button
              className="mt-5 w-full"
              size="lg"
              icon={<CheckCheck className="size-4" />}
              loading={markPaid.isPending}
              onClick={() =>
                markPaid.mutate(d.id, {
                  onSuccess: () => {
                    toast.success('Marked as paid');
                    onClose();
                  },
                  onError: (e) => toast.error(errorMessage(e)),
                })
              }
            >
              Mark all payouts as paid
            </Button>
          )}
        </>
      )}
    </Dialog>
  );
}
