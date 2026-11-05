import { useDeferredValue, useState } from 'react';
import { Mail, Phone, Search } from 'lucide-react';
import { useInvestors } from '@/api/manage';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Field';
import { EmptyRow, Table, Td, Th, Tr } from '@/components/ui/Table';
import { compactRupees, relativeTime, titleCase } from '@/lib/format';
import type { InvestmentBudget } from '@/types/api';

const BUDGET: Record<InvestmentBudget, string> = {
  BELOW_10L: 'Below ₹10 L',
  FROM_10L_TO_20L: '₹10 – 20 L',
  FROM_20L_TO_30L: '₹20 – 30 L',
  FROM_30L_TO_40L: '₹30 – 40 L',
  FROM_40L_TO_50L: '₹40 – 50 L',
  ABOVE_50L: 'Above ₹50 L',
};

/** Everyone who signed up, what they told us at onboarding, and what they hold — the desk's call list. */
export function InvestorsPage() {
  const [query, setQuery] = useState('');
  const { data } = useInvestors(useDeferredValue(query.trim()));

  return (
    <>
      <PageHeader
        eyebrow="Investment desk"
        title="Investors"
        subtitle="Newest first. Call new investors to welcome them and match them to offerings that fit their budget and cities."
        actions={
          <Input
            placeholder="Search name or email"
            leading={<Search className="size-4" />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-72"
          />
        }
      />
      <Table minWidth={1080}>
        <thead>
          <tr>
            <Th>Investor</Th>
            <Th>Profile</Th>
            <Th>Looking to invest</Th>
            <Th>Cities</Th>
            <Th>Invested before in</Th>
            <Th>Invested with us</Th>
          </tr>
        </thead>
        <tbody>
          {data?.content.map((r) => (
            <Tr key={r.userId}>
              <Td>
                <div className="font-medium">{r.fullName}</div>
                <div className="mt-0.5 flex flex-col gap-0.5 text-[12px] text-mute">
                  <a href={`mailto:${r.email}`} className="inline-flex items-center gap-1.5 hover:text-ink">
                    <Mail className="size-3" />
                    {r.email}
                  </a>
                  {r.phone && (
                    <a href={`tel:${r.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-ink">
                      <Phone className="size-3" />
                      {r.phone}
                    </a>
                  )}
                </div>
              </Td>
              <Td>
                {r.onboarded ? (
                  <>
                    <Badge tone="success" dot>
                      Onboarded
                    </Badge>
                    <div className="mt-1 text-[11.5px] text-mute">
                      {r.residenceStatus === 'NRI' ? 'NRI / OCI' : (r.indianState ?? 'Indian resident')} · {relativeTime(r.onboardedAt!)}
                    </div>
                  </>
                ) : (
                  <>
                    <Badge tone="warning" dot>
                      Not finished
                    </Badge>
                    <div className="mt-1 text-[11.5px] text-mute">Joined {relativeTime(r.joinedAt)}</div>
                  </>
                )}
              </Td>
              <Td className="font-medium">
                {r.investmentBudget ? BUDGET[r.investmentBudget] : r.onboarded ? <span className="text-[12.5px] font-normal text-mute">Asked again</span> : '—'}
              </Td>
              <Td className="text-[13px]">{r.preferredCities.join(', ') || '—'}</Td>
              <Td className="text-[13px] text-umber">
                {r.previousInvestments
                  .map((p) => (p === 'OTHER' && r.previousInvestmentsOther ? `Other: ${r.previousInvestmentsOther}` : titleCase(p)))
                  .join(', ') || '—'}
              </Td>
              <Td className="font-display text-[16px]">{r.invested > 0 ? compactRupees(r.invested) : '—'}</Td>
            </Tr>
          ))}
          {data?.content.length === 0 && <EmptyRow colSpan={6}>No investors match.</EmptyRow>}
        </tbody>
      </Table>
    </>
  );
}
