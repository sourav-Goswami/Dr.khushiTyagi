import { useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Globe,
  GripVertical,
  Link2,
  MousePointerClick,
  Plus,
  RefreshCw,
  ScrollText,
  Tag,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminForms, useUploadSiteDocument } from '@/api/admin';
import { FooterDocument } from '@/components/layout/FooterDocument';
import { FooterView } from '@/components/layout/PublicFooter';
import { Input } from '@/components/ui/Field';
import { I18nContext } from '@/i18n/context';
import { dictionaries, type Locale } from '@/i18n/locales';
import { cn } from '@/lib/cn';
import { toProblem } from '@/lib/http';
import { builtInFooter, fillSmallPrint } from '@/site/footer';
import type { FooterColumn, FooterLink, FooterLinkKind, LocalizedText, SiteFooter } from '@/types/api';
import { Bilingual, Panel, type SectionProps } from './parts';

const KINDS: { kind: FooterLinkKind; name: string; hint: string; icon: LucideIcon; tint: string }[] = [
  { kind: 'PAGE', name: 'A page here', hint: 'Offerings, a home-page section, a form…', icon: MousePointerClick, tint: 'bg-sage text-moss' },
  { kind: 'URL', name: 'Web link', hint: 'Another site, an email or a phone number', icon: Globe, tint: 'bg-sky text-sky-ink' },
  { kind: 'TEXT', name: 'Text in a window', hint: 'Write it here; opens over the page', icon: ScrollText, tint: 'bg-amber text-amber-ink' },
  { kind: 'FILE', name: 'PDF document', hint: 'Upload a file; opens in a viewer', icon: FileText, tint: 'bg-blush text-rust' },
  { kind: 'NONE', name: 'Just a label', hint: 'Shows the words, does nothing', icon: Tag, tint: 'bg-sand text-umber' },
];
const kindOf = (kind: FooterLinkKind) => KINDS.find((k) => k.kind === kind) ?? KINDS[4];

const newId = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 8)}`;
const blankLink = (): FooterLink => ({ id: newId('l'), label: { en: 'New link', hi: '' }, kind: 'PAGE', href: '/', hidden: false });

/** Admin → Site content → Footer: everything in the footer, with a live preview of the real thing on top. */
export function FooterEditor({ draft, update, errors }: SectionProps) {
  const footer = draft.footer ?? builtInFooter(draft);
  const edit = (fn: (f: SiteFooter) => void) =>
    update((d) => {
      d.footer = d.footer ?? builtInFooter(d);
      fn(d.footer);
    });
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <LivePreview draft={draft} footer={footer} />

      <Panel
        title="Small print"
        subtitle="The line at the bottom left of every page."
        action={
          !draft.footer ? (
            <span className="rounded-full bg-sand px-3 py-1 text-[11.5px] text-umber">Built-in footer — your first change makes it yours</span>
          ) : (
            <button
              type="button"
              onClick={() => update((d) => void (d.footer = undefined))}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] text-mute transition hover:bg-sand hover:text-ink"
            >
              <RefreshCw className="size-3.5" /> Back to the built-in footer
            </button>
          )
        }
      >
        <Bilingual label="Text" value={footer.smallPrint} errors={errors} path="footer.smallPrint" onChange={(v) => edit((f) => void (f.smallPrint = v))} />
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-mute">
          Fill-ins:
          {(['{year}', '{company}'] as const).map((token) => (
            <button
              key={token}
              type="button"
              onClick={() => edit((f) => void (f.smallPrint = { en: `${f.smallPrint.en}${token}`, hi: f.smallPrint.hi ? `${f.smallPrint.hi}${token}` : '' }))}
              className="rounded-lg border border-dashed border-brass/50 bg-brass/5 px-2 py-0.5 font-mono text-[11.5px] text-brass-deep transition hover:bg-brass/15"
            >
              {token}
            </button>
          ))}
          <span>→ “{fillSmallPrint('{year} · {company}', draft.company.name)}”</span>
        </div>
      </Panel>

      <Panel
        title="Link columns"
        subtitle="Up to four columns beside the logo. Drag links to reorder them; each can open a page, a website, text or a PDF."
        action={
          footer.columns.length < 4 && (
            <AddButton onClick={() => edit((f) => void f.columns.push({ id: newId('c'), title: { en: 'New column', hi: '' }, links: [blankLink()] }))}>
              Add a column
            </AddButton>
          )
        }
      >
        <div className="grid gap-4 xl:grid-cols-2">
          <AnimatePresence initial={false}>
            {footer.columns.map((column, ci) => (
              <ColumnCard
                key={column.id}
                column={column}
                index={ci}
                count={footer.columns.length}
                errors={errors}
                open={open}
                setOpen={setOpen}
                onChange={(fn) => edit((f) => fn(f.columns[ci]))}
                onMove={(by) =>
                  edit((f) => {
                    const [moved] = f.columns.splice(ci, 1);
                    f.columns.splice(ci + by, 0, moved);
                  })
                }
                onRemove={() => edit((f) => void f.columns.splice(ci, 1))}
              />
            ))}
          </AnimatePresence>
        </div>
        <div className="mt-4 rounded-2xl border border-ink/[0.07] bg-cream/60 p-4">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium text-ink">Contact column</div>
              <div className="text-[12.5px] text-mute">Address, email, phone and WhatsApp from Contact details.</div>
            </div>
            <Switch on={footer.showContact} onChange={(on) => edit((f) => void (f.showContact = on))} label="Show the contact column" />
          </div>
          <AnimatePresence initial={false}>
            {footer.showContact && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <Bilingual
                  className="mt-4"
                  label="Column title"
                  value={footer.contactTitle}
                  errors={errors}
                  path="footer.contactTitle"
                  onChange={(v) => edit((f) => void (f.contactTitle = v))}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Panel>

      <Panel
        title="Legal links"
        subtitle="Bottom right of every page — privacy, terms, disclosures. As many as you need."
        action={
          footer.legal.length < 12 && (
            <AddButton
              onClick={() => edit((f) => void f.legal.push({ ...blankLink(), kind: 'TEXT', label: { en: 'New document', hi: '' }, body: { en: '', hi: '' } }))}
            >
              Add a link
            </AddButton>
          )
        }
      >
        <LinkList
          links={footer.legal}
          path="footer.legal"
          errors={errors}
          open={open}
          setOpen={setOpen}
          onReorder={(links) => edit((f) => void (f.legal = links))}
          onChange={(i, fn) => edit((f) => fn(f.legal[i]))}
          onRemove={(i) => edit((f) => void f.legal.splice(i, 1))}
        />
      </Panel>
    </div>
  );
}

function LivePreview({ draft, footer }: { draft: SectionProps['draft']; footer: SiteFooter }) {
  const [lang, setLang] = useState<Locale>('en');
  return (
    <div className="overflow-hidden rounded-[28px] border border-ink/[0.07] bg-paper">
      <div className="flex items-center justify-between gap-3 px-5 py-3">
        <div className="flex items-center gap-2 text-[12px] font-medium tracking-wide text-umber/80 uppercase">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-glow opacity-70" />
            <span className="relative inline-flex size-2 rounded-full bg-moss" />
          </span>
          Live preview · click the links to try them
        </div>
        <div className="flex rounded-full border border-ink/10 p-0.5 text-[12px]">
          {(['en', 'hi'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={cn('rounded-full px-3 py-1 transition', lang === l ? 'bg-ink text-paper' : 'text-mute hover:text-ink')}
            >
              {l === 'en' ? 'EN' : 'हिं'}
            </button>
          ))}
        </div>
      </div>
      <I18nContext.Provider value={{ locale: lang, m: dictionaries[lang] }}>
        <div className="pointer-events-auto [&_footer]:rounded-b-[27px]">
          <FooterView site={draft} footer={footer} preview />
        </div>
      </I18nContext.Provider>
    </div>
  );
}

function ColumnCard({
  column,
  index,
  count,
  errors,
  open,
  setOpen,
  onChange,
  onMove,
  onRemove,
}: {
  column: FooterColumn;
  index: number;
  count: number;
  errors: SectionProps['errors'];
  open: string | null;
  setOpen: (id: string | null) => void;
  onChange: (fn: (c: FooterColumn) => void) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const path = `footer.columns[${index}]`;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="rounded-[24px] border border-ink/[0.08] bg-cream/50 p-4"
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-ink text-[12px] font-semibold text-paper">{index + 1}</span>
        <span className="flex-1 text-[12px] font-medium tracking-wide text-umber/80 uppercase">Column</span>
        <Tiny label="Move left" onClick={() => onMove(-1)} disabled={index === 0}>
          <ArrowLeft className="size-4" />
        </Tiny>
        <Tiny label="Move right" onClick={() => onMove(1)} disabled={index === count - 1}>
          <ArrowRight className="size-4" />
        </Tiny>
        <Tiny label="Delete column" onClick={onRemove} danger>
          <Trash2 className="size-4" />
        </Tiny>
      </div>
      <Bilingual label="Title" stacked value={column.title} errors={errors} path={`${path}.title`} onChange={(v) => onChange((c) => void (c.title = v))} />
      <div className="mt-4">
        <LinkList
          links={column.links}
          path={`${path}.links`}
          errors={errors}
          open={open}
          setOpen={setOpen}
          onReorder={(links) => onChange((c) => void (c.links = links))}
          onChange={(i, fn) => onChange((c) => fn(c.links[i]))}
          onRemove={(i) => onChange((c) => void c.links.splice(i, 1))}
          compact
        />
        {column.links.length < 12 && (
          <button
            type="button"
            onClick={() => onChange((c) => void c.links.push(blankLink()))}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink/20 px-3 py-2 text-[13px] text-umber transition hover:border-brass hover:text-brass-deep"
          >
            <Plus className="size-3.5" /> Add a link
          </button>
        )}
      </div>
    </motion.div>
  );
}

function LinkList({
  links,
  path,
  errors,
  open,
  setOpen,
  onReorder,
  onChange,
  onRemove,
  compact,
}: {
  links: FooterLink[];
  path: string;
  errors: SectionProps['errors'];
  open: string | null;
  setOpen: (id: string | null) => void;
  onReorder: (links: FooterLink[]) => void;
  onChange: (i: number, fn: (l: FooterLink) => void) => void;
  onRemove: (i: number) => void;
  compact?: boolean;
}) {
  if (!links.length) return <p className="rounded-2xl border border-dashed border-ink/15 p-5 text-center text-[13px] text-mute">No links yet.</p>;
  return (
    <Reorder.Group axis="y" values={links} onReorder={onReorder} className="space-y-2">
      {links.map((link, i) => (
        <LinkCard
          key={link.id}
          link={link}
          path={`${path}[${i}]`}
          errors={errors}
          open={open === link.id}
          onToggle={() => setOpen(open === link.id ? null : link.id)}
          onChange={(fn) => onChange(i, fn)}
          onRemove={() => onRemove(i)}
          compact={compact}
        />
      ))}
    </Reorder.Group>
  );
}

function summary(link: FooterLink) {
  switch (link.kind) {
    case 'PAGE':
    case 'URL':
      return link.href || 'No address yet';
    case 'TEXT': {
      const words = (link.body?.en ?? '').trim().split(/\s+/).filter(Boolean).length;
      return words ? `${words.toLocaleString('en-IN')} words${link.body?.hi?.trim() ? ' · हिंदी too' : ''}` : 'No text yet';
    }
    case 'FILE':
      return link.fileName || (link.fileUrl ? 'PDF uploaded' : 'No file yet');
    default:
      return 'Label only';
  }
}

function LinkCard({
  link,
  path,
  errors,
  open,
  onToggle,
  onChange,
  onRemove,
  compact,
}: {
  link: FooterLink;
  path: string;
  errors: SectionProps['errors'];
  open: boolean;
  onToggle: () => void;
  onChange: (fn: (l: FooterLink) => void) => void;
  onRemove: () => void;
  compact?: boolean;
}) {
  const controls = useDragControls();
  const kind = kindOf(link.kind);
  const problems = Object.keys(errors).filter((k) => k.startsWith(path + '.') || k === path).length;
  const [preview, setPreview] = useState(false);
  const set = (fn: (l: FooterLink) => void) => onChange(fn);

  return (
    <Reorder.Item value={link} dragListener={false} dragControls={controls} layout="position" whileDrag={{ scale: 1.02, zIndex: 20 }}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'overflow-hidden rounded-[18px] border bg-paper transition-[border-color,box-shadow]',
          open
            ? 'border-brass shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brass)_16%,transparent)]'
            : problems
              ? 'border-rust/60'
              : 'border-ink/[0.08] hover:border-ink/20',
          link.hidden && !open && 'opacity-55',
        )}
      >
        <div className="flex items-center gap-2 py-2 pr-2 pl-1">
          <button
            type="button"
            aria-label="Drag to reorder"
            onPointerDown={(e) => controls.start(e)}
            className="grid size-7 shrink-0 cursor-grab touch-none place-items-center text-mute/50 hover:text-ink"
          >
            <GripVertical className="size-4" />
          </button>
          <button type="button" onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
            <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', kind.tint)}>
              <kind.icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] text-ink">{link.label.en || 'Untitled'}</span>
              <span className={cn('block truncate text-[11.5px]', problems ? 'text-rust' : 'text-mute')}>
                {problems ? 'Needs finishing' : `${kind.name} · ${summary(link)}`}
              </span>
            </span>
          </button>
          <Tiny label={link.hidden ? 'Show this link' : 'Hide this link'} onClick={() => set((l) => void (l.hidden = !l.hidden))}>
            {link.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Tiny>
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="pr-1 text-mute">
            <ChevronDown className="size-4" />
          </motion.span>
        </div>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="space-y-4 border-t border-ink/[0.06] px-4 pt-4 pb-4">
                <Bilingual
                  label="Label"
                  stacked={compact}
                  value={link.label}
                  errors={errors}
                  path={`${path}.label`}
                  onChange={(v) => set((l) => void (l.label = v))}
                  formatting={false}
                />
                <div>
                  <div className="mb-1.5 text-[12px] font-medium tracking-wide text-umber/80 uppercase">When clicked</div>
                  <div className={cn('grid gap-2', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-5')}>
                    {KINDS.map((k) => {
                      const on = k.kind === link.kind;
                      return (
                        <motion.button
                          key={k.kind}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() =>
                            set((l) => {
                              l.kind = k.kind;
                              if (k.kind === 'TEXT' && !l.body) l.body = { en: '', hi: '' };
                              if ((k.kind === 'PAGE' || k.kind === 'URL') && !l.href) l.href = k.kind === 'PAGE' ? '/' : 'https://';
                            })
                          }
                          className={cn(
                            'rounded-2xl border p-2.5 text-left transition-all',
                            on ? 'border-ink bg-ink text-paper' : 'border-ink/10 bg-paper hover:-translate-y-0.5 hover:border-ink/30',
                          )}
                        >
                          <span className={cn('grid size-7 place-items-center rounded-lg', on ? 'bg-paper/15 text-brass-light' : k.tint)}>
                            <k.icon className="size-3.5" />
                          </span>
                          <span className="mt-1.5 block text-[12.5px] leading-tight font-medium">{k.name}</span>
                          {!compact && <span className={cn('mt-0.5 block text-[10.5px] leading-snug', on ? 'text-paper/55' : 'text-mute')}>{k.hint}</span>}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={link.kind}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                  >
                    {link.kind === 'PAGE' && (
                      <PagePicker value={link.href ?? ''} onChange={(href) => set((l) => void (l.href = href))} error={errors[`${path}.complete`]} />
                    )}
                    {link.kind === 'URL' && (
                      <Input
                        label="Address"
                        leading={<Link2 className="size-4" />}
                        placeholder="https://… · mailto:… · tel:…"
                        value={link.href ?? ''}
                        error={errors[`${path}.complete`]}
                        hint="Websites open in a new tab."
                        onChange={(e) => set((l) => void (l.href = e.target.value.trim()))}
                      />
                    )}
                    {link.kind === 'TEXT' && (
                      <div className="space-y-3">
                        <Bilingual
                          label="Text"
                          multiline
                          tall
                          stacked={compact}
                          value={(link.body ?? { en: '', hi: '' }) as LocalizedText}
                          errors={errors}
                          path={`${path}.body`}
                          hint="Leave an empty line between paragraphs; start a line with “- ” for a bullet. **Bold** and links work too."
                          onChange={(v) => set((l) => void (l.body = v))}
                        />
                        {errors[`${path}.complete`] && <p className="text-[12.5px] text-rust">Write the text (in English at least).</p>}
                      </div>
                    )}
                    {link.kind === 'FILE' && (
                      <PdfDrop link={link} onUploaded={(f) => set((l) => void Object.assign(l, f))} error={errors[`${path}.complete`]} />
                    )}
                    {link.kind === 'NONE' && (
                      <p className="rounded-2xl bg-sand/60 p-3 text-[13px] text-umber">
                        The footer shows the label as plain words. Pick another option to make it open something.
                      </p>
                    )}
                  </motion.div>
                </AnimatePresence>

                {(link.kind === 'TEXT' || link.kind === 'FILE') && (
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[180px] flex-1">
                      <Input
                        label="Last updated (optional)"
                        placeholder="e.g. 1 November 2026"
                        value={link.updated ?? ''}
                        onChange={(e) => set((l) => void (l.updated = e.target.value))}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreview(true)}
                      disabled={link.kind === 'FILE' ? !link.fileUrl : !link.body?.en?.trim()}
                      className="inline-flex h-12 items-center gap-2 rounded-2xl bg-ink px-4 text-[13.5px] text-paper transition hover:bg-ink-soft disabled:opacity-40"
                    >
                      <Eye className="size-4" /> Preview the window
                    </button>
                  </div>
                )}

                <div className="flex justify-end border-t border-ink/[0.06] pt-3">
                  <button
                    type="button"
                    onClick={onRemove}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-mute transition hover:bg-blush hover:text-rust"
                  >
                    <Trash2 className="size-3.5" /> Delete link
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      <FooterDocument link={preview ? link : null} onClose={() => setPreview(false)} />
    </Reorder.Item>
  );
}

const PAGES: [string, string][] = [
  ['Home', '/'],
  ['Offerings', '/properties'],
  ['How it works', '/#how-it-works'],
  ['Returns calculator', '/#returns'],
  ['Our story', '/#story'],
  ['FAQ', '/#faq'],
  ['Talk to the desk', '/#contact'],
  ['Sign in', '/login'],
  ['Create account', '/signup'],
];

function PagePicker({ value, onChange, error }: { value: string; onChange: (href: string) => void; error?: string }) {
  const { data: forms } = useAdminForms();
  const shared = (forms ?? []).filter((f) => !f.placement && f.status === 'OPEN').map((f) => [`Form · ${f.title.en}`, `/f/${f.slug}`] as [string, string]);
  return (
    <div>
      <div className="mb-1.5 text-[12px] font-medium tracking-wide text-umber/80 uppercase">Goes to</div>
      <div className="flex flex-wrap gap-1.5">
        {[...PAGES, ...shared].map(([name, href]) => (
          <button
            key={href}
            type="button"
            onClick={() => onChange(href)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-[12.5px] transition',
              value === href ? 'border-ink bg-ink text-paper' : 'border-ink/10 bg-paper text-umber hover:border-ink/30',
            )}
          >
            {name}
          </button>
        ))}
      </div>
      <Input
        className="mt-3"
        label="Or an address on this site"
        placeholder="/properties/…"
        value={value}
        error={error ? 'Use an address on this site, starting with /' : undefined}
        onChange={(e) => onChange(e.target.value.trim())}
      />
    </div>
  );
}

function PdfDrop({ link, onUploaded, error }: { link: FooterLink; onUploaded: (f: Pick<FooterLink, 'fileUrl' | 'fileName'>) => void; error?: string }) {
  const upload = useUploadSiteDocument();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const [size, setSize] = useState<number | null>(null);

  const send = (file?: File) => {
    if (!file) return;
    if (file.type && file.type !== 'application/pdf') return void toast.error('Choose a PDF file');
    if (file.size > 10 * 1024 * 1024) return void toast.error('The PDF is over 10 MB');
    setProgress(0);
    upload.mutate(
      { file, onProgress: setProgress },
      {
        onSuccess: (r) => {
          onUploaded({ fileUrl: r.url, fileName: r.name });
          setSize(r.sizeBytes);
          toast.success('PDF uploaded', { description: 'It goes live when you publish.' });
        },
        onError: (e) => toast.error(toProblem(e).detail),
        onSettled: () => setProgress(null),
      },
    );
  };

  return (
    <div>
      <input ref={input} type="file" accept="application/pdf" className="hidden" onChange={(e) => send(e.target.files?.[0])} />
      {link.fileUrl && progress === null ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 rounded-2xl border border-ink/[0.08] bg-cream/60 p-3"
        >
          <motion.div
            initial={{ rotate: -8 }}
            animate={{ rotate: -3 }}
            className="relative h-16 w-12 shrink-0 rounded-lg bg-paper shadow-[0_10px_24px_-14px_rgba(0,0,0,0.5)]"
          >
            <span className="absolute top-0 right-0 size-3.5 rounded-tr-lg rounded-bl-md bg-sand" />
            <span className="absolute bottom-2 left-1.5 rounded bg-rust px-1 text-[8px] font-bold text-paper">PDF</span>
          </motion.div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] text-ink">{link.fileName || 'Document.pdf'}</div>
            <div className="text-[12px] text-mute">
              {size ? `${(size / 1024 / 1024).toFixed(size > 1024 * 1024 ? 1 : 2)} MB · ` : ''}opens in a viewer over the page
            </div>
          </div>
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-ink/12 px-3 py-2 text-[12.5px] text-umber transition hover:border-ink/30"
          >
            <RefreshCw className="size-3.5" /> Replace
          </button>
        </motion.div>
      ) : (
        <motion.button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            send(e.dataTransfer.files?.[0]);
          }}
          animate={{ scale: over ? 1.02 : 1 }}
          className={cn(
            'relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors',
            over ? 'border-brass bg-brass/10' : error ? 'border-rust/60 bg-blush/30' : 'border-ink/15 bg-cream/50 hover:border-brass/60',
          )}
        >
          {progress !== null && <motion.div className="absolute inset-y-0 left-0 bg-brass/15" animate={{ width: `${Math.round(progress * 100)}%` }} />}
          <motion.span
            animate={over ? { y: -6, rotate: -6 } : { y: 0, rotate: 0 }}
            className="relative grid size-12 place-items-center rounded-2xl bg-ink text-brass-light"
          >
            {progress !== null ? <span className="text-[12px] font-semibold tabular-nums">{Math.round(progress * 100)}%</span> : <FileUp className="size-5" />}
          </motion.span>
          <span className="relative mt-3 text-[14px] font-medium text-ink">
            {progress !== null ? 'Uploading…' : over ? 'Drop it here' : 'Drop a PDF, or click to choose'}
          </span>
          <span className="relative mt-1 text-[12px] text-mute">Up to 10 MB</span>
        </motion.button>
      )}
    </div>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.96 }}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] text-paper shadow-[0_10px_24px_-12px_var(--color-ink)]"
    >
      <Plus className="size-4" /> {children}
    </motion.button>
  );
}

function Tiny({
  label,
  onClick,
  children,
  danger,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-lg text-mute transition disabled:opacity-30',
        danger ? 'hover:bg-blush hover:text-rust' : 'hover:bg-sand hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', on ? 'bg-moss' : 'bg-ink/20')}
    >
      <motion.span
        className="absolute top-0.5 size-5 rounded-full bg-paper shadow"
        animate={{ left: on ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
      />
    </button>
  );
}
