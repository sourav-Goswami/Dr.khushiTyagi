import { useState } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { useDecideWithdrawal, useWithdrawalQueue } from '@/api/manage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Field';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuthStore } from '@/stores/authStore';
import { EmptyRow, Table, Td, Th, Tr } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { compactRupees, relativeTime, rupees } from '@/lib/format';
import { errorMessage, toProblem } from '@/lib/http';
import type { Withdrawal, WithdrawalStatus } from '@/types/api';
import { RejectDialog } from '../RejectDialog';

type Filter = 'EARLY' | 'APPROVED' | 'PAID' | 'REJECTED' | 'ALL';

const FILTERS: Record<Filter, WithdrawalStatus[]> = {
  EARLY: ['AWAITING_MANAGER', 'AWAITING_ADMIN'],
  APPROVED: ['APPROVED'],
  PAID: ['PAID'],
  REJECTED: ['REJECTED', 'CANCELLED'],
  ALL: [],
};

/**
 * Investors' requests to withdraw their returns. Requests past the lock-in arrive approved, ready to pay. Early
 * requests need a manager's approval and then an admin's (a different person) before they can be paid.
 */
export function WithdrawalsPage() {
  const isAdmin = useAuthStore((s) => s.user?.role === 'ADMIN');
  const [filter, setFilter] = useState<Filter>(isAdmin ? 'EARLY' : 'APPROVED');
  const { data } = useWithdrawalQueue(FILTERS[filter]);
  const decide = useDecideWithdrawal();
  const [paying, setPaying] = useState<Withdrawal | null>(null);
  const [rejecting, setRejecting] = useState<Withdrawal | null>(null);
  const approve = (w: Withdrawal, message: string) =>
    decide.mutate({ id: w.id, decision: 'approve' }, { onSuccess: () => toast.success(message), onError: (e) => toast.error(errorMessage(e)) });

  return (
    <>
      <PageHeader
        eyebrow="Returns"
        title="Withdrawal desk"
        subtitle="Withdrawals from an investor's balance (matured money) arrive approved — transfer to the account shown and record the UTR. Early exits take a whole investment out before its term ends: a manager approves, then an admin, then pay. Paying an early exit closes the investment."
      />
      <Tabs
        value={filter}
        onChange={setFilter}
        layoutId="withdrawal-tabs"
        items={[
          { value: 'EARLY', label: 'Early exits' },
          { value: 'APPROVED', label: 'To pay' },
          { value: 'PAID', label: 'Paid' },
          { value: 'REJECTED', label: 'Rejected' },
          { value: 'ALL', label: 'All' },
        ]}
      />
      <Table className="mt-8" minWidth={980}>
        <thead>
          <tr>
            <Th>Request</Th>
            <Th>Investor</Th>
            <Th>Pay to</Th>
            <Th>Amount</Th>
            <Th>Status</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {data?.content.map((w) => (
            <Tr key={w.id}>
              <Td>
                <div className="font-mono text-[12.5px]">{w.reference}</div>
                <div className="text-[11.5px] text-mute">{relativeTime(w.requestedAt)}</div>
              </Td>
              <Td>
                <div className="font-medium">{w.investorName}</div>
                <div className="text-[12px] text-mute">{w.investorEmail}</div>
              </Td>
              <Td className="text-[13px]">
                <div>{w.bankAccountHolder}</div>
                <button
                  className="inline-flex items-center gap-1 font-mono text-[12px] text-brass-deep hover:underline"
                  onClick={() => navigator.clipboard.writeText(w.bankAccountNumber).then(() => toast.success('Account number copied'))}
                >
                  {w.bankAccountNumber} · {w.bankIfsc} <Copy className="size-3" />
                </button>
              </Td>
              <Td>
                <div className="font-display text-[16px]">{rupees(w.amount, true)}</div>
                {w.early && (
                  <div className="mt-1 text-[11px] text-mute">
                    <Badge tone="warning">Early exit</Badge>
                    <div className="mt-1 text-umber">
                      {w.propertyName} · {compactRupees(w.principal ?? 0)} + {rupees(w.returns ?? 0, true)} returns
                    </div>
                    <div className="mt-1">
                      {w.managerApprovedAt ? `Desk ✓ ${relativeTime(w.managerApprovedAt)}` : 'Desk pending'}
                      {' · '}
                      {w.adminApprovedAt ? `Admin ✓ ${relativeTime(w.adminApprovedAt)}` : 'Admin pending'}
                    </div>
                  </div>
                )}
              </Td>
              <Td>
                <StatusBadge status={w.status} />
                {w.paymentReference && <div className="mt-1 font-mono text-[11px] text-mute">UTR {w.paymentReference}</div>}
                {w.rejectionReason && <div className="mt-1 max-w-48 truncate text-[11px] text-mute">{w.rejectionReason}</div>}
              </Td>
              <Td className="text-right">
                {(w.status === 'AWAITING_MANAGER' || w.status === 'AWAITING_ADMIN' || w.status === 'APPROVED') && (
                  <div className="flex items-center justify-end gap-2">
                    {w.status === 'APPROVED' && (
                      <Button size="sm" onClick={() => setPaying(w)}>
                        Mark paid
                      </Button>
                    )}
                    {w.status === 'AWAITING_MANAGER' && (
                      <Button size="sm" loading={decide.isPending} onClick={() => approve(w, 'Approved — sent to an admin for final approval')}>
                        Approve
                      </Button>
                    )}
                    {w.status === 'AWAITING_ADMIN' &&
                      (isAdmin ? (
                        <Button size="sm" loading={decide.isPending} onClick={() => approve(w, 'Final approval given — ready to pay')}>
                          Final approval
                        </Button>
                      ) : (
                        <span className="text-[12px] text-mute">Waiting for an admin</span>
                      ))}
                    <Button size="sm" variant="ghost" onClick={() => setRejecting(w)}>
                      Reject
                    </Button>
                  </div>
                )}
              </Td>
            </Tr>
          ))}
          {data?.content.length === 0 && <EmptyRow colSpan={6}>Nothing in this queue.</EmptyRow>}
        </tbody>
      </Table>

      <MarkPaidDialog withdrawal={paying} onClose={() => setPaying(null)} />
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
                toast('Withdrawal rejected — balance returned to the investor');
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

function MarkPaidDialog({ withdrawal, onClose }: { withdrawal: Withdrawal | null; onClose: () => void }) {
  const decide = useDecideWithdrawal();
  const [utr, setUtr] = useState('');
  const [error, setError] = useState<string>();

  return (
    <Dialog
      open={!!withdrawal}
      onClose={onClose}
      title="Record the transfer"
      description={
        withdrawal
          ? `${rupees(withdrawal.amount, true)} to ${withdrawal.bankAccountHolder} · ${withdrawal.bankAccountNumber} · ${withdrawal.bankIfsc}`
          : undefined
      }
    >
      <Input
        label="UTR / bank reference"
        value={utr}
        onChange={(e) => {
          setUtr(e.target.value);
          setError(undefined);
        }}
        error={error}
        placeholder="e.g. HDFCN52026102312345"
      />
      <Button
        className="mt-5 w-full"
        size="lg"
        disabled={utr.trim().length < 6}
        loading={decide.isPending}
        onClick={() =>
          decide.mutate(
            { id: withdrawal!.id, decision: 'mark-paid', paymentReference: utr.trim() },
            {
              onSuccess: () => {
                toast.success('Marked as paid');
                setUtr('');
                onClose();
              },
              onError: (e) => {
                const p = toProblem(e);
                setError(p.errors?.paymentReference ?? p.detail);
              },
            },
          )
        }
      >
        Mark as paid
      </Button>
    </Dialog>
  );
}
