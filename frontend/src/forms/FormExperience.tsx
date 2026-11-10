import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight, ArrowUp, Check, Clock, CornerDownLeft, Lock, Send } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { toProblem } from '@/lib/http';
import { useLocalized, useMessages } from '@/i18n';
import type { AnswerValues, FormContent, FormField, FormStatus } from '@/types/api';
import { startStage } from '@/festivals/effects';
import { answerErrorsFrom, answersToSend, checkAnswer, checkAnswers, isAnswerable, isEmpty, visibleQuestions } from './logic';
import { Question } from './Question';
import { themeOf, themeStyle } from './themes';

interface FormExperienceProps {
  content: FormContent;
  status: FormStatus;
  /** Sends the answers; throw to show the API's complaints next to the questions. */
  onSubmit: (answers: AnswerValues, website: string) => Promise<void>;
  /** Inside the admin's preview frame: fills its box instead of the window. */
  embedded?: boolean;
}

/** A shared form, as the person answering it sees it: on one page, or one question at a time. */
export function FormExperience({ content, status, onSubmit, embedded }: FormExperienceProps) {
  const [done, setDone] = useState(false);
  const style = themeStyle(content.settings.theme);
  if (status === 'CLOSED') return <ClosedNote embedded={embedded} style={style} />;
  const layout = content.settings.layout ?? 'classic';
  return (
    <div style={style} className={cn('@container relative', embedded ? 'h-full' : 'min-h-[calc(100dvh-72px)]')}>
      <AnimatePresence mode="wait">
        {done ? (
          <Success key="done" content={content} embedded={embedded} onAgain={() => setDone(false)} />
        ) : layout === 'conversational' ? (
          <Conversation key="talk" content={content} onSubmit={onSubmit} onDone={() => setDone(true)} embedded={embedded} />
        ) : (
          <Classic key="page" content={content} onSubmit={onSubmit} onDone={() => setDone(true)} embedded={embedded} />
        )}
      </AnimatePresence>
    </div>
  );
}

const minutesFor = (fields: FormField[]) => Math.max(1, Math.round(fields.filter(isAnswerable).length * 0.3));

function useSubmit(content: FormContent, values: AnswerValues, onSubmit: FormExperienceProps['onSubmit'], onDone: () => void) {
  const t = useMessages().forms;
  const [sending, setSending] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const honeypotRef = useRef('');
  const send = async () => {
    setSending(true);
    try {
      await onSubmit(answersToSend(content.fields, values), honeypotRef.current);
      onDone();
    } catch (error) {
      const problem = toProblem(error);
      const errors = answerErrorsFrom(problem.errors);
      setServerErrors(errors);
      toast.error(Object.keys(errors).length ? t.fixErrors : problem.detail);
      return errors;
    } finally {
      setSending(false);
    }
    return {};
  };
  return { sending, serverErrors, setServerErrors, send, honeypotRef };
}

/** Bots fill every box they find; people never see this one. */
function Honeypot({ valueRef }: { valueRef: React.RefObject<string> }) {
  return (
    <input
      type="text"
      name="website"
      tabIndex={-1}
      autoComplete="off"
      aria-hidden
      className="pointer-events-none absolute -left-[9999px] size-px opacity-0"
      onChange={(e) => {
        valueRef.current = e.target.value;
      }}
    />
  );
}

// ---------------------------------------------------------------- one page

function Classic({
  content,
  onSubmit,
  onDone,
  embedded,
}: {
  content: FormContent;
  onSubmit: FormExperienceProps['onSubmit'];
  onDone: () => void;
  embedded?: boolean;
}) {
  const tx = useLocalized();
  const t = useMessages().forms;
  const [values, setValues] = useState<AnswerValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { sending, serverErrors, setServerErrors, send, honeypotRef } = useSubmit(content, values, onSubmit, onDone);
  const rootRef = useRef<HTMLDivElement>(null);
  const shown = visibleQuestions(content.fields, values);
  const answerable = shown.filter(isAnswerable);
  const answered = answerable.filter((f) => !isEmpty(values[f.id])).length;
  const progress = answerable.length ? answered / answerable.length : 0;
  const numbers = new Map(answerable.map((f, i) => [f.id, i + 1]));

  const submit = async () => {
    const problems = checkAnswers(content.fields, values, t);
    setErrors(problems);
    setServerErrors({});
    const first = Object.keys(problems)[0];
    if (first) {
      toast.error(t.fixErrors);
      rootRef.current?.querySelector(`[data-question="${first}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const failed = await send();
    const firstFailed = Object.keys(failed)[0];
    if (firstFailed) rootRef.current?.querySelector(`[data-question="${firstFailed}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <motion.div
      ref={rootRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -12 }}
      className={cn('relative', embedded && 'min-h-full')}
    >
      <Backdrop />
      <div className={cn('fixed inset-x-0 top-0 z-30 h-1 bg-ink/5', embedded && 'absolute')}>
        <motion.div className="h-full origin-left bg-[var(--fa)]" animate={{ scaleX: progress }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
      </div>
      <div className={cn('relative mx-auto max-w-2xl px-5 pb-20', embedded ? 'pt-10' : 'pt-12 @3xl:pt-20')}>
        <motion.header initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-mute">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-paper/70 px-3 py-1 backdrop-blur">
              <Clock className="size-3.5 text-[var(--fa)]" /> {t.takesAbout(minutesFor(content.fields))}
            </span>
          </div>
          <h1 className="mt-5 font-display text-[clamp(34px,6cqw,56px)] leading-[1.02] tracking-[-0.02em] text-ink">{tx(content.title)}</h1>
          {tx(content.description) && <p className="mt-4 max-w-xl text-[16px] leading-relaxed whitespace-pre-line text-umber/80">{tx(content.description)}</p>}
        </motion.header>

        <motion.form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative mt-10 rounded-[32px] border border-ink/[0.07] bg-paper/90 p-6 shadow-[0_40px_80px_-50px_color-mix(in_srgb,var(--fa)_55%,transparent)] backdrop-blur-xl @3xl:p-9"
        >
          <Honeypot valueRef={honeypotRef} />
          <div className="space-y-9">
            <AnimatePresence initial={false}>
              {shown.map((field) => {
                return (
                  <motion.div
                    key={field.id}
                    layout="position"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Question
                      field={field}
                      skin="page"
                      number={numbers.get(field.id)}
                      value={values[field.id]}
                      error={errors[field.id] ?? serverErrors[field.id]}
                      onChange={(value) => {
                        setValues((v) => ({ ...v, [field.id]: value }));
                        if (errors[field.id]) setErrors(({ [field.id]: _, ...rest }) => rest);
                      }}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
          <div className="mt-10 flex flex-col-reverse items-stretch gap-4 border-t border-ink/[0.07] pt-6 @xl:flex-row @xl:items-center @xl:justify-between">
            <span className="flex items-center gap-2 text-[12.5px] text-mute">
              <Lock className="size-3.5" /> {t.secure}
            </span>
            <SubmitButton sending={sending} label={tx(content.settings.submitLabel) || t.submit} />
          </div>
        </motion.form>
      </div>
    </motion.div>
  );
}

function SubmitButton({ sending, label, onClick }: { sending: boolean; label: string; onClick?: () => void }) {
  return (
    <motion.button
      type={onClick ? 'button' : 'submit'}
      onClick={onClick}
      disabled={sending}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      className="group relative inline-flex h-[52px] items-center justify-center gap-2 overflow-hidden rounded-full bg-[var(--fa)] px-7 text-[15px] font-medium text-paper shadow-[0_18px_40px_-16px_var(--fa)] disabled:opacity-70"
    >
      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      {sending ? <span className="size-4 animate-spin rounded-full border-2 border-paper/40 border-t-paper" /> : <Send className="size-4" />}
      <span className="relative">{label}</span>
    </motion.button>
  );
}

function Backdrop() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute -top-40 -right-32 size-[520px] rounded-full bg-[var(--fg)] opacity-35 blur-[90px]"
        animate={reduce ? undefined : { x: [0, -40, 0], y: [0, 30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-[40%] -left-40 size-[420px] rounded-full bg-[var(--fs)] opacity-70 blur-[80px]"
        animate={reduce ? undefined : { x: [0, 50, 0], y: [0, -30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}

// ---------------------------------------------------------------- one at a time

function Conversation({
  content,
  onSubmit,
  onDone,
  embedded,
}: {
  content: FormContent;
  onSubmit: FormExperienceProps['onSubmit'];
  onDone: () => void;
  embedded?: boolean;
}) {
  const tx = useLocalized();
  const t = useMessages().forms;
  const [values, setValues] = useState<AnswerValues>({});
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const { sending, serverErrors, send, honeypotRef } = useSubmit(content, values, onSubmit, onDone);
  const rootRef = useRef<HTMLDivElement>(null);
  const advanceTimer = useRef<number>(undefined);

  const steps = visibleQuestions(content.fields, values);
  const index = currentId === null ? -1 : steps.findIndex((f) => f.id === currentId);
  const field = index >= 0 ? steps[index] : null;
  const last = index === steps.length - 1;
  const progress = steps.length ? Math.max(0, index) / steps.length : 0;

  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);
  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, [currentId]);

  const go = (to: number) => {
    window.clearTimeout(advanceTimer.current);
    setDirection(to > index ? 1 : -1);
    setError(null);
    setCurrentId(to < 0 ? null : (steps[Math.min(to, steps.length - 1)]?.id ?? null));
  };

  const next = async (given: AnswerValues = values) => {
    if (!field) return go(0);
    const problem = checkAnswer(field, given[field.id], t);
    if (problem) {
      setError(problem);
      setShake((n) => n + 1);
      return;
    }
    // Work from the answers just given: they may have revealed or hidden what comes next.
    const list = visibleQuestions(content.fields, given);
    const at = list.findIndex((f) => f.id === field.id);
    if (at < list.length - 1) {
      window.clearTimeout(advanceTimer.current);
      setDirection(1);
      setError(null);
      setCurrentId(list[at + 1].id);
      return;
    }
    const all = checkAnswers(content.fields, given, t);
    const first = Object.keys(all)[0];
    if (first) {
      setDirection(-1);
      setCurrentId(first);
      setError(all[first]);
      return;
    }
    const failed = await send();
    const firstFailed = Object.keys(failed)[0];
    if (firstFailed) {
      setDirection(-1);
      setCurrentId(firstFailed);
      setError(failed[firstFailed]);
    }
  };

  const answer = (value: AnswerValues[string]) => {
    if (!field) return;
    const updated = { ...values, [field.id]: value };
    setValues(updated);
    setError(null);
    // A single pick moves on by itself, like turning a page.
    if (['SINGLE_CHOICE', 'YES_NO', 'RATING', 'DROPDOWN'].includes(field.type) && value !== undefined) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = window.setTimeout(() => void next(updated), 420);
    }
  };

  const onKeyDown = (e: globalThis.KeyboardEvent) => {
    const typing = (e.target as HTMLElement).closest('input, textarea, select');
    if (e.key === 'Enter' && !typing && !(e.target as HTMLElement).closest('button')) {
      e.preventDefault();
      void next();
      return;
    }
    if (typing || !field || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toUpperCase();
    const button = rootRef.current?.querySelector<HTMLButtonElement>(`[data-step] [data-key="${key}"]`);
    if (button) {
      e.preventDefault();
      button.click();
    }
  };

  // Listen on the page: after a click, focus may sit on the page itself rather than inside the form.
  // Keys typed elsewhere (say, the admin's builder around a preview) are left alone.
  useEffect(() => {
    const listener = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target !== document.body && !rootRef.current?.contains(target)) return;
      onKeyDown(e);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  });

  return (
    <motion.div
      ref={rootRef}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -12 }}
      className={cn('relative flex flex-col overflow-hidden outline-none', embedded ? 'h-full' : 'min-h-[calc(100dvh-72px)]')}
    >
      <Backdrop />
      <Honeypot valueRef={honeypotRef} />
      <div className="absolute inset-x-0 top-0 z-10 h-1 bg-ink/5">
        <motion.div className="h-full origin-left bg-[var(--fa)]" animate={{ scaleX: progress }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
      </div>

      <div className="relative flex flex-1 items-center px-6 py-16 @3xl:px-16">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentId ?? 'welcome'}
            data-step
            custom={direction}
            variants={{
              enter: (d: number) => ({ opacity: 0, y: d * 60 }),
              center: { opacity: 1, y: 0 },
              exit: (d: number) => ({ opacity: 0, y: d * -60 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto w-full max-w-2xl"
          >
            {field ? (
              <motion.div key={shake} animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : undefined} transition={{ duration: 0.4 }}>
                <Question
                  field={field}
                  skin="stage"
                  number={isAnswerable(field) ? steps.slice(0, index + 1).filter(isAnswerable).length : undefined}
                  value={values[field.id]}
                  onChange={answer}
                  error={error ?? serverErrors[field.id] ?? undefined}
                  autoFocus
                  onEnter={() => void next()}
                />
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  {last ? (
                    <SubmitButton sending={sending} label={tx(content.settings.submitLabel) || t.submit} onClick={() => void next()} />
                  ) : (
                    <motion.button
                      type="button"
                      onClick={() => void next()}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--fa)] px-6 text-[15px] font-medium text-paper shadow-[0_14px_30px_-14px_var(--fa)]"
                    >
                      {field.type === 'STATEMENT' ? t.next : t.ok} <Check className="size-4" />
                    </motion.button>
                  )}
                  <span className="hidden items-center gap-1.5 text-[12.5px] text-mute @xl:flex">
                    <CornerDownLeft className="size-3.5" /> {field.type === 'LONG_TEXT' ? t.shiftEnter : t.pressEnter}
                  </span>
                </div>
              </motion.div>
            ) : (
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-paper/70 px-3 py-1 text-[12.5px] text-mute backdrop-blur">
                  <Clock className="size-3.5 text-[var(--fa)]" /> {t.takesAbout(minutesFor(content.fields))}
                </div>
                <h1 className="mt-6 font-display text-[clamp(38px,6.4cqw,68px)] leading-[1] tracking-[-0.025em] text-ink">{tx(content.title)}</h1>
                {tx(content.description) && (
                  <p className="mt-5 max-w-xl text-[17px] leading-relaxed whitespace-pre-line text-umber/80">{tx(content.description)}</p>
                )}
                <div className="mt-10 flex items-center gap-4">
                  <motion.button
                    type="button"
                    autoFocus
                    onClick={() => go(0)}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    className="group inline-flex h-14 items-center gap-2.5 rounded-full bg-[var(--fa)] px-8 text-[16px] font-medium text-paper shadow-[0_18px_40px_-16px_var(--fa)]"
                  >
                    {t.start} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </motion.button>
                  <span className="hidden items-center gap-1.5 text-[12.5px] text-mute @xl:flex">
                    <CornerDownLeft className="size-3.5" /> {t.pressEnter}
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {field && (
        <div className="absolute right-5 bottom-5 z-10 flex items-center gap-3">
          <span className="text-[12.5px] text-mute tabular-nums">{t.progress(index + 1, steps.length)}</span>
          <div className="flex overflow-hidden rounded-full bg-[var(--fa)] text-paper shadow-lg">
            <button type="button" aria-label={t.back} onClick={() => go(index - 1)} className="grid size-10 place-items-center transition hover:bg-black/15">
              <ArrowUp className="size-4" />
            </button>
            <span className="w-px bg-paper/25" />
            <button
              type="button"
              aria-label={t.next}
              onClick={() => void next()}
              disabled={last}
              className="grid size-10 place-items-center transition hover:bg-black/15 disabled:opacity-40"
            >
              <ArrowDown className="size-4" />
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ---------------------------------------------------------------- after sending

function Success({ content, embedded, onAgain }: { content: FormContent; embedded?: boolean; onAgain: () => void }) {
  const tx = useLocalized();
  const t = useMessages().forms;
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const theme = themeOf(content.settings.theme);
  const colours = useMemo(() => [theme.accent, theme.glow, theme.soft, '#d9bf8c', '#faf7f1'], [theme]);

  useEffect(() => {
    if (reduce || !canvas.current) return;
    const stage = startStage(canvas.current, ['confetti'], colours, 1.4);
    const timer = window.setTimeout(() => stage.stop(), 4200);
    return () => {
      window.clearTimeout(timer);
      stage.stop();
    };
  }, [colours, reduce]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={cn('relative grid place-items-center overflow-hidden px-6 text-center', embedded ? 'h-full' : 'min-h-[calc(100dvh-72px)]')}
    >
      <Backdrop />
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 size-full" aria-hidden />
      <div className="relative max-w-lg">
        <motion.div
          initial={{ scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }}
          className="relative mx-auto grid size-24 place-items-center rounded-full bg-[var(--fa)] text-paper shadow-[0_24px_60px_-20px_var(--fa)]"
        >
          <motion.span
            className="absolute inset-0 rounded-full border-2 border-[var(--fa)]"
            initial={{ scale: 1, opacity: 0.8 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 1.4, repeat: 2, ease: 'easeOut' }}
          />
          <svg viewBox="0 0 24 24" className="size-11">
            <motion.path
              d="M5 12.5l4.5 4.5L19 7.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.35, duration: 0.5 }}
            />
          </svg>
        </motion.div>
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.6 }}
          className="mt-8 font-display text-[clamp(32px,5cqw,48px)] leading-[1.05] text-ink"
        >
          {tx(content.settings.successTitle) || t.successTitle}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="mt-4 text-[16px] leading-relaxed whitespace-pre-line text-umber/80"
        >
          {tx(content.settings.successMessage) || t.successMessage}
        </motion.p>
        {embedded && (
          <button
            type="button"
            onClick={onAgain}
            className="mt-8 text-[13px] text-mute underline decoration-[var(--fa)] decoration-2 underline-offset-4 hover:text-ink"
          >
            Show the form again
          </button>
        )}
      </div>
    </motion.div>
  );
}

function ClosedNote({ embedded, style }: { embedded?: boolean; style: React.CSSProperties }) {
  const t = useMessages().forms;
  return (
    <div
      style={style}
      className={cn('@container relative grid place-items-center overflow-hidden px-6 text-center', embedded ? 'h-full' : 'min-h-[calc(100dvh-72px)]')}
    >
      <Backdrop />
      <div className="relative max-w-md">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-[var(--fs)] text-[var(--fa)]">
          <Lock className="size-6" />
        </div>
        <h1 className="mt-6 font-display text-4xl text-ink">{t.closedTitle}</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-mute">{t.closedBody}</p>
      </div>
    </div>
  );
}
