import type { z } from 'zod';
import { usePlacedForm } from '@/api/public';
import type { Messages } from '@/i18n';
import type { AnswerValues, FormField, FormPlacement } from '@/types/api';
import { checkAnswers } from './logic';

/** What each placed form looks like before Admin → Forms has been touched: the site's own fields, nothing else. */
const DEFAULTS: Record<FormPlacement, FormField[]> = {
  CALLBACK: [
    { id: 'name', type: 'SHORT_TEXT', system: 'name', required: true },
    { id: 'email', type: 'EMAIL', system: 'email', required: true },
    { id: 'phone', type: 'PHONE', system: 'phone' },
    { id: 'message', type: 'LONG_TEXT', system: 'message' },
  ],
  SIGNUP: [
    { id: 'fullName', type: 'SHORT_TEXT', system: 'fullName', required: true },
    { id: 'email', type: 'EMAIL', system: 'email', required: true },
    { id: 'phone', type: 'PHONE', system: 'phone' },
    { id: 'password', type: 'SHORT_TEXT', system: 'password', required: true },
  ],
};

/**
 * The questions of a placed form, in the admin's order. Until the design loads (or if it can't), the built-in
 * fields alone are used, so the form never waits on it and looks exactly as it always has.
 */
export function usePlacedFields(placement: FormPlacement) {
  const { data } = usePlacedForm(placement);
  return data?.content.fields ?? DEFAULTS[placement];
}

/**
 * Adds a placed form's rules to the host's own checks: built-in fields the admin made required, and every extra
 * question. Errors land on the built-in field's name, or on `answers.<id>`.
 */
export function withPlacedRules<T extends z.ZodType<Record<string, unknown>>>(schema: T, fields: FormField[], t: Messages['forms']) {
  return schema.superRefine((values, ctx) => {
    for (const field of fields) {
      if (!field.system || field.hidden || !field.required) continue;
      const value = values[field.system];
      if (typeof value !== 'string' || value.trim() === '') ctx.addIssue({ code: 'custom', path: [field.system], message: t.required });
    }
    const answers = (values.answers ?? {}) as AnswerValues;
    Object.entries(checkAnswers(fields, answers, t)).forEach(([id, message]) => ctx.addIssue({ code: 'custom', path: ['answers', id], message }));
  });
}
