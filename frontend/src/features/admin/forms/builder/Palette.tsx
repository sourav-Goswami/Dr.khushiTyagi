import { motion } from 'motion/react';
import { Contact } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { FieldType } from '@/types/api';
import { FIELD_KINDS } from '../fieldTypes';

const GROUPS = ['Text', 'Choice', 'Feedback', 'Layout'] as const;

/** Every kind of question, one click away. */
export function Palette({ onAdd, onContact, showContact }: { onAdd: (type: FieldType) => void; onContact: () => void; showContact: boolean }) {
  return (
    <div className="rounded-[26px] border border-ink/[0.07] bg-paper p-4">
      <div className="text-[12px] font-medium tracking-wide text-umber/80 uppercase">Add a question</div>
      <div className="mt-3 space-y-4">
        {GROUPS.map((group) => (
          <div key={group}>
            <div className="mb-1.5 text-[11px] text-mute">{group}</div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 @3xl:grid-cols-1">
              {FIELD_KINDS.filter((k) => k.group === group).map((k, i) => (
                <motion.button
                  key={k.type}
                  type="button"
                  title={k.hint}
                  onClick={() => onAdd(k.type)}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.95 }}
                  className="group flex items-center gap-2 rounded-xl border border-transparent px-1.5 py-1.5 text-left text-[12.5px] text-umber transition-colors hover:border-ink/10 hover:bg-cream"
                >
                  <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg transition-transform group-hover:-rotate-6', k.tint)}>
                    <k.icon className="size-[15px]" />
                  </span>
                  <span className="min-w-0 truncate">{k.name}</span>
                </motion.button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {showContact && (
        <motion.button
          type="button"
          onClick={onContact}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          className="mt-4 flex w-full items-center gap-2.5 rounded-2xl bg-ink p-3 text-left text-paper"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brass/25 text-brass-light">
            <Contact className="size-4" />
          </span>
          <span>
            <span className="block text-[13px] font-medium">Contact details</span>
            <span className="block text-[11.5px] text-paper/55">Name, email & phone — ready for Leads</span>
          </span>
        </motion.button>
      )}
    </div>
  );
}
