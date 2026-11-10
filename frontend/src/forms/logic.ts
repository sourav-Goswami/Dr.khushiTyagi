import type { AnswerValues, FieldType, FormField, LocalizedText } from '@/types/api';
import type { Messages } from '@/i18n';

/** The same rules the API applies; checking here first means people see what's wrong without a round trip. */

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE = /^\+?[0-9 ]{10,15}$/;

export const CHOICE_TYPES: FieldType[] = ['SINGLE_CHOICE', 'MULTI_CHOICE', 'DROPDOWN'];
export const TEXT_TYPES: FieldType[] = ['SHORT_TEXT', 'LONG_TEXT', 'EMAIL', 'PHONE', 'NUMBER'];

export const isAnswerable = (f: FormField) => f.type !== 'STATEMENT';
export const textLimit = (f: FormField) => f.max ?? (f.type === 'SHORT_TEXT' ? 300 : 4000);
export const ratingScale = (f: FormField) => f.max ?? 5;

export function isEmpty(value: AnswerValues[string]) {
  if (value === undefined || value === null || value === false) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/** Whether a question shows, given the answers so far (a hidden one, or one whose condition isn't met, is skipped). */
export function isVisible(field: FormField, values: AnswerValues, fields: FormField[]): boolean {
  if (field.hidden) return false;
  const rule = field.showIf;
  if (!rule) return true;
  const source = fields.find((f) => f.id === rule.field);
  if (!source || !isVisible(source, values, fields)) return false;
  const given = values[rule.field];
  return Array.isArray(given) ? given.includes(rule.equals) : given === rule.equals;
}

/** The questions someone can answer now, in order (built-in fields of a placed form are the host's business). */
export function visibleQuestions(fields: FormField[], values: AnswerValues) {
  return fields.filter((f) => !f.system && isVisible(f, values, fields));
}

/** What's wrong with one answer, in the visitor's language, or null. */
export function checkAnswer(field: FormField, value: AnswerValues[string], t: Messages['forms']): string | null {
  if (field.type === 'STATEMENT') return null;
  if (isEmpty(value)) return field.required ? (field.type === 'CONSENT' ? t.agree : t.required) : null;
  switch (field.type) {
    case 'SHORT_TEXT':
    case 'LONG_TEXT':
      return String(value).trim().length > textLimit(field) ? t.tooLong(textLimit(field)) : null;
    case 'EMAIL':
      return EMAIL.test(String(value).trim()) ? null : t.email;
    case 'PHONE':
      return PHONE.test(String(value).trim()) ? null : t.phone;
    case 'NUMBER': {
      const n = Number(String(value).replace(/,/g, ''));
      if (!Number.isFinite(n)) return t.number;
      if (field.min !== undefined && field.min !== null && n < field.min) return t.atLeast(String(field.min));
      if (field.max !== undefined && field.max !== null && n > field.max) return t.atMost(String(field.max));
      return null;
    }
    case 'MULTI_CHOICE': {
      const count = (value as string[]).length;
      if (field.min && count < field.min) return t.pickAtLeast(field.min);
      if (field.max && count > field.max) return t.pickAtMost(field.max);
      return null;
    }
    case 'SINGLE_CHOICE':
    case 'DROPDOWN':
      return field.options?.some((o) => o.id === value) ? null : t.pickOne;
    default:
      return null;
  }
}

/** Every problem among the visible questions, keyed by question id. */
export function checkAnswers(fields: FormField[], values: AnswerValues, t: Messages['forms']) {
  const errors: Record<string, string> = {};
  for (const field of visibleQuestions(fields, values)) {
    const problem = checkAnswer(field, values[field.id], t);
    if (problem) errors[field.id] = problem;
  }
  return errors;
}

/** Only the answers to visible questions, trimmed, and numbers as numbers — what gets sent. */
export function answersToSend(fields: FormField[], values: AnswerValues): AnswerValues {
  const out: AnswerValues = {};
  for (const field of visibleQuestions(fields, values)) {
    const value = values[field.id];
    if (isEmpty(value) || field.type === 'STATEMENT') continue;
    if (field.type === 'NUMBER') out[field.id] = Number(String(value).replace(/,/g, ''));
    else if (typeof value === 'string') out[field.id] = value.trim();
    else out[field.id] = value;
  }
  return out;
}

/** How a choice question explains itself ("Choose up to 3"). */
export function choiceHint(field: FormField, t: Messages['forms']) {
  if (field.type !== 'MULTI_CHOICE') return t.chooseOne;
  if (field.min && field.max) return field.min === field.max ? t.pickAtLeast(field.min) : t.chooseBetween(field.min, field.max);
  if (field.max) return t.chooseUpTo(field.max);
  if (field.min) return t.pickAtLeast(field.min);
  return t.chooseMany;
}

/** A short random id for new questions and choices. */
export function newId(prefix = 'q') {
  return `${prefix}${Math.random().toString(36).slice(2, 8)}`;
}

export const text = (en = '', hi = ''): LocalizedText => ({ en, hi });

/** The site's own wording says "(optional)"; once an admin makes the field required, that part goes. */
export function requiredWording(wording: string, required?: boolean) {
  return required ? wording.replace(/\s*[(（](optional|वैकल्पिक)[)）]/i, '') : wording;
}

/** Map API field errors (`answers.<id>`) back to question ids. */
export function answerErrorsFrom(errors: Record<string, string> | undefined) {
  const out: Record<string, string> = {};
  Object.entries(errors ?? {}).forEach(([key, message]) => {
    if (key.startsWith('answers.')) out[key.slice(8)] = message;
  });
  return out;
}
