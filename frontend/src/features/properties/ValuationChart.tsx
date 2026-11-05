import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { compactRupees, date, rupees } from '@/lib/format';
import type { PropertyDetail } from '@/types/api';
import { useMessages } from '@/i18n';
import { mix } from '@/site/theme';
import { usePalette } from '@/site/useTheme';

export function ValuationChart({ valuations, assetValue }: { valuations: PropertyDetail['valuations']; assetValue: number }) {
  const t = useMessages().detail;
  const c = usePalette();
  const data = [{ valuedOn: t.acquired, valuation: assetValue }, ...valuations.map((v) => ({ valuedOn: date(v.valuedOn), valuation: v.valuation }))];
  const min = Math.min(...data.map((d) => d.valuation));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="valuationFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.brass} stopOpacity={0.4} />
            <stop offset="100%" stopColor={c.brass} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="valuedOn" tickLine={false} axisLine={false} fontSize={11} stroke={c.mute} />
        <YAxis
          domain={[min * 0.97, 'auto']}
          tickLine={false}
          axisLine={false}
          fontSize={11}
          stroke={c.mute}
          width={70}
          tickFormatter={(v: number) => compactRupees(v)}
        />
        <Tooltip
          contentStyle={{ borderRadius: 16, border: `1px solid ${mix(c.paper, c.ink, 0.1)}`, background: c.paper, color: c.ink }}
          formatter={(v) => [rupees(Number(v)), t.valuation]}
        />
        <Area type="monotone" dataKey="valuation" stroke={c['brass-deep']} strokeWidth={2.5} fill="url(#valuationFill)" dot={{ r: 3, fill: c['brass-deep'] }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
