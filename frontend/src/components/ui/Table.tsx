import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { Card } from './Card';

export function Table({ children, minWidth = 760, className }: { children: ReactNode; minWidth?: number; className?: string }) {
  return (
    <Card className={cn('overflow-x-auto', className)}>
      <table className="w-full text-[14px]" style={{ minWidth }}>
        {children}
      </table>
    </Card>
  );
}

export function Th({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn('border-b border-ink/[0.06] px-5 py-4 text-left text-[12px] font-medium text-mute', className)} {...props} />;
}

export function Td({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-5 py-4 align-middle', className)} {...props} />;
}

export function Tr({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('border-b border-ink/[0.04] transition-colors last:border-0 hover:bg-sand/40', className)} {...props} />;
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-5 py-14 text-center text-mute">
        {children}
      </td>
    </tr>
  );
}
