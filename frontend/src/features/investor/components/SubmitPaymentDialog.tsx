import { useState } from 'react';
import { toast } from 'sonner';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { useSubmitPaymentReference } from '@/api/investor';
import { toProblem } from '@/lib/http';
import { BankDetails } from './BankDetails';
import type { Investment } from '@/types/api';
import { useMessages } from '@/i18n';

/** Shows where to wire the money and collects the bank's UTR so the desk can reconcile it. */
export function SubmitPaymentDialog({ investment, onClose }: { investment: Investment | null; onClose: () => void }) {
  const [utr, setUtr] = useState('');
  const [error, setError] = useState<string>();
  const submit = useSubmitPaymentReference();
  const t = useMessages().payDialog;

  const onSubmit = async () => {
    if (!investment) return;
    try {
      await submit.mutateAsync({ id: investment.id, paymentReference: utr.trim() });
      toast.success(t.received, { description: t.receivedBody });
      setUtr('');
      onClose();
    } catch (e) {
      const problem = toProblem(e);
      setError(problem.errors?.paymentReference ?? problem.detail);
    }
  };

  return (
    <Dialog open={!!investment} onClose={onClose} title={t.title} description={t.description}>
      {investment && (
        <div className="space-y-5">
          <BankDetails amount={investment.amount} reference={investment.reference} />
          <Input
            label={t.utrLabel}
            placeholder={t.utrPlaceholder}
            value={utr}
            onChange={(e) => {
              setUtr(e.target.value);
              setError(undefined);
            }}
            error={error}
          />
          <Button className="w-full" size="lg" loading={submit.isPending} disabled={utr.trim().length < 6} onClick={onSubmit}>
            {t.submit}
          </Button>
        </div>
      )}
    </Dialog>
  );
}
