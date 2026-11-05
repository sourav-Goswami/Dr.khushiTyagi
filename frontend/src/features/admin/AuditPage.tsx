import { useState } from 'react';
import { useAudit } from '@/api/admin';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyRow, Table, Td, Th, Tr } from '@/components/ui/Table';
import { dateTime, titleCase } from '@/lib/format';

export function AuditPage() {
  const [page, setPage] = useState(0);
  const { data } = useAudit(page);
  return (
    <>
      <PageHeader
        eyebrow="Audit trail"
        title="Every privileged action"
        subtitle="Append-only log of approvals, allotments, distributions, exits and account changes."
      />
      <Table minWidth={900}>
        <thead>
          <tr>
            <Th>When</Th>
            <Th>Who</Th>
            <Th>Action</Th>
            <Th>Entity</Th>
            <Th>Detail</Th>
          </tr>
        </thead>
        <tbody>
          {data?.content.map((e) => (
            <Tr key={e.id}>
              <Td className="whitespace-nowrap text-mute">{dateTime(e.createdAt)}</Td>
              <Td>{e.actorEmail}</Td>
              <Td className="font-medium">{titleCase(e.action)}</Td>
              <Td className="text-mute">{e.entityType}</Td>
              <Td className="max-w-md truncate text-mute">{e.detail}</Td>
            </Tr>
          ))}
          {data?.content.length === 0 && <EmptyRow colSpan={5}>Nothing logged yet.</EmptyRow>}
        </tbody>
      </Table>
      {data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-[13px] text-mute">
          Page {data.page + 1} of {data.totalPages}
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button size="sm" variant="outline" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </>
  );
}
