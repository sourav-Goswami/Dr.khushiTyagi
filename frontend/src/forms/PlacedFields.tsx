import { Fragment, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AnswerValues, FormField } from '@/types/api';
import { isVisible } from './logic';
import { Question, type Skin } from './Question';

interface PlacedFieldsProps {
  fields: FormField[];
  skin: Extract<Skin, 'dark' | 'light'>;
  answers: AnswerValues;
  onAnswers: (answers: AnswerValues) => void;
  errors: Partial<Record<string, { message?: string }>> | undefined;
  /** The host's own input for a built-in field; not called for a field the admin hid. */
  renderSystem: (key: string, field: FormField) => ReactNode;
}

/** Lays out a placed form: the host's built-in inputs and the admin's extra questions, in the admin's order. */
export function PlacedFields({ fields, skin, answers, onAnswers, errors, renderSystem }: PlacedFieldsProps) {
  return (
    <AnimatePresence initial={false}>
      {fields.map((field) => {
        if (field.system) return field.hidden ? null : <Fragment key={field.id}>{renderSystem(field.system, field)}</Fragment>;
        if (!isVisible(field, answers, fields)) return null;
        return (
          <motion.div
            key={field.id}
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-visible"
          >
            <Question
              field={field}
              skin={skin}
              value={answers[field.id]}
              onChange={(value) => onAnswers({ ...answers, [field.id]: value })}
              error={errors?.[field.id]?.message}
            />
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}
