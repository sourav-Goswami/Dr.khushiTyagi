import { useState } from 'react';
import { Hourglass } from 'lucide-react';
import { toast } from 'sonner';
import { usePayoutAccount, useRequestEarlyExit } from '@/api/investor';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { rupees } from '@/lib/format';
import { toProblem } from '@/lib/http';
import { useMessages } from '@/i18n';
import type { Position } from '@/types/api';
import { BankForm } from './WithdrawDialog';
import { usePropertyNames } from '@/site/propertyNames';

/**
 * Confirms taking a whole running investment out before its term ends: amount invested + returns so far, paid to
 * the investor's bank once our investment desk and then an admin approve it.
 */
export function EarlyExitDialog({ position, onClose }: { position: Position | null; onClose: () => void }) {
  const t = useMessages().earnings;
  const tp = usePropertyNames();
  const { data: account, isLoading } = usePayoutAccount();
  const exit = useRequestEarlyExit();
  const [error, setError] = useState<string>();
  const needsBank = !isLoading && account === null;

  const close = () => {
    setError(undefined);
    onClose();
  };

  const submit = async () => {
    if (!position) return;
    try {
      await exit.mutateAsync(position.holdingId);
      toast.success(t.exitRequested, { description: t.exitRequestedBody });
      close();
    } catch (e) {
      setError(toProblem(e).detail);
    }
  };

  return (
    <Dialog
      open={!!position}
      onClose={close}
      title={needsBank ? t.bankTitle : t.exitTitle}
      description={needsBank ? t.bankBody : position ? tp(position.propertyId, position.name) : undefined}
    >
      {position &&
        (needsBank ? (
          <BankForm onSaved={() => undefined} />
        ) : (
          <div className="space-y-5">
            <div className="divide-y divide-ink/[0.06] rounded-2xl bg-sand/70 px-4">
              <Row label={t.exitPrincipal} value={rupees(position.costBasis, true)} />
              <Row label={t.exitReturns} value={`+${rupees(position.earned, true)}`} />
              <Row label={t.exitTotal} value={rupees(position.costBasis + position.earned, true)} strong />
            </div>
            <p className="flex gap-2.5 rounded-2xl bg-amber px-4 py-3 text-[13px] leading-relaxed text-amber-ink">
              <Hourglass className="mt-0.5 size-4 shrink-0" />
              {t.exitBody}
            </p>
            {account && <p className="text-[12.5px] text-mute">{t.toAccount(account.accountHolder, `${account.accountNumber} · ${account.ifsc}`)}</p>}
            {error && <p className="text-[13px] text-rust">{error}</p>}
            <Button className="w-full" size="lg" loading={exit.isPending} onClick={submit}>
              {t.exitCta}
            </Button>
          </div>
        ))}
    </Dialog>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between py-3 text-[14px]">
      <span className="text-mute">{label}</span>
      <span className={strong ? 'font-display text-lg text-ink' : 'font-medium text-ink'}>{value}</span>
    </div>
  );
}
