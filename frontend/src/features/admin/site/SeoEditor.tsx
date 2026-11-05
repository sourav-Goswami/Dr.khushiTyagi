import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, ExternalLink, Globe, MessageCircle, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Input, Textarea } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { plain } from '@/lib/rich';
import { resolveBrand } from '@/site/useSite';
import type { SiteContent, SiteSeo } from '@/types/api';
import { ImageField } from './BrandEditor';
import { Panel, type SectionProps } from './parts';

const EMPTY: SiteSeo = { siteName: '', title: null, description: null, shareImageUrl: '', googleVerification: '', bingVerification: '' };

type Lang = 'en' | 'hi';

/** What search results and shared links show — the same rules the server applies (seo/application/SeoService). */
function resolved(draft: SiteContent, lang: Lang) {
  const seo = { ...EMPTY, ...draft.seo };
  const pick = (t?: { en: string; hi?: string } | null) => (lang === 'hi' && t?.hi?.trim() ? t.hi.trim() : (t?.en ?? '').trim());
  const siteName = seo.siteName.trim() || 'MittiMoney';
  const tagline = plain(`${pick(draft.hero.taglineLead)} ${pick(draft.hero.taglineAccent)}`)
    .replace(/\s+/g, ' ')
    .trim();
  return {
    siteName,
    title: pick(seo.title) || `${siteName} · ${tagline}`,
    description: pick(seo.description) || plain(pick(draft.hero.subtitle)).replace(/\s+/g, ' ').trim(),
    image: seo.shareImageUrl || draft.hero.imageUrl,
  };
}

/**
 * How the site appears in Google and in link previews (WhatsApp, LinkedIn, X…), with live previews, plus the
 * codes that prove ownership to Google Search Console and Bing. Offering pages describe themselves from their own
 * name, place, photos and return; this sets the home page and the site's name.
 */
export function SeoEditor({ draft, update, errors }: SectionProps) {
  const seo = { ...EMPTY, ...draft.seo };
  const [lang, setLang] = useState<Lang>('en');
  const view = resolved(draft, lang);
  const set = (fn: (s: SiteSeo) => void) =>
    update((d) => {
      const next = { ...EMPTY, ...d.seo };
      fn(next);
      d.seo = next;
    });
  const text = (key: 'title' | 'description', which: Lang, value: string) =>
    set((s) => void (s[key] = { en: s[key]?.en ?? '', hi: s[key]?.hi ?? '', [which]: value }));
  const fallback = resolved({ ...draft, seo: { ...seo, title: null, description: null } }, lang);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
        <Panel title="Search result" subtitle="The home page in Google. Leave a line blank to use the hero's words.">
          <div className="space-y-4">
            <Input
              label="Site name"
              hint="Ends every page's title, e.g. “Aangan Vatika — Greater Noida · MittiMoney”."
              placeholder="MittiMoney"
              maxLength={40}
              value={seo.siteName}
              error={errors['seo.siteName']}
              onChange={(e) => set((s) => void (s.siteName = e.target.value))}
            />
            <div className="grid gap-4 md:grid-cols-2">
              {(['en', 'hi'] as const).map((which) => (
                <div key={which} className="space-y-1.5" onFocus={() => setLang(which)}>
                  <Input
                    label={which === 'en' ? 'Title · English' : 'Title · हिन्दी'}
                    placeholder={resolved({ ...draft, seo: { ...seo, title: null } }, which).title}
                    maxLength={300}
                    value={seo.title?.[which] ?? ''}
                    error={errors[`seo.title.${which}`]}
                    onChange={(e) => text('title', which, e.target.value)}
                  />
                  <Meter value={resolved(draft, which).title.length} good={[30, 60]} max={70} />
                </div>
              ))}
            </div>
            <div className="grid gap-4">
              {(['en', 'hi'] as const).map((which) => (
                <div key={which} className="space-y-1.5" onFocus={() => setLang(which)}>
                  <Textarea
                    label={which === 'en' ? 'Description · English' : 'Description · हिन्दी'}
                    placeholder={resolved({ ...draft, seo: { ...seo, description: null } }, which).description}
                    rows={3}
                    maxLength={300}
                    value={seo.description?.[which] ?? ''}
                    error={errors[`seo.description.${which}`]}
                    onChange={(e) => text('description', which, e.target.value)}
                  />
                  <Meter value={resolved(draft, which).description.length} good={[110, 160]} max={160} />
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
          <LangSwitch lang={lang} onChange={setLang} />
          <GooglePreview draft={draft} view={view} usingFallback={view.title === fallback.title} />
          <SharePreview view={view} />
        </div>
      </div>

      <Panel title="Link preview image" subtitle="Shown when the home page is shared on WhatsApp, LinkedIn, X or Facebook. Offerings use their first photo.">
        <ImageField
          label="Share image"
          value={seo.shareImageUrl}
          error={errors['seo.shareImageUrl']}
          hint="A wide photo works best (1200 × 630). Leave empty to use the hero picture. Cropped to fit automatically."
          onChange={(url) => set((s) => void (s.shareImageUrl = url))}
        />
      </Panel>

      <SearchConsole seo={seo} errors={errors} set={set} />
    </div>
  );
}

function LangSwitch({ lang, onChange }: { lang: Lang; onChange: (lang: Lang) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="eyebrow text-mute">Live preview</span>
      <div className="relative flex rounded-full bg-ink/[0.05] p-1">
        {(['en', 'hi'] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => onChange(l)}
            aria-pressed={lang === l}
            className={cn('relative rounded-full px-3 py-1 text-[12.5px] font-medium transition', lang === l ? 'text-paper' : 'text-umber')}
          >
            {lang === l && (
              <motion.span layoutId="seo-lang" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
            )}
            <span className="relative">{l === 'en' ? 'English' : 'हिन्दी'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Search engines cut titles near 60 characters and descriptions near 160. */
function Meter({ value, good, max }: { value: number; good: [number, number]; max: number }) {
  const ok = value >= good[0] && value <= good[1];
  const long = value > max;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
        <motion.div
          className={cn('h-full rounded-full', ok ? 'bg-moss' : long ? 'bg-rust' : 'bg-amber-ink')}
          animate={{ width: `${Math.min(100, (value / max) * 100)}%` }}
          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
        />
      </div>
      <span className={cn('w-28 text-right text-[11.5px] tabular-nums', ok ? 'text-moss' : long ? 'text-rust' : 'text-amber-ink')}>
        {value} · {ok ? 'just right' : long ? 'gets cut off' : 'a bit short'}
      </span>
    </div>
  );
}

function GooglePreview({ draft, view, usingFallback }: { draft: SiteContent; view: ReturnType<typeof resolved>; usingFallback: boolean }) {
  const favicon = resolveBrand(draft.brand).faviconUrl;
  const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  return (
    <PreviewCard icon={<Search className="size-3.5" />} label="Search result">
      {/* A search engine's own look, so it stays the same whatever the site's theme. */}
      <div className="rounded-2xl bg-white p-4 font-[Arial,sans-serif] shadow-[0_1px_6px_rgba(32,33,36,0.18)]">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-[#f1f3f4] ring-1 ring-black/5">
            <img src={favicon} alt="" className="size-4" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] text-[#202124]">{view.siteName}</div>
            <div className="truncate text-[11.5px] text-[#4d5156]">{location.host} › …</div>
          </div>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view.title + view.description} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            <div className="mt-2 text-[19px] leading-snug text-[#1a0dab] hover:underline">{clip(view.title, 62)}</div>
            <p className="mt-1 text-[13px] leading-[1.55] text-[#4d5156]">{clip(view.description, 158)}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      {usingFallback && <p className="mt-2 text-[11.5px] text-mute">Using the hero's headline — type a title to set your own.</p>}
    </PreviewCard>
  );
}

function SharePreview({ view }: { view: ReturnType<typeof resolved> }) {
  return (
    <PreviewCard icon={<MessageCircle className="size-3.5" />} label="Shared on WhatsApp">
      <div className="rounded-2xl bg-[#efeae2] p-3">
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="ml-auto max-w-[330px] rounded-xl rounded-tr-sm bg-[#d9fdd3] p-1 font-[system-ui,sans-serif] shadow-sm"
        >
          <div className="overflow-hidden rounded-lg bg-[#c9f0c2]/60">
            <motion.img
              key={view.image}
              src={view.image}
              alt=""
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="aspect-[1200/630] w-full object-cover"
            />
            <div className="px-2.5 py-2">
              <div className="line-clamp-2 text-[13px] leading-snug font-semibold text-[#111b21]">{view.title}</div>
              <div className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#3b4a54]">{view.description}</div>
              <div className="mt-1 text-[11px] text-[#667781]">{location.host}</div>
            </div>
          </div>
          <div className="px-2 pt-1.5 pb-1 text-[13px] text-[#027eb5] underline decoration-[#027eb5]/40">{location.origin}/</div>
        </motion.div>
      </div>
    </PreviewCard>
  );
}

function PreviewCard({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-umber">
        {icon} {label}
      </div>
      {children}
    </div>
  );
}

// ------------------------------------------------------------------ search console

/** Accepts the code, or the whole `<meta … content="…">` tag the consoles hand out. */
function verificationCode(value: string) {
  return (value.match(/content=["']([^"']+)["']/)?.[1] ?? value).trim();
}

function SearchConsole({ seo, errors, set }: { seo: SiteSeo; errors: SectionProps['errors']; set: (fn: (s: SiteSeo) => void) => void }) {
  const sitemap = `${location.origin}/sitemap.xml`;
  const steps: { title: string; body: ReactNode }[] = [
    {
      title: 'Prove you own the site',
      body: 'In Google Search Console add a “URL prefix” property for this address, pick “HTML tag”, and paste the tag below. Bing works the same way.',
    },
    { title: 'Publish', body: 'The code goes live on every page as soon as you publish. Then press “Verify” in the console.' },
    {
      title: 'Hand over the sitemap',
      body: (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          Submit <CopyChip text={sitemap} /> under Sitemaps. It lists every offering in English and Hindi and updates itself.
        </span>
      ),
    },
  ];
  return (
    <Panel
      title="Search engines"
      subtitle="Connect Google and Bing so they find every offering quickly and show you how people search for you."
      action={
        <a
          href="https://search.google.com/search-console"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink/[0.05] px-3 py-1.5 text-[12.5px] font-medium text-umber transition hover:bg-ink/[0.08]"
        >
          <Globe className="size-3.5" /> Search Console <ExternalLink className="size-3" />
        </a>
      }
    >
      <ol className="mb-5 grid gap-3 md:grid-cols-3">
        {steps.map((step, i) => (
          <motion.li
            key={step.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="rounded-2xl border border-ink/[0.07] bg-paper p-4"
          >
            <span className="grid size-7 place-items-center rounded-full bg-brass/15 font-display text-[14px] text-brass-deep">{i + 1}</span>
            <div className="mt-2 text-[13.5px] font-medium text-ink">{step.title}</div>
            <div className="mt-1 text-[12.5px] leading-relaxed text-mute">{step.body}</div>
          </motion.li>
        ))}
      </ol>
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Google verification code"
          placeholder="Paste the tag or just its code"
          value={seo.googleVerification}
          error={errors['seo.googleVerification']}
          onChange={(e) => set((s) => void (s.googleVerification = verificationCode(e.target.value)))}
        />
        <Input
          label="Bing verification code"
          placeholder="Paste the tag or just its code"
          value={seo.bingVerification}
          error={errors['seo.bingVerification']}
          onChange={(e) => set((s) => void (s.bingVerification = verificationCode(e.target.value)))}
        />
      </div>
    </Panel>
  );
}

function CopyChip({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            window.setTimeout(() => setDone(false), 1500);
          },
          () => toast.error('Copy it by hand: ' + text),
        );
      }}
      className="inline-flex max-w-full items-center gap-1 rounded-md bg-ink/[0.06] px-1.5 py-0.5 text-left font-mono text-[11.5px] break-all text-ink transition hover:bg-ink/[0.1]"
    >
      {text}
      {done ? <Check className="size-3 text-moss" /> : <Copy className="size-3 text-mute" />}
    </button>
  );
}
