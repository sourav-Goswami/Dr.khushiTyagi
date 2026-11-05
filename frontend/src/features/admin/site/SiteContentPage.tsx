import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Contact, ExternalLink, EyeOff, LayoutList, Paintbrush, Palette, RotateCcw, Search, UploadCloud, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useSaveSiteContent } from '@/api/admin';
import { useSiteContent } from '@/api/public';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Spinner';
import { toProblem } from '@/lib/http';
import { cn } from '@/lib/cn';
import type { CopySectionId } from '@/site/copySchema';
import { completeLayout, resolveBrand, type LayoutSectionId } from '@/site/useSite';
import type { SiteContent } from '@/types/api';
import { BrandEditor } from './BrandEditor';
import { CopyFields } from './CopyFields';
import { LayoutEditor } from './LayoutEditor';
import { SeoEditor } from './SeoEditor';
import { ThemeEditor } from './ThemeEditor';
import { editedCount, FIXED, LANDING } from './meta';
import type { Errors, SectionProps } from './parts';
import { ContactSection, FaqSection, FooterSection, HeroSection, StorySection } from './sections';

type ItemId = 'brand' | 'theme' | 'seo' | 'layout' | 'company' | 'nav' | 'hero' | 'footer' | LayoutSectionId;

interface RailItem {
  id: ItemId;
  label: string;
  description: string;
  icon: LucideIcon;
  copy?: CopySectionId;
  anchor?: string;
  hidden?: boolean;
}

/** Which rail item a server error path belongs to. */
function itemOf(path: string): ItemId {
  const [head, second] = path.split(/[.[]/);
  if (head === 'company') return 'company';
  if (head === 'brand') return 'brand';
  if (head === 'theme') return 'theme';
  if (head === 'seo') return 'seo';
  if (head === 'layout') return 'layout';
  if (head === 'footerTagline' || head === 'social') return 'footer';
  if (head === 'copy') return second as ItemId;
  return head as ItemId;
}

/**
 * Everything the public site shows, editable without a release: the brand artwork, which sections show and in what
 * order, contact details, and every line of every landing section in English and Hindi. A blank Hindi line shows
 * the English. Changes go live for visitors as soon as they're published (⌘S / Ctrl+S).
 */
export function SiteContentPage() {
  const { data: saved, isLoading } = useSiteContent();
  const save = useSaveSiteContent();
  const [draft, setDraft] = useState<SiteContent>();
  const [active, setActive] = useState<ItemId>('brand');
  const [errors, setErrors] = useState<Errors>({});

  // The editable copy starts as the published content (and again after a discard).
  if (saved && !draft) setDraft(structuredClone(saved));

  const dirty = useMemo(() => !!draft && !!saved && JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const publish = async () => {
    if (!draft || save.isPending) return;
    try {
      const result = await save.mutateAsync(draft);
      setDraft(structuredClone(result));
      setErrors({});
      toast.success('Published', { description: 'Visitors see the new content right away.' });
    } catch (e) {
      const problem = toProblem(e);
      setErrors(problem.errors ?? {});
      const first = Object.keys(problem.errors ?? {})[0];
      if (first) setActive(itemOf(first));
      toast.error(problem.errors ? 'Some fields need attention' : problem.detail);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirty) void publish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (isLoading || !draft) return <PageLoader />;

  const update = (fn: (d: SiteContent) => void) =>
    setDraft((d) => {
      const next = structuredClone(d!);
      fn(next);
      return next;
    });

  const layout = completeLayout(draft.layout);
  const identity: RailItem[] = [
    { id: 'brand', label: 'Brand', description: 'Logos, browser icon and the footer word.', icon: Palette },
    { id: 'theme', label: 'Theme', description: 'Every colour on the platform — the site, the investor app and this console.', icon: Paintbrush },
    { id: 'seo', label: 'Search & sharing', description: 'How the site looks in Google results and shared links.', icon: Search },
    { id: 'layout', label: 'Layout', description: 'Show, hide and reorder the sections of the home page.', icon: LayoutList },
    { id: 'company', label: 'Contact details', description: 'Company name, email, phone, WhatsApp and address.', icon: Contact },
  ];
  const page: RailItem[] = [
    { id: 'nav', ...FIXED.nav, copy: 'nav' },
    { id: 'hero', ...FIXED.hero, copy: 'hero' },
    ...layout.map((row) => {
      const meta = LANDING[row.id as LayoutSectionId];
      return {
        id: row.id as LayoutSectionId,
        label: meta.label,
        description: meta.description,
        icon: meta.icon,
        copy: meta.copy,
        anchor: meta.anchor,
        hidden: !row.visible,
      };
    }),
    { id: 'footer', ...FIXED.footer, copy: 'footer' },
  ];
  const item = [...identity, ...page].find((i) => i.id === active) ?? identity[0];
  const errorCount = (id: ItemId) => Object.keys(errors).filter((k) => itemOf(k) === id).length;
  const props: SectionProps = { draft, update, errors };

  return (
    <div className="pb-28">
      <PageHeader
        eyebrow="Administration"
        title="Site content"
        subtitle="Every word and picture on the public site — in English and Hindi. Leave a Hindi line blank to show the English."
        actions={
          <a href="/" target="_blank" rel="noopener noreferrer">
            <Button variant="outline" icon={<ExternalLink className="size-4" />}>
              View site
            </Button>
          </a>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        <nav className="lg:sticky lg:top-6 lg:self-start" aria-label="Site content sections">
          <RailGroup title="Identity" items={identity} active={active} onSelect={setActive} draft={draft} errorCount={errorCount} />
          <RailGroup title="Home page, top to bottom" items={page} active={active} onSelect={setActive} draft={draft} errorCount={errorCount} />
        </nav>

        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <SectionHeader
                item={item}
                draft={draft}
                onToggle={
                  item.hidden !== undefined
                    ? () => update((d) => void (d.layout = completeLayout(d.layout).map((r) => (r.id === item.id ? { ...r, visible: !r.visible } : r))))
                    : undefined
                }
              />
              <Editor id={item.id} copy={item.copy} {...props} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {dirty && (
          <motion.div
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="fixed inset-x-4 bottom-5 z-40 mx-auto flex max-w-2xl items-center gap-3 rounded-full bg-ink py-2.5 pr-2.5 pl-6 text-paper shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--color-ink)_80%,transparent)] lg:left-[288px]"
          >
            <span className="relative flex size-2.5 shrink-0">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brass opacity-70" />
              <span className="relative inline-flex size-2.5 rounded-full bg-brass" />
            </span>
            <span className="flex-1 truncate text-[13.5px]">
              Unpublished changes <span className="hidden text-paper/45 sm:inline">· ⌘S to publish</span>
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="text-paper hover:bg-paper/10"
              icon={<RotateCcw className="size-3.5" />}
              onClick={() => {
                setDraft(structuredClone(saved!));
                setErrors({});
              }}
            >
              Discard
            </Button>
            <Button size="sm" variant="brass" icon={<UploadCloud className="size-4" />} loading={save.isPending} onClick={publish}>
              Publish changes
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Editor({ id, copy, ...props }: SectionProps & { id: ItemId; copy?: CopySectionId }) {
  switch (id) {
    case 'brand':
      return <BrandEditor {...props} />;
    case 'theme':
      return <ThemeEditor {...props} />;
    case 'seo':
      return <SeoEditor {...props} />;
    case 'layout':
      return <LayoutEditor {...props} />;
    case 'company':
      return <ContactSection {...props} />;
    case 'hero':
      return <HeroSection {...props} />;
    case 'story':
      return <StorySection {...props} />;
    case 'faq':
      return <FaqSection {...props} />;
    case 'footer':
      return <FooterSection {...props} />;
    default:
      return copy ? <CopyFields section={copy} {...props} /> : null;
  }
}

function RailGroup({
  title,
  items,
  active,
  onSelect,
  draft,
  errorCount,
}: {
  title: string;
  items: RailItem[];
  active: ItemId;
  onSelect: (id: ItemId) => void;
  draft: SiteContent;
  errorCount: (id: ItemId) => number;
}) {
  return (
    <div className="mb-5">
      <div className="mb-2 px-3 text-[11px] font-semibold tracking-[0.14em] text-mute uppercase">{title}</div>
      <ul className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        {items.map((it) => {
          const Icon = it.icon;
          const on = it.id === active;
          const edits = it.copy ? editedCount(draft, it.copy) : 0;
          const problems = errorCount(it.id);
          return (
            <li key={it.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(it.id)}
                aria-current={on}
                className={cn(
                  'relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors',
                  on ? 'text-paper' : 'text-umber hover:bg-ink/[0.04]',
                )}
              >
                {on && (
                  <motion.span
                    layoutId="site-rail"
                    className="absolute inset-0 rounded-xl bg-ink"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon className={cn('relative size-4 shrink-0', on ? 'text-brass-light' : 'text-mute')} />
                <span className={cn('relative flex-1 truncate', it.hidden && 'line-through decoration-1 opacity-50')}>{it.label}</span>
                {it.hidden && <EyeOff className={cn('relative size-3.5', on ? 'text-paper/50' : 'text-mute')} />}
                {problems > 0 ? (
                  <span className="relative rounded-full bg-rust px-1.5 text-[10.5px] font-semibold text-paper">{problems}</span>
                ) : (
                  edits > 0 && (
                    <span
                      className={cn(
                        'relative rounded-full px-1.5 text-[10.5px] font-semibold',
                        on ? 'bg-paper/15 text-brass-light' : 'bg-brass/20 text-brass-deep',
                      )}
                    >
                      {edits}
                    </span>
                  )
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SectionHeader({ item, draft, onToggle }: { item: RailItem; draft: SiteContent; onToggle?: () => void }) {
  const Icon = item.icon;
  const brand = resolveBrand(draft.brand);
  return (
    <div className="grain relative mb-5 overflow-hidden rounded-[28px] bg-ink px-6 py-6 text-paper md:px-8">
      <div className="absolute -top-16 -right-10 size-56 rounded-full bg-brass/25 blur-3xl" />
      <img src={brand.markUrl} alt="" aria-hidden className="pointer-events-none absolute -right-6 -bottom-8 h-36 w-auto opacity-[0.07]" />
      <div className="relative flex flex-wrap items-center gap-4">
        <motion.span
          initial={{ rotate: -12, scale: 0.7 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="grid size-12 place-items-center rounded-2xl bg-paper/[0.08] text-brass-light"
        >
          <Icon className="size-6" strokeWidth={1.6} />
        </motion.span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[24px] leading-tight">{item.label}</h2>
          <p className="mt-0.5 text-[13px] text-paper/60">{item.description}</p>
        </div>
        <div className="flex items-center gap-2">
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              className={cn(
                'rounded-full px-3.5 py-2 text-[12.5px] font-medium transition',
                item.hidden ? 'bg-paper/10 text-paper/70 hover:bg-paper/15' : 'bg-moss/90 text-paper hover:bg-moss',
              )}
            >
              {item.hidden ? 'Hidden — show it' : 'Shown on the page'}
            </button>
          )}
          {item.anchor && !item.hidden && (
            <HeaderLink href={`/#${item.anchor}`}>
              <ExternalLink className="size-3.5" /> On site
            </HeaderLink>
          )}
        </div>
      </div>
    </div>
  );
}

function HeaderLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-full border border-paper/15 px-3.5 py-2 text-[12.5px] text-paper/80 transition hover:border-brass-light hover:text-paper"
    >
      {children}
    </a>
  );
}
