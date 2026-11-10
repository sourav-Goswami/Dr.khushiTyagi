import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { AnimatePresence, motion, Reorder } from 'motion/react';
import { ArrowLeft, ExternalLink, Link2, Lock, RotateCcw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminForm, useSaveForm } from '@/api/admin';
import { Button } from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import { toProblem } from '@/lib/http';
import type { AdminForm, FieldType, FormField } from '@/types/api';
import { CHOICE_TYPES, isAnswerable, newId, text } from '@/forms/logic';
import { themeOf } from '@/forms/themes';
import { makeField, PLACEMENTS } from './fieldTypes';
import { StatusPill } from './FormsPage';
import { copyLink } from './share';
import { LookPanel, type Draft } from './builder/LookPanel';
import { Palette } from './builder/Palette';
import { Preview } from './builder/Preview';
import { QuestionCard } from './builder/QuestionCard';
import { ResponsesPanel } from './builder/ResponsesPanel';

type Tab = 'questions' | 'look' | 'responses';

const draftOf = (form: AdminForm): Draft => ({ slug: form.slug, status: form.status, content: form.content });

/** What has to be fixed before saving, in plain words — or null. */
function problemWith(draft: Draft, shared: boolean): string | null {
  const { content } = draft;
  if (!content.title.en.trim()) return 'Give the form a title.';
  for (const f of content.fields) {
    if (f.system) continue;
    if (!f.label?.en?.trim()) return 'A question has no wording yet.';
    if (CHOICE_TYPES.includes(f.type) && (!f.options?.length || f.options.some((o) => !o.label.en.trim()))) return `“${f.label.en}” has an empty choice.`;
  }
  if (!content.fields.some(isAnswerable)) return 'Add at least one question.';
  if (shared && content.settings.createLead) {
    const ok = (role: string) => content.fields.some((f) => f.contact === role && f.required);
    if (!ok('name') || !ok('email')) return 'Responses go to Leads: mark a required name and email question (Look & settings → Leads).';
  }
  if (shared && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug) || draft.slug.length < 3))
    return 'The link can use small letters, numbers and dashes (at least 3).';
  return null;
}

/** Admin → Forms → one form: build its questions, style it, share it, and read what came back. */
export function FormBuilderPage() {
  const { id = '' } = useParams();
  const { data, isError, refetch } = useAdminForm(id);
  const [edited, setEdited] = useState<Draft | null>(null);
  const [tab, setTab] = useState<Tab>('questions');
  const [selected, setSelected] = useState<string | null>(null);

  const draft = edited ?? (data ? draftOf(data) : null);
  const dirty = !!data && !!edited && JSON.stringify(edited) !== JSON.stringify(draftOf(data));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!data || !draft) {
    return isError ? (
      <div className="grid min-h-[50vh] place-items-center text-center">
        <div>
          <p className="text-[15px] text-umber">Couldn’t load this form.</p>
          <Button className="mt-4" variant="outline" icon={<RotateCcw className="size-4" />} onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      </div>
    ) : (
      <PageLoader />
    );
  }

  const placement = data.placement;
  const shared = !placement;
  const fields = draft.content.fields;
  const setFields = (next: FormField[]) => setEdited({ ...draft, content: { ...draft.content, fields: next } });
  const updateField = (field: FormField) => setFields(fields.map((f) => (f.id === field.id ? field : f)));
  const insert = (added: FormField[]) => {
    const at = selected ? fields.findIndex((f) => f.id === selected) + 1 : fields.length;
    const index = at <= 0 ? fields.length : at;
    setFields([...fields.slice(0, index), ...added, ...fields.slice(index)]);
    setSelected(added[0].id);
    window.setTimeout(() => document.getElementById(`q-${added[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
  };
  const add = (type: FieldType) => {
    if (fields.length >= 40) return toast.error('A form can have up to 40 questions.');
    insert([makeField(type)]);
  };
  const addContact = () => {
    const roles = ['name', 'email', 'phone'] as const;
    const missing = roles.filter((r) => !fields.some((f) => f.contact === r));
    if (!missing.length) return toast.message('Contact details are already on the form.');
    const make: Record<(typeof roles)[number], FormField> = {
      name: { id: newId(), type: 'SHORT_TEXT', label: text('Your full name', 'आपका पूरा नाम'), required: true, contact: 'name' },
      email: { id: newId(), type: 'EMAIL', label: text('Email address', 'ईमेल पता'), required: true, contact: 'email' },
      phone: { id: newId(), type: 'PHONE', label: text('Mobile number', 'मोबाइल नंबर'), contact: 'phone' },
    };
    insert(missing.map((r) => make[r]));
  };
  const remove = (fieldId: string) => {
    setFields(fields.filter((f) => f.id !== fieldId).map((f) => (f.showIf?.field === fieldId ? { ...f, showIf: undefined } : f)));
    setSelected(null);
  };
  const duplicate = (field: FormField) =>
    insert([
      {
        ...field,
        id: newId(),
        contact: undefined,
        label: field.label ? { ...field.label, en: `${field.label.en} (copy)` } : undefined,
        options: field.options?.map((o) => ({ ...o, id: newId('o') })),
      },
    ]);
  const move = (fieldId: string, by: -1 | 1) => {
    const i = fields.findIndex((f) => f.id === fieldId);
    const j = i + by;
    if (j < 0 || j >= fields.length) return;
    const next = [...fields];
    [next[i], next[j]] = [next[j], next[i]];
    setFields(next);
  };

  let number = 0;
  const numbers = new Map(fields.map((f) => [f.id, isAnswerable(f) ? ++number : undefined]));

  return (
    <div className="pb-32" style={{ '--fa': themeOf(draft.content.settings.theme).accent } as React.CSSProperties}>
      <Header form={data} draft={draft} onTitle={(en) => setEdited({ ...draft, content: { ...draft.content, title: { ...draft.content.title, en } } })} />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          layoutId="form-builder-tabs"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'questions', label: 'Questions' },
            ...(shared ? [{ value: 'look' as Tab, label: 'Look & settings' }] : []),
            { value: 'responses', label: 'Responses' },
          ]}
        />
        {tab === 'questions' && (
          <span className="text-[12.5px] text-mute">
            {number} {number === 1 ? 'question' : 'questions'} · drag <span className="font-mono">⋮⋮</span> to reorder · click to edit
          </span>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="mt-5"
        >
          {tab === 'questions' && (
            <div className="@container">
              <div className="grid gap-5 @3xl:grid-cols-[190px_minmax(0,1fr)] @5xl:grid-cols-[190px_minmax(0,1fr)_360px]">
                <div className="@3xl:sticky @3xl:top-24 @3xl:self-start">
                  <Palette onAdd={add} onContact={addContact} showContact={shared} />
                </div>
                <div className="min-w-0">
                  {placement && (
                    <div className="mb-4 flex items-start gap-3 rounded-[22px] border border-brass/30 bg-brass/[0.07] p-4 text-[13px] leading-relaxed text-umber">
                      <Lock className="mt-0.5 size-4 shrink-0 text-brass-deep" />
                      <span>
                        This form lives on the {PLACEMENTS[placement].where.toLowerCase()} and keeps its look. Its built-in fields can be moved and relabelled
                        {placement === 'CALLBACK' ? ', and Phone and Message can be required or hidden' : ', and Phone can be required or hidden'}. Questions
                        you add appear in the same style, and their answers are kept
                        {placement === 'CALLBACK' ? ' with each lead.' : ' with each new account.'}
                      </span>
                    </div>
                  )}
                  <Reorder.Group axis="y" values={fields} onReorder={setFields} className="space-y-2.5">
                    {fields.map((field) => (
                      <QuestionCard
                        key={field.id}
                        field={field}
                        number={numbers.get(field.id)}
                        fields={fields}
                        placement={placement}
                        selected={selected === field.id}
                        onSelect={() => setSelected(selected === field.id ? null : field.id)}
                        onChange={updateField}
                        onRemove={() => remove(field.id)}
                        onDuplicate={() => duplicate(field)}
                        onMove={(by) => move(field.id, by)}
                      />
                    ))}
                  </Reorder.Group>
                  <AddBar onAdd={add} />
                </div>
                <div className="@3xl:col-span-2 @5xl:sticky @5xl:top-24 @5xl:col-span-1 @5xl:self-start">
                  <Preview content={draft.content} placement={placement} status={draft.status} slug={draft.slug} />
                </div>
              </div>
            </div>
          )}
          {tab === 'look' && shared && <LookPanel draft={draft} onChange={setEdited} publishedSlug={data.slug} />}
          {tab === 'responses' && <ResponsesPanel form={data} />}
        </motion.div>
      </AnimatePresence>

      <SaveBar form={data} draft={draft} dirty={dirty} shared={shared} onDiscard={() => setEdited(null)} onSaved={() => setEdited(null)} />
    </div>
  );
}

function Header({ form, draft, onTitle }: { form: AdminForm; draft: Draft; onTitle: (en: string) => void }) {
  const theme = themeOf(draft.content.settings.theme);
  const placement = form.placement;
  return (
    <div className="relative overflow-hidden rounded-[30px] border border-ink/[0.07] bg-paper p-5 md:p-7">
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full opacity-60 blur-3xl" style={{ background: theme.glow }} />
      <div className="relative">
        <Link to="/admin/forms" className="inline-flex items-center gap-1.5 text-[13px] text-mute transition-colors hover:text-ink">
          <ArrowLeft className="size-4" /> All forms
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {placement ? (
                <span className="rounded-full bg-brass/15 px-2.5 py-1 text-[11px] font-medium tracking-wide text-brass-deep uppercase">
                  Always live · {PLACEMENTS[placement].where}
                </span>
              ) : (
                <StatusPill status={draft.status} />
              )}
            </div>
            {placement ? (
              <h1 className="mt-2 font-display text-[clamp(28px,3.6vw,42px)] leading-tight text-ink">{PLACEMENTS[placement].name}</h1>
            ) : (
              <input
                aria-label="Form title"
                value={draft.content.title.en}
                onChange={(e) => onTitle(e.target.value)}
                placeholder="Untitled form"
                className="mt-2 w-full min-w-0 rounded-xl bg-transparent font-display text-[clamp(28px,3.6vw,42px)] leading-tight text-ink outline-none placeholder:text-mute/40 focus:bg-cream/70"
              />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {placement ? (
              <a href={PLACEMENTS[placement].path} target="_blank" rel="noopener">
                <Button variant="outline" size="sm" icon={<ExternalLink className="size-4" />}>
                  See it on the site
                </Button>
              </a>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Link2 className="size-4" />}
                  disabled={form.status === 'DRAFT'}
                  onClick={() => copyLink(form.slug)}
                  title={form.status === 'DRAFT' ? 'Open the form first' : undefined}
                >
                  Copy link
                </Button>
                <a href={`/f/${form.slug}`} target="_blank" rel="noopener" className={cn(form.status === 'DRAFT' && 'pointer-events-none opacity-50')}>
                  <Button variant="outline" size="sm" icon={<ExternalLink className="size-4" />}>
                    Open
                  </Button>
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** A quick row of the most-used kinds under the list. */
function AddBar({ onAdd }: { onAdd: (t: FieldType) => void }) {
  const quick: [FieldType, string][] = [
    ['SHORT_TEXT', 'Short answer'],
    ['SINGLE_CHOICE', 'One choice'],
    ['MULTI_CHOICE', 'Many choices'],
    ['RATING', 'Rating'],
    ['YES_NO', 'Yes / No'],
  ];
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[22px] border-2 border-dashed border-ink/10 p-3">
      <span className="px-1 text-[12.5px] text-mute">Add:</span>
      {quick.map(([type, label]) => (
        <motion.button
          key={type}
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onAdd(type)}
          className="rounded-full border border-ink/10 bg-paper px-3 py-1.5 text-[12.5px] text-umber transition-colors hover:border-brass hover:text-brass-deep"
        >
          + {label}
        </motion.button>
      ))}
    </div>
  );
}

function SaveBar({
  form,
  draft,
  dirty,
  shared,
  onDiscard,
  onSaved,
}: {
  form: AdminForm;
  draft: Draft;
  dirty: boolean;
  shared: boolean;
  onDiscard: () => void;
  onSaved: () => void;
}) {
  const save = useSaveForm(form.id);
  const problem = useMemo(() => problemWith(draft, shared), [draft, shared]);
  const doSave = () => {
    if (!dirty || save.isPending) return;
    if (problem) return void toast.error(problem);
    const wasLive = form.status === 'OPEN';
    save.mutate(
      { version: form.version, slug: shared ? draft.slug : undefined, status: shared ? draft.status : undefined, content: draft.content },
      {
        onSuccess: (saved) => {
          onSaved();
          if (shared && saved.status === 'OPEN' && !wasLive) {
            toast.success('Your form is live 🎉', {
              description: `mittimoney.com/f/${saved.slug}`,
              action: { label: 'Copy link', onClick: () => copyLink(saved.slug) },
            });
          } else {
            toast.success('Saved', { description: form.placement ? 'Visitors see the change within a minute.' : undefined });
          }
        },
        onError: (e) => {
          const p = toProblem(e);
          toast.error(p.detail, p.status === 409 ? { description: 'Discard to load the latest version.' } : undefined);
        },
      },
    );
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        doSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <AnimatePresence>
      {dirty && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="fixed inset-x-4 bottom-5 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-full bg-ink py-2.5 pr-2.5 pl-6 text-paper shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--color-ink)_80%,transparent)] lg:left-[288px]"
        >
          <span className="relative flex size-2.5 shrink-0">
            <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-70', problem ? 'bg-rust' : 'bg-brass')} />
            <span className={cn('relative inline-flex size-2.5 rounded-full', problem ? 'bg-rust' : 'bg-brass')} />
          </span>
          <span className="flex-1 truncate text-[13.5px]">{problem ?? 'Unsaved changes'}</span>
          <span className="hidden text-[11.5px] text-paper/40 md:inline">⌘S</span>
          <Button size="sm" variant="ghost" className="text-paper hover:bg-paper/10" icon={<RotateCcw className="size-3.5" />} onClick={onDiscard}>
            Discard
          </Button>
          <Button size="sm" variant="brass" icon={<Save className="size-4" />} loading={save.isPending} disabled={!!problem} onClick={doSave}>
            Save
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
