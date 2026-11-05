import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowDownLeft, ArrowUpRight, ScrollText } from 'lucide-react';
import { useActivity } from '@/api/investor';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { dateTime, monthYear, rupees } from '@/lib/format';
import { useMessages } from '@/i18n';
import { cn } from '@/lib/cn';
import type { ActivityItem } from '@/types/api';
import { usePropertyNames } from '@/site/propertyNames';

export function ActivityPage() {
  const { data, isLoading } = useActivity();
  const m = useMessages();
  const t = m.activity;
  const tp = usePropertyNames();
  const groups = (data ?? []).reduce<Record<string, ActivityItem[]>>((acc, item) => {
    (acc[monthYear(item.at)] ??= []).push(item);
    return acc;
  }, {});

  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      {isLoading && <Skeleton className="h-96" />}
      {data?.length === 0 && <EmptyState icon={<ScrollText className="size-6" />} title={t.emptyTitle} body={t.emptyBody} />}
      <div className="space-y-8">
        {Object.entries(groups).map(([month, items]) => (
          <div key={month}>
            <div className="eyebrow mb-3 text-mute">{month}</div>
            <Card className="divide-y divide-ink/[0.05] px-2">
              {items.map((a, i) => (
                <motion.div
                  key={a.id ?? a.at}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i, 10) * 0.03 }}
                  className="flex items-center gap-4 px-4 py-4"
                >
                  <div
                    className={cn('grid size-11 shrink-0 place-items-center rounded-2xl', a.direction === 'IN' ? 'bg-sage text-moss' : 'bg-sand text-umber')}
                  >
                    {a.direction === 'IN' ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-ink">{m.activityType[a.type]}</div>
                    <div className="truncate text-[13px] text-mute">
                      {a.type === 'DAILY_EARNINGS' ? (
                        <>
                          {t.earnings} · {a.propertyCount ? t.dailyDetail(a.propertyCount) : null}
                        </>
                      ) : a.propertySlug ? (
                        <>
                          <Link to={`/properties/${a.propertySlug}`} className="hover:text-ink">
                            {tp(a.propertySlug, a.propertyName ?? '')}
                          </Link>{' '}
                          · {a.detail}
                        </>
                      ) : (
                        a.detail
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={cn('font-display text-lg', a.direction === 'IN' ? 'text-moss' : 'text-ink')}>
                      {a.direction === 'IN' ? '+' : '−'}
                      {rupees(a.amount)}
                    </div>
                    <div className="flex items-center justify-end gap-2 text-[11.5px] text-mute">
                      {dateTime(a.at)} <StatusBadge status={a.status} />
                    </div>
                  </div>
                </motion.div>
              ))}
            </Card>
          </div>
        ))}
      </div>
    </>
  );
}
