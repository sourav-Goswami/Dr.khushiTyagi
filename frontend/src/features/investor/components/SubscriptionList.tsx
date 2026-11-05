import { useState } from 'react';
import { Link } from 'react-router';
import { Clock } from 'lucide-react';
import { toast } from 'sonner';
import { useCancelInvestment } from '@/api/investor';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { date, number, relativeTime, rupees } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { SubmitPaymentDialog } from './SubmitPaymentDialog';
import type { Investment } from '@/types/api';
import { useMessages } from '@/i18n';
import { usePropertyNames } from '@/site/propertyNames';

export function SubscriptionList({ investments }: { investments: Investment[] }) {
  const [paying, setPaying] = useState<Investment | null>(null);
  const cancel = useCancelInvestment();
  const t = useMessages().subscriptions;
  const tp = usePropertyNames();

  return (
    <>
      <div className="divide-y divide-ink/[0.06]">
        {investments.map((i) => (
          <div key={i.id} className="flex flex-col gap-4 py-4 md:flex-row md:items-center">
            <Link to={`/properties/${i.propertySlug}`} className="flex flex-1 items-center gap-4">
              <img src={i.propertyImageUrl} alt="" className="size-14 rounded-2xl object-cover" />
              <div className="min-w-0">
                <div className="truncate font-medium text-ink">{tp(i.propertyId, i.propertyName ?? '')}</div>
                <div className="text-[12.5px] text-mute">{t.meta(i.reference, number(i.units), date(i.createdAt))}</div>
              </div>
            </Link>
            <div className="flex items-center justify-between gap-4 md:justify-end">
              <div className="text-right">
                <div className="font-display text-lg text-ink">{rupees(i.amount)}</div>
                <StatusBadge status={i.status} />
              </div>
              {i.status === 'PENDING_PAYMENT' && i.paymentMethod === 'BANK_TRANSFER' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setPaying(i)}>
                    {t.payNow}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={cancel.isPending && cancel.variables === i.id}
                    onClick={() => cancel.mutate(i.id, { onSuccess: () => toast(t.cancelled), onError: (e) => toast.error(errorMessage(e)) })}
                  >
                    {t.cancel}
                  </Button>
                </div>
              )}
            </div>
            {i.status === 'PENDING_PAYMENT' && (
              <div className="flex items-center gap-1.5 text-[12px] text-amber-ink md:hidden">
                <Clock className="size-3.5" /> {t.heldUntil(date(i.expiresAt))}
              </div>
            )}
            {i.status === 'REJECTED' && i.rejectionReason && <div className="text-[12.5px] text-rust md:max-w-xs">{i.rejectionReason}</div>}
            {i.status === 'PAYMENT_SUBMITTED' && <div className="text-[12px] text-mute md:hidden">{t.utrShared(relativeTime(i.paymentSubmittedAt!))}</div>}
          </div>
        ))}
      </div>
      <SubmitPaymentDialog investment={paying} onClose={() => setPaying(null)} />
    </>
  );
}
