import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { useDecideInvestment, useInvestmentQueue } from '@/api/manage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, Td, Th, Tr, EmptyRow } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { dateTime, number, relativeTime, rupees, titleCase } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { RejectDialog } from '../RejectDialog';
import type { Investment, InvestmentStatus } from '@/types/api';

type Filter = InvestmentStatus | 'ALL';

export function SubscriptionsPage() {
  const [status, setStatus] = useState<Filter>('PAYMENT_SUBMITTED');
  const { data } = useInvestmentQueue(status);
  const decide = useDecideInvestment();
  const [rejecting, setRejecting] = useState<Investment | null>(null);
  const actionable = (i: Investment) => i.status === 'PAYMENT_SUBMITTED' || i.status === 'PENDING_PAYMENT';

  return (
    <>
      <PageHeader
        eyebrow="Subscriptions"
        title="Reconcile & allot"
        subtitle="Match each UTR against the escrow statement, then confirm to allot units — or reject to release them."
      />
      <Tabs
        value={status}
        onChange={setStatus}
        layoutId="subs-tabs"
        items={[
          { value: 'PAYMENT_SUBMITTED', label: 'Verify payment' },
          { value: 'PENDING_PAYMENT', label: 'Awaiting payment' },
          { value: 'CONFIRMED', label: 'Confirmed' },
          { value: 'REJECTED', label: 'Rejected' },
          { value: 'ALL', label: 'All' },
        ]}
      />
      <Table className="mt-8" minWidth={980}>
        <thead>
          <tr>
            <Th>Reference</Th>
            <Th>Investor</Th>
            <Th>Asset</Th>
            <Th>Units</Th>
            <Th>Amount</Th>
            <Th>Payment</Th>
            <Th>Status</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {data?.content.map((i) => (
            <Tr key={i.id}>
              <Td>
                <div className="font-mono text-[12.5px]">{i.reference}</div>
                <div className="text-[11.5px] text-mute">{relativeTime(i.createdAt)}</div>
              </Td>
              <Td>
                <div className="font-medium">{i.investor?.name}</div>
                <div className="text-[12px] text-mute">{i.investor?.email}</div>
              </Td>
              <Td>{i.propertyName}</Td>
              <Td>{number(i.units)}</Td>
              <Td className="font-display text-[16px]">{rupees(i.amount)}</Td>
              <Td>
                <div className="text-[12.5px]">{titleCase(i.paymentMethod)}</div>
                {i.paymentReference && <div className="font-mono text-[12px] text-brass-deep">{i.paymentReference}</div>}
                {i.paymentSubmittedAt && <div className="text-[11px] text-mute">{dateTime(i.paymentSubmittedAt)}</div>}
              </Td>
              <Td>
                <StatusBadge status={i.status} />
                {i.rejectionReason && <div className="mt-1 max-w-[180px] text-[11.5px] text-rust">{i.rejectionReason}</div>}
              </Td>
              <Td className="text-right">
                {actionable(i) && (
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      icon={<Check className="size-3.5" />}
                      loading={decide.isPending && decide.variables?.id === i.id && decide.variables.decision === 'confirm'}
                      onClick={() =>
                        decide.mutate(
                          { id: i.id, decision: 'confirm' },
                          { onSuccess: () => toast.success(`${i.units} units allotted to ${i.investor?.name}`), onError: (e) => toast.error(errorMessage(e)) },
                        )
                      }
                    >
                      Confirm
                    </Button>
                    <Button size="sm" variant="ghost" icon={<X className="size-3.5" />} onClick={() => setRejecting(i)}>
                      Reject
                    </Button>
                  </div>
                )}
              </Td>
            </Tr>
          ))}
          {data?.content.length === 0 && <EmptyRow colSpan={8}>Nothing in this queue. ☕</EmptyRow>}
        </tbody>
      </Table>
      <RejectDialog
        open={!!rejecting}
        title={`Reject ${rejecting?.reference ?? ''}`}
        loading={decide.isPending}
        onClose={() => setRejecting(null)}
        onConfirm={(reason) =>
          decide.mutate(
            { id: rejecting!.id, decision: 'reject', reason },
            {
              onSuccess: () => {
                toast('Subscription rejected — units released');
                setRejecting(null);
              },
              onError: (e) => toast.error(errorMessage(e)),
            },
          )
        }
      />
    </>
  );
}
