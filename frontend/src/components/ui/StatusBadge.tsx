import { Badge, type Tone } from './Badge';
import { titleCase } from '@/lib/format';
import { useMessages } from '@/i18n';

const toneByStatus: Record<string, Tone> = {
  OPEN: 'success',
  COMING_SOON: 'brass',
  FULLY_FUNDED: 'ink',
  EXITED: 'neutral',
  DRAFT: 'neutral',
  PENDING_PAYMENT: 'warning',
  PAYMENT_SUBMITTED: 'info',
  CONFIRMED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  EXPIRED: 'neutral',
  PENDING: 'warning',
  VERIFIED: 'success',
  NOT_STARTED: 'neutral',
  PAID: 'success',
  DECLARED: 'warning',
  ACTIVE: 'success',
  FILLED: 'ink',
  DISABLED: 'danger',
  PENDING_SETTLEMENT: 'warning',
  SETTLED: 'success',
  NEW: 'brass',
  CONTACTED: 'info',
  CLOSED: 'neutral',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const labels: Record<string, string> = useMessages().status;
  return (
    <Badge tone={toneByStatus[status] ?? 'neutral'} dot className={className}>
      {labels[status] ?? titleCase(status)}
    </Badge>
  );
}
