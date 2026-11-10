import { motion } from 'motion/react';
import { Check, ExternalLink, Link2, LayoutList, MessagesSquare, UserPlus } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { FormContent, FormStatus, FormTheme } from '@/types/api';
import { THEMES } from '@/forms/themes';
import { copyLink } from '../share';
import { BilingualInput, SwitchRow } from './controls';

export interface Draft {
  slug: string;
  status: FormStatus;
  content: FormContent;
}

/** How a shared form looks, where it lives and what happens after someone sends it. */
export function LookPanel({ draft, onChange, publishedSlug }: { draft: Draft; onChange: (d: Draft) => void; publishedSlug: string }) {
  const { content } = draft;
  const settings = content.settings;
  const setContent = (change: Partial<FormContent>) => onChange({ ...draft, content: { ...content, ...change } });
  const setSettings = (change: Partial<FormContent['settings']>) => setContent({ settings: { ...settings, ...change } });
  const hasName = content.fields.some((f) => f.contact === 'name' && f.required);
  const hasEmail = content.fields.some((f) => f.contact === 'email' && f.required);
  const leadsReady = hasName && hasEmail;

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Words" body="The title and introduction at the top of the form.">
        <div className="space-y-4">
          <BilingualInput label="Title" value={content.title} onChange={(title) => setContent({ title })} required />
          <BilingualInput
            label="Introduction"
            value={content.description}
            onChange={(description) => setContent({ description })}
            multiline
            placeholder="Optional — why you’re asking"
          />
        </div>
      </Card>

      <Card title="Who can answer" body="A draft is only visible to you. Close a form to stop new responses but keep the link polite.">
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['DRAFT', 'Draft', 'Only you can preview it'],
              ['OPEN', 'Open', 'Anyone with the link'],
              ['CLOSED', 'Closed', 'Shows a polite note'],
            ] as const
          ).map(([value, name, hint]) => {
            const on = draft.status === value;
            return (
              <motion.button
                key={value}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => onChange({ ...draft, status: value })}
                className={cn(
                  'rounded-2xl border p-3 text-left transition-all',
                  on ? 'border-ink bg-ink text-paper' : 'border-ink/10 bg-paper hover:border-ink/30',
                )}
              >
                <div className="flex items-center gap-1.5 text-[14px] font-medium">
                  <span className={cn('size-2 rounded-full', value === 'OPEN' ? 'bg-glow' : value === 'CLOSED' ? 'bg-rust' : 'bg-mute')} />
                  {name}
                </div>
                <div className={cn('mt-1 text-[11.5px] leading-snug', on ? 'text-paper/60' : 'text-mute')}>{hint}</div>
              </motion.button>
            );
          })}
        </div>
        <div className="mt-4">
          <label className="mb-1.5 block text-[12px] font-medium tracking-wide text-umber/80 uppercase" htmlFor="form-slug">
            Link
          </label>
          <div className="flex items-stretch overflow-hidden rounded-xl border border-ink/12 bg-paper focus-within:border-brass focus-within:ring-4 focus-within:ring-brass/15">
            <span className="flex items-center bg-sand/70 px-3 text-[13px] text-mute">mittimoney.com/f/</span>
            <input
              id="form-slug"
              className="h-10 min-w-0 flex-1 bg-transparent px-2 text-[14px] text-ink outline-none"
              value={draft.slug}
              onChange={(e) =>
                onChange({
                  ...draft,
                  slug: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, '-')
                    .replace(/-{2,}/g, '-')
                    .slice(0, 80),
                })
              }
            />
            <button
              type="button"
              title="Copy link"
              onClick={() => copyLink(publishedSlug)}
              className="grid w-10 place-items-center text-mute hover:bg-sand hover:text-ink"
            >
              <Link2 className="size-4" />
            </button>
            <a
              href={`/f/${publishedSlug}`}
              target="_blank"
              rel="noopener"
              title="Open"
              className="grid w-10 place-items-center text-mute hover:bg-sand hover:text-ink"
            >
              <ExternalLink className="size-4" />
            </a>
          </div>
          {draft.slug !== publishedSlug && <p className="mt-1.5 text-[12px] text-amber-ink">The old link stops working once you save.</p>}
        </div>
      </Card>

      <Card title="Layout" body="How the questions are presented.">
        <div className="grid grid-cols-2 gap-3">
          <LayoutChoice
            on={settings.layout !== 'conversational'}
            onClick={() => setSettings({ layout: 'classic' })}
            icon={LayoutList}
            name="One page"
            hint="Every question on a single scrolling page."
            sketch={<ClassicSketch />}
          />
          <LayoutChoice
            on={settings.layout === 'conversational'}
            onClick={() => setSettings({ layout: 'conversational' })}
            icon={MessagesSquare}
            name="One at a time"
            hint="Big type, one question per screen, keyboard friendly."
            sketch={<ConversationSketch />}
          />
        </div>
      </Card>

      <Card title="Colour" body="Sets the accent, buttons and the soft glow behind the form.">
        <div className="flex flex-wrap gap-3">
          {(Object.keys(THEMES) as FormTheme[]).map((key) => {
            const theme = THEMES[key];
            const on = (settings.theme ?? 'brass') === key;
            return (
              <button key={key} type="button" onClick={() => setSettings({ theme: key })} className="group flex flex-col items-center gap-1.5">
                <motion.span
                  whileHover={{ scale: 1.08, rotate: -6 }}
                  whileTap={{ scale: 0.92 }}
                  className={cn('relative grid size-14 place-items-center rounded-2xl ring-offset-2 ring-offset-paper transition-shadow', on && 'ring-2')}
                  style={{ background: `linear-gradient(135deg, ${theme.glow}, ${theme.accent})`, '--tw-ring-color': theme.accent } as React.CSSProperties}
                >
                  {on && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid size-6 place-items-center rounded-full bg-paper text-ink">
                      <Check className="size-3.5" />
                    </motion.span>
                  )}
                </motion.span>
                <span className={cn('text-[12px]', on ? 'font-medium text-ink' : 'text-mute')}>{theme.name}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="After sending" body="The button, and the thank-you screen (with a little celebration).">
        <div className="space-y-4">
          <BilingualInput label="Button" value={settings.submitLabel} onChange={(submitLabel) => setSettings({ submitLabel })} placeholder="Send" />
          <BilingualInput
            label="Thank-you title"
            value={settings.successTitle}
            onChange={(successTitle) => setSettings({ successTitle })}
            placeholder="Thank you!"
          />
          <BilingualInput
            label="Thank-you message"
            value={settings.successMessage}
            onChange={(successMessage) => setSettings({ successMessage })}
            multiline
            placeholder="Your answers are with us. We’ll be in touch if we need anything more."
          />
        </div>
      </Card>

      <Card title="Leads" body="Turn every response into a lead the desk can call back.">
        <SwitchRow
          title="Add each response to Leads"
          hint={
            leadsReady ? (
              'Each response appears in Manage → Leads with all its answers.'
            ) : (
              <>
                Needs a required question marked as the person’s <strong>name</strong> and another as their <strong>email</strong> — or add “Contact details”
                from the question list.
              </>
            )
          }
          on={!!settings.createLead}
          disabled={!leadsReady && !settings.createLead}
          onChange={(createLead) => setSettings({ createLead })}
        />
        {settings.createLead && !leadsReady && (
          <p className="mt-2 text-[12px] text-rust">Mark a required name and email question, or switch this off, before saving.</p>
        )}
        <div className="mt-3 flex items-center gap-2 text-[12px] text-mute">
          <UserPlus className="size-3.5" /> {hasName ? '✓' : '✗'} Name · {hasEmail ? '✓' : '✗'} Email
        </div>
      </Card>
    </div>
  );
}

function Card({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="rounded-[26px] border border-ink/[0.07] bg-paper p-5">
      <h3 className="font-display text-[20px] text-ink">{title}</h3>
      <p className="mt-0.5 mb-4 text-[13px] text-mute">{body}</p>
      {children}
    </motion.section>
  );
}

function LayoutChoice({
  on,
  onClick,
  icon: Icon,
  name,
  hint,
  sketch,
}: {
  on: boolean;
  onClick: () => void;
  icon: typeof LayoutList;
  name: string;
  hint: string;
  sketch: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        'overflow-hidden rounded-2xl border text-left transition-all',
        on ? 'border-brass shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brass)_18%,transparent)]' : 'border-ink/10 hover:border-ink/25',
      )}
    >
      <div className="h-24 bg-cream">{sketch}</div>
      <div className="p-3">
        <div className="flex items-center gap-1.5 text-[14px] font-medium text-ink">
          <Icon className="size-4 text-brass-deep" /> {name}
        </div>
        <div className="mt-0.5 text-[11.5px] leading-snug text-mute">{hint}</div>
      </div>
    </motion.button>
  );
}

function ClassicSketch() {
  return (
    <div className="flex h-full flex-col gap-1.5 overflow-hidden px-6 pt-3">
      <div className="h-2 w-1/2 rounded-full bg-umber/30" />
      {[0, 1, 2, 3].map((i) => (
        <motion.div
          key={i}
          className="h-4 shrink-0 rounded-md border border-ink/10 bg-paper"
          animate={{ y: [0, -22, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

function ConversationSketch() {
  return (
    <div className="relative grid h-full place-items-center overflow-hidden">
      <motion.div
        className="w-3/4"
        animate={{ y: [24, 0, 0, -24], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 3, repeat: Infinity, times: [0, 0.25, 0.75, 1] }}
      >
        <div className="h-2.5 w-4/5 rounded-full bg-ink/40" />
        <div className="mt-2 h-2 w-full border-b-2 border-brass/60" />
      </motion.div>
      <div className="absolute inset-x-0 top-0 h-0.5 bg-ink/5">
        <motion.div className="h-full bg-brass" animate={{ width: ['10%', '90%'] }} transition={{ duration: 6, repeat: Infinity }} />
      </div>
    </div>
  );
}
