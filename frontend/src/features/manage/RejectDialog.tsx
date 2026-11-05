import { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Field';

/** Asks for the reason the investor will see when something is rejected. */
export function RejectDialog({
  open,
  title,
  onClose,
  onConfirm,
  loading,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  loading?: boolean;
}) {
  const [reason, setReason] = useState('');
  return (
    <Dialog open={open} onClose={onClose} title={title} description="The investor sees this message, so keep it clear and actionable.">
      <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Funds not received in escrow within 48 hours" />
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          disabled={reason.trim().length < 5}
          loading={loading}
          onClick={() => {
            onConfirm(reason.trim());
            setReason('');
          }}
        >
          Reject
        </Button>
      </div>
    </Dialog>
  );
}
