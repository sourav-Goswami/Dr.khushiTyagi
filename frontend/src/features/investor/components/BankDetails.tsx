import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { usePaymentOptions } from '@/api/investor';
import { rupees } from '@/lib/format';
import { useMessages } from '@/i18n';

/** Escrow account details with one-tap copy. */
export function BankDetails({ amount, reference }: { amount: number; reference: string }) {
  const { data } = usePaymentOptions();
  const bank = data?.bankTransfer;
  const t = useMessages().bank;
  const rows: [string, string | undefined][] = [
    [t.amount, rupees(amount)],
    [t.accountName, bank?.accountName],
    [t.accountNumber, bank?.accountNumber],
    [t.ifsc, bank?.ifsc],
    [t.bank, bank?.bankName],
    [t.branch, bank?.branch],
    [t.remarks, reference],
  ];
  return (
    <div className="divide-y divide-ink/[0.06] overflow-hidden rounded-2xl bg-sand/60 ring-1 ring-ink/[0.06]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-4 px-4 py-3 text-[14px]">
          <span className="text-mute">{label}</span>
          <button
            type="button"
            className="group flex items-center gap-2 font-medium text-ink"
            onClick={() => {
              if (!value) return;
              navigator.clipboard?.writeText(value.replace(/[₹,]/g, ''));
              toast.success(t.copied(label));
            }}
          >
            {value ?? '—'}
            <Copy className="size-3.5 text-mute opacity-0 transition group-hover:opacity-100" />
          </button>
        </div>
      ))}
    </div>
  );
}
