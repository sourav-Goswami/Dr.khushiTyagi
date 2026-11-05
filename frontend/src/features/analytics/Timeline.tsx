import { motion } from 'motion/react';
import { Calculator, Eye, MousePointerClick, Send, UserPlus, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { AnalyticsEvent, AnalyticsEventType } from '@/types/api';
import { duration, EVENT_LABEL, pageLabel } from './labels';
import { Empty } from './parts';

const ICON: Record<AnalyticsEventType, LucideIcon> = {
  PAGE_VIEW: Eye,
  CALCULATOR_USED: Calculator,
  INVEST_START: MousePointerClick,
  LEAD_SUBMITTED: Send,
  SIGN_UP: UserPlus,
};

const time = (at: string) => new Date(at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
const day = (at: string) => new Date(at).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** Activity as a vertical journey, grouped by day in the order given; actions that signal intent are highlighted. */
export function Timeline({ events }: { events: AnalyticsEvent[] }) {
  if (!events.length) return <Empty>No activity in this period.</Empty>;
  const groups = events.reduce<{ day: string; events: AnalyticsEvent[] }[]>((all, e) => {
    const label = day(e.at);
    const last = all.at(-1);
    if (last?.day === label) last.events.push(e);
    else all.push({ day: label, events: [e] });
    return all;
  }, []);

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.day}>
          <div className="eyebrow mb-3 text-brass-deep">{group.day}</div>
          <ol className="relative space-y-1 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px before:bg-ink/10">
            {group.events.map((e, i) => {
              const Icon = ICON[e.type] ?? Eye;
              const intent = e.type !== 'PAGE_VIEW';
              return (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i, 15) * 0.025 }}
                  className="relative flex gap-3 rounded-xl py-1.5 pr-2"
                >
                  <span
                    className={cn(
                      'relative z-10 grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-paper',
                      intent ? 'bg-gradient-to-br from-brass-light to-terra text-ink' : 'bg-sand text-brass-deep',
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1 pt-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 text-[13.5px]">
                      <span className={cn('text-ink', intent && 'font-medium')}>
                        {e.type === 'PAGE_VIEW' ? pageLabel(e.path, e.propertyName) : EVENT_LABEL[e.type]}
                      </span>
                      {e.type !== 'PAGE_VIEW' && e.propertyName && <span className="text-[12.5px] text-mute">· {e.propertyName}</span>}
                    </div>
                    <div className="text-[11.5px] text-mute">
                      {time(e.at)}
                      {e.durationMs ? ` · ${duration(e.durationMs / 1000)} on page` : ''}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
