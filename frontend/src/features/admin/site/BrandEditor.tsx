import { useRef, useState, type DragEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ImageUp, Loader2, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useUploadSiteAsset } from '@/api/admin';
import { Input } from '@/components/ui/Field';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/cn';
import { DEFAULT_BRAND, resolveBrand } from '@/site/useSite';
import type { SiteContent } from '@/types/api';
import { Panel, type SectionProps } from './parts';

type AssetKey = Exclude<keyof SiteContent['brand'], 'wordmark'>;

const SLOTS: { key: AssetKey; label: string; hint: string; dark?: boolean; wide?: boolean }[] = [
  { key: 'logoUrl', label: 'Logo', hint: 'Horizontal, for light backgrounds — the app sidebar on phones, sign-in.', wide: true },
  {
    key: 'logoLightUrl',
    label: 'Logo on dark',
    hint: 'Horizontal, for dark backgrounds — the site header over photos, footer, app sidebar.',
    dark: true,
    wide: true,
  },
  { key: 'stackedUrl', label: 'Stacked logo', hint: 'Mark above the name — for welcome screens.' },
  { key: 'stackedLightUrl', label: 'Stacked on dark', hint: 'Stacked, for dark backgrounds.', dark: true },
  { key: 'markUrl', label: 'Mark', hint: 'The “M” on its own — onboarding and small spaces.' },
  { key: 'faviconUrl', label: 'Browser icon', hint: 'Square PNG, at least 64×64 — shown in the browser tab.' },
];

/** Brand artwork and the footer word; each image can be uploaded or reset to the built-in file. */
export function BrandEditor({ draft, update, errors }: SectionProps) {
  const brand = resolveBrand(draft.brand);
  return (
    <div className="space-y-5">
      <BrandPreview draft={draft} />
      <Panel title="Artwork" subtitle="PNG, JPG or WebP up to 10 MB. Transparent PNGs look best. Changes show on the site once you publish.">
        <div className="grid gap-4 md:grid-cols-2">
          {SLOTS.map((slot, i) => (
            <AssetSlot
              key={slot.key}
              index={i}
              label={slot.label}
              hint={slot.hint}
              dark={slot.dark}
              wide={slot.wide}
              value={draft.brand[slot.key]}
              shown={brand[slot.key]}
              error={errors[`brand.${slot.key}`]}
              onChange={(url) => update((d) => void (d.brand[slot.key] = url))}
            />
          ))}
        </div>
      </Panel>
      <Panel title="Footer wordmark" subtitle="The large word across the bottom of every public page. It rises in letter by letter.">
        <Input
          label="Word"
          value={draft.brand.wordmark}
          maxLength={40}
          error={errors['brand.wordmark']}
          onChange={(e) => update((d) => void (d.brand.wordmark = e.target.value))}
        />
        <div className="grain mt-4 overflow-hidden rounded-[22px] bg-ink px-6 pt-8 pb-4">
          <motion.div key={draft.brand.wordmark} className="flex font-display text-[clamp(44px,8vw,96px)] leading-[0.8] tracking-tight text-paper/[0.12]">
            {[...(draft.brand.wordmark || DEFAULT_BRAND.wordmark)].map((char, i) => (
              <motion.span
                key={i}
                className="inline-block whitespace-pre"
                initial={{ y: '40%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: i * 0.04, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              >
                {char}
              </motion.span>
            ))}
          </motion.div>
        </div>
      </Panel>
    </div>
  );
}

/** The header on a photo, the light header and a browser tab — with the artwork as it will appear. */
function BrandPreview({ draft }: { draft: SiteContent }) {
  const brand = resolveBrand(draft.brand);
  return (
    <Panel title="Preview" subtitle="How the artwork sits in the site header and the browser tab.">
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-[20px]">
          <img src={draft.hero.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-ink/55" />
          <div className="relative flex items-center justify-between px-5 py-6">
            <img src={brand.logoLightUrl} alt="" className="h-7 w-auto" />
            <span className="rounded-full bg-brass px-3 py-1.5 text-[11px] font-semibold text-ink">Start investing</span>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-[20px] border border-ink/[0.07] bg-paper px-5 py-6">
          <img src={brand.logoUrl} alt="" className="h-7 w-auto" />
          <span className="rounded-full bg-ink px-3 py-1.5 text-[11px] font-semibold text-paper">Start investing</span>
        </div>
      </div>
      <div className="mt-3 flex items-end gap-1 rounded-t-2xl bg-dune/70 px-3 pt-2.5">
        <div className="flex max-w-[260px] items-center gap-2 rounded-t-xl bg-paper px-3.5 py-2 text-[12px] text-ink shadow-sm">
          <img src={brand.faviconUrl} alt="" className="size-4 rounded-sm object-contain" />
          <span className="truncate">MittiMoney · Co-own India’s most coveted…</span>
        </div>
        <div className="px-3 py-2 text-[12px] text-mute">+</div>
      </div>
    </Panel>
  );
}

function AssetSlot({
  label,
  hint,
  dark,
  wide,
  value,
  shown,
  error,
  index,
  onChange,
}: {
  label: string;
  hint: string;
  dark?: boolean;
  wide?: boolean;
  value: string;
  shown: string;
  error?: string;
  index: number;
  onChange: (url: string) => void;
}) {
  const upload = useUploadSiteAsset();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const custom = !!value.trim();

  const send = async (file?: File) => {
    if (!file) return;
    try {
      onChange(await upload.mutateAsync(file));
      toast.success(`${label} uploaded`, { description: 'Publish to put it live.' });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void send(e.dataTransfer.files?.[0]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className={cn(wide && 'md:col-span-2 xl:col-span-1')}
    >
      <div className="mb-1.5 flex items-center justify-between">
        <span className="flex items-center gap-2 text-[13px] font-medium text-umber">
          {label}
          <span className={cn('rounded-full px-2 py-0.5 text-[10.5px] font-semibold', custom ? 'bg-brass/20 text-brass-deep' : 'bg-ink/[0.06] text-mute')}>
            {custom ? 'Custom' : 'Built-in'}
          </span>
        </span>
        {custom && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] text-mute transition hover:bg-ink/5 hover:text-ink"
          >
            <RotateCcw className="size-3" /> Built-in
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          'group relative grid h-36 w-full place-items-center overflow-hidden rounded-[20px] border-2 border-dashed transition-all',
          dark ? 'grain bg-ink' : 'bg-[repeating-conic-gradient(#efe9da_0%_25%,#faf7f1_0%_50%)] bg-[length:18px_18px]',
          over ? 'scale-[1.02] border-brass' : 'border-transparent hover:border-brass/50',
          error && 'border-rust',
        )}
        aria-label={`Upload ${label}`}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={shown}
            src={shown}
            alt=""
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: upload.isPending ? 0.3 : 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.35 }}
            className="max-h-20 max-w-[80%] object-contain"
          />
        </AnimatePresence>
        <span
          className={cn(
            'absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[12px] font-medium opacity-0 backdrop-blur transition group-hover:opacity-100',
            dark ? 'bg-paper/15 text-paper' : 'bg-ink/80 text-paper',
            (over || upload.isPending) && 'opacity-100',
          )}
        >
          {upload.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <ImageUp className="size-3.5" />}
          {upload.isPending ? 'Uploading…' : over ? 'Drop to upload' : 'Click or drop an image'}
        </span>
      </button>
      <p className={cn('mt-1.5 text-[12px]', error ? 'text-rust' : 'text-mute')}>{error ?? hint}</p>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => void send(e.target.files?.[0] ?? undefined)} />
    </motion.div>
  );
}

/** Upload-or-link field for one image (used for the hero background). */
export function ImageField({
  label,
  hint,
  value,
  error,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  error?: string;
  onChange: (url: string) => void;
}) {
  const upload = useUploadSiteAsset();
  const input = useRef<HTMLInputElement>(null);
  const send = async (file?: File) => {
    if (!file) return;
    try {
      onChange(await upload.mutateAsync(file));
      toast.success('Image uploaded', { description: 'Publish to put it live.' });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <div>
      <div className="mb-1.5 text-[13px] font-medium text-umber">{label}</div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="group relative h-24 w-36 shrink-0 overflow-hidden rounded-2xl bg-ink"
          aria-label={`Upload ${label}`}
        >
          {value && <img src={value} alt="" className={cn('size-full object-cover transition', upload.isPending && 'opacity-30')} />}
          <span className="absolute inset-0 grid place-items-center bg-ink/40 text-paper opacity-0 transition group-hover:opacity-100">
            {upload.isPending ? <Loader2 className="size-5 animate-spin" /> : <ImageUp className="size-5" />}
          </span>
        </button>
        <div className="flex-1">
          <Input aria-label={label} value={value} error={error} hint={hint} onChange={(e) => onChange(e.target.value.trim())} />
        </div>
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => void send(e.target.files?.[0] ?? undefined)} />
    </div>
  );
}
