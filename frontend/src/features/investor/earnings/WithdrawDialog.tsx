import { useState, type ReactNode } from 'react';
import { Landmark } from 'lucide-react';
import { toast } from 'sonner';
import { usePayoutAccount, useRequestWithdrawal, useSavePayoutAccount } from '@/api/investor';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Field';
import { toProblem } from '@/lib/http';
import { rupees } from '@/lib/format';
import { useMessages } from '@/i18n';
import type { EarningsSummary } from '@/types/api';

/**
 * Moves part of the balance (matured money) to the investor's bank account; the payments desk makes the transfer.
 * The bank account is asked for here — the first time they withdraw — rather than at sign-up.
 */
export function WithdrawDialog({ open, onClose, summary }: { open: boolean; onClose: () => void; summary: EarningsSummary }) {
  const t = useMessages().earnings;
  const { data: account, isLoading } = usePayoutAccount();
  const [changingBank, setChangingBank] = useState(false);
  const close = () => {
    setChangingBank(false);
    onClose();
  };
  const askForBank = !isLoading && (account === null || changingBank);

  return (
    <Dialog open={open} onClose={close} title={askForBank ? t.bankTitle : t.withdrawTitle} description={askForBank ? t.bankBody : t.withdrawDescription}>
      {askForBank ? (
        <BankForm onSaved={() => setChangingBank(false)} />
      ) : account ? (
        <AmountForm summary={summary} onDone={close}>
          <div className="flex items-center gap-3 rounded-2xl border border-ink/10 px-4 py-3 text-[13.5px] text-umber">
            <Landmark className="size-5 shrink-0 text-brass-deep" />
            <span className="flex-1">{t.toAccount(account.accountHolder, `${account.accountNumber} · ${account.ifsc}`)}</span>
            <button type="button" onClick={() => setChangingBank(true)} className="text-[12.5px] font-medium text-brass-deep hover:underline">
              {t.changeBank}
            </button>
          </div>
        </AmountForm>
      ) : null}
    </Dialog>
  );
}

export function BankForm({ onSaved }: { onSaved: () => void }) {
  const m = useMessages();
  const t = m.earnings;
  const save = useSavePayoutAccount();
  const [holder, setHolder] = useState('');
  const [number, setNumber] = useState('');
  const [confirm, setConfirm] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const numberOk = /^[0-9]{9,18}$/.test(number);
  const ifscOk = /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc);
  const mismatch = confirm.length > 0 && confirm !== number;
  const ready = holder.trim().length >= 2 && numberOk && confirm === number && ifscOk;

  const submit = async () => {
    try {
      await save.mutateAsync({ accountHolder: holder.trim(), accountNumber: number, ifsc });
      onSaved();
    } catch (e) {
      const problem = toProblem(e);
      setErrors(problem.errors ?? { accountHolder: problem.detail });
    }
  };

  return (
    <div className="space-y-4">
      <Input label={t.accountHolder} autoComplete="name" value={holder} onChange={(e) => setHolder(e.target.value)} error={errors.accountHolder} />
      <Input
        label={t.accountNumber}
        inputMode="numeric"
        value={number}
        onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 18))}
        error={errors.accountNumber ?? (number && !numberOk ? m.validation.account : undefined)}
      />
      <Input
        label={t.confirmAccountNumber}
        inputMode="numeric"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 18))}
        onPaste={(e) => e.preventDefault()}
        error={mismatch ? t.accountMismatch : undefined}
      />
      <Input
        label={t.ifsc}
        placeholder="HDFC0001234"
        value={ifsc}
        onChange={(e) =>
          setIfsc(
            e.target.value
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, '')
              .slice(0, 11),
          )
        }
        error={errors.ifsc ?? (ifsc.length === 11 && !ifscOk ? m.validation.ifsc : undefined)}
      />
      <Button className="w-full" size="lg" disabled={!ready} loading={save.isPending} onClick={submit}>
        {t.saveBank}
      </Button>
    </div>
  );
}

function AmountForm({ summary, onDone, children }: { summary: EarningsSummary; onDone: () => void; children: ReactNode }) {
  const t = useMessages().earnings;
  const request = useRequestWithdrawal();
  const [value, setValue] = useState('');
  const [serverError, setServerError] = useState<string>();

  // Whole paise only, never more than the balance.
  const max = Math.floor(summary.balance * 100) / 100;
  const amount = Number(value);
  const error =
    serverError ??
    (!value ? undefined : !(amount > 0) || amount < summary.minWithdrawal ? t.tooSmall(rupees(summary.minWithdrawal)) : amount > max ? t.tooLarge : undefined);

  const submit = async () => {
    try {
      await request.mutateAsync(Math.round(amount * 100) / 100);
      toast.success(t.requested, { description: t.requestedBody });
      setValue('');
      onDone();
    } catch (e) {
      setServerError(toProblem(e).detail);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-sand px-4 py-3 font-display text-lg text-ink">{t.available(rupees(max, true))}</div>
      <div className="relative">
        <Input
          label={t.amount}
          type="number"
          inputMode="decimal"
          min={summary.minWithdrawal}
          max={max}
          step="0.01"
          leading="₹"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setServerError(undefined);
          }}
          hint={t.minimum(rupees(summary.minWithdrawal))}
          error={error}
        />
        <button
          type="button"
          onClick={() => setValue(max.toFixed(2))}
          className="absolute top-[34px] right-3 rounded-full bg-ink px-3 py-1.5 text-[12px] font-medium text-paper hover:bg-ink-soft"
        >
          {t.max}
        </button>
      </div>
      {children}
      <Button className="w-full" size="lg" loading={request.isPending} disabled={!value || !!error} onClick={submit}>
        {value && !error ? t.withdrawCta(rupees(amount, true)) : t.withdraw}
      </Button>
    </div>
  );
}
