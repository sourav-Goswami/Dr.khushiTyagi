import { useEffect, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Languages } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FieldShell, Input, Select } from '@/components/ui/Field';
import { compactRupees, rupees } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { PropertyDetail, PropertyType, PropertyUpsert } from '@/types/api';
import { FormatPreview, FormatToolbar } from '@/components/ui/RichEditing';
import { useFormatting } from '@/components/ui/formatting';
import { dictionaries } from '@/i18n/locales';

const TYPES: PropertyType[] = ['APARTMENT', 'VILLA', 'PENTHOUSE', 'FARMHOUSE', 'BUNGALOW', 'COMMERCIAL', 'LAND'];

/** Type and the standard tags are fixed words, so their Hindi comes from the dictionary rather than the form. */
const { en: EN, hi: HI } = dictionaries;
const STANDARD_TAGS = Object.keys(EN.propertyTag);

const optionalNumber = z.preprocess((v) => (v === '' || v === null || Number.isNaN(v) ? undefined : Number(v)), z.number().nonnegative().optional());
const requiredNumber = (min: number, message: string) =>
  z.preprocess((v) => (v === '' ? undefined : Number(v)), z.number({ error: 'Required' }).min(min, message));

const schema = z
  .object({
    name: z.string().trim().min(3, 'Give the offering a name'),
    tagline: z.string().max(255).optional(),
    description: z.string().max(20000).optional(),
    locality: z.string().trim().min(2, 'Required'),
    city: z.string().trim().min(2, 'Required'),
    state: z.string().trim().min(2, 'Required'),
    type: z.enum(TYPES as [PropertyType, ...PropertyType[]]),
    tag: z.string().max(30).optional(),
    grossYield: requiredNumber(0, '0 or more'),
    promisedReturn: requiredNumber(0, '0 or more'),
    termMonths: requiredNumber(1, 'At least 1 month'),
    targetMultiple: optionalNumber,
    holdingPeriodYears: requiredNumber(1, 'At least 1 year'),
    areaSqft: optionalNumber,
    bedrooms: optionalNumber,
    bathrooms: optionalNumber,
    tenant: z.string().max(160).optional(),
    monthlyRent: optionalNumber,
    featured: z.boolean(),
    highlightsText: z.string().optional(),
    assetValue: requiredNumber(100000, 'At least ₹1,00,000'),
    totalUnits: requiredNumber(1, 'At least 1 unit'),
    minUnits: requiredNumber(1, 'At least 1 unit'),
    // Hindi versions (optional; blank shows the English)
    hiName: z.string().max(160).optional(),
    hiTagline: z.string().max(255).optional(),
    hiDescription: z.string().max(20000).optional(),
    hiLocality: z.string().max(120).optional(),
    hiCity: z.string().max(80).optional(),
    hiState: z.string().max(80).optional(),
    hiTenant: z.string().max(160).optional(),
    hiHighlightsText: z.string().optional(),
  })
  .refine((v) => v.minUnits <= v.totalUnits, { path: ['minUnits'], message: 'Cannot exceed total units' })
  .refine((v) => v.termMonths <= 120, { path: ['termMonths'], message: 'At most 120 months' });

type FormValues = z.input<typeof schema>;
type ParsedValues = z.output<typeof schema>;

function defaults(detail?: PropertyDetail): FormValues {
  const p = detail?.summary;
  return {
    name: p?.name ?? '',
    tagline: p?.tagline ?? '',
    description: detail?.description ?? '',
    locality: p?.locality ?? '',
    city: p?.city ?? 'Gurugram',
    state: p?.state ?? 'Haryana',
    type: p?.type ?? 'APARTMENT',
    tag: p?.tag ?? '',
    grossYield: p?.grossYield ?? '',
    promisedReturn: p?.promisedReturn ?? 20,
    termMonths: p?.termMonths ?? 12,
    targetMultiple: detail?.targetMultiple ?? '',
    holdingPeriodYears: p?.holdingPeriodYears ?? 5,
    areaSqft: p?.areaSqft ?? '',
    bedrooms: p?.bedrooms ?? '',
    bathrooms: p?.bathrooms ?? '',
    tenant: detail?.tenant ?? '',
    monthlyRent: detail?.monthlyRent ?? '',
    featured: p?.featured ?? false,
    highlightsText: detail?.highlights.join('\n') ?? '',
    assetValue: p?.assetValue ?? '',
    totalUnits: p?.totalUnits ?? '',
    minUnits: p?.minUnits ?? '',
    hiName: p?.hi?.name ?? '',
    hiTagline: p?.hi?.tagline ?? '',
    hiDescription: detail?.hi?.description ?? '',
    hiLocality: p?.hi?.locality ?? '',
    hiCity: p?.hi?.city ?? '',
    hiState: p?.hi?.state ?? '',
    hiTenant: detail?.hi?.tenant ?? '',
    hiHighlightsText: detail?.hi?.highlights.join('\n') ?? '',
  };
}

const lines = (text?: string) =>
  (text ?? '')
    .split('\n')
    .map((h) => h.trim())
    .filter(Boolean)
    .slice(0, 12);

/** The Hindi fields an offering has, for the translation meter. */
const HINDI_FIELDS = ['hiName', 'hiTagline', 'hiLocality', 'hiCity', 'hiState', 'hiDescription', 'hiHighlightsText', 'hiTenant'] as const;

function toUpsert(v: ParsedValues): PropertyUpsert {
  const blank = (s?: string) => (s && s.trim() ? s.trim() : undefined);
  return {
    name: v.name,
    tagline: blank(v.tagline),
    description: blank(v.description),
    locality: v.locality,
    city: v.city,
    state: v.state,
    type: v.type,
    tag: blank(v.tag),
    grossYield: v.grossYield,
    promisedReturn: v.promisedReturn,
    termMonths: v.termMonths,
    targetMultiple: v.targetMultiple,
    holdingPeriodYears: v.holdingPeriodYears,
    areaSqft: v.areaSqft || undefined,
    bedrooms: v.bedrooms,
    bathrooms: v.bathrooms,
    tenant: blank(v.tenant),
    monthlyRent: v.monthlyRent || undefined,
    featured: v.featured,
    highlights: lines(v.highlightsText),
    assetValue: v.assetValue,
    totalUnits: v.totalUnits,
    minUnits: v.minUnits,
    hi: {
      name: blank(v.hiName),
      tagline: blank(v.hiTagline),
      description: blank(v.hiDescription),
      locality: blank(v.hiLocality),
      city: blank(v.hiCity),
      state: blank(v.hiState),
      tenant: blank(v.hiTenant),
      highlights: lines(v.hiHighlightsText),
    },
  };
}

interface PropertyFormProps {
  detail?: PropertyDetail;
  saving: boolean;
  termsLocked: boolean;
  serverErrors?: Record<string, string>;
  onSubmit: (body: PropertyUpsert) => void;
}

export function PropertyForm({ detail, saving, termsLocked, serverErrors, onSubmit }: PropertyFormProps) {
  const form = useForm<FormValues, unknown, ParsedValues>({ resolver: zodResolver(schema), defaultValues: defaults(detail) });
  const e = form.formState.errors;
  const [assetValue, totalUnits, minUnits] = useWatch({ control: form.control, name: ['assetValue', 'totalUnits', 'minUnits'] });
  const unitPrice = Number(assetValue) / Number(totalUnits);
  const validPrice = Number.isFinite(unitPrice) && unitPrice > 0;
  const hindi = useWatch({ control: form.control, name: HINDI_FIELDS });
  const [type, tag] = useWatch({ control: form.control, name: ['type', 'tag'] });
  const translated = hindi.filter((v) => typeof v === 'string' && v.trim()).length;
  const pair = (en: keyof FormValues, hi: keyof FormValues) => ({ en: form.register(en), hi: form.register(hi) });
  // Fields that take bold / italic / gold / links also show a live preview, so they follow what's typed.
  const formatted = (en: keyof FormValues, hi: keyof FormValues) => ({
    ...pair(en, hi),
    // eslint-disable-next-line react-hooks/incompatible-library -- watch() re-renders on each keystroke, which the live preview needs
    formatting: { en: String(form.watch(en) ?? ''), hi: String(form.watch(hi) ?? '') },
  });

  useEffect(() => {
    form.reset(defaults(detail));
  }, [detail?.summary.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Server paths for the Hindi block are `hi.name`, `hi.highlights[0]`…; the form keeps them flat (`hiName`).
    const toField = (path: string) =>
      path.startsWith('hi.')
        ? (`hi${path.slice(3, 4).toUpperCase()}${path.slice(4).replace(/\[\d+\]$/, '')}`.replace('hiHighlights', 'hiHighlightsText') as keyof FormValues)
        : (path.replace(/^highlights.*/, 'highlightsText') as keyof FormValues);
    Object.entries(serverErrors ?? {}).forEach(([field, message]) => form.setError(toField(field), { message }));
  }, [serverErrors, form]);

  return (
    <form onSubmit={form.handleSubmit((v) => onSubmit(toUpsert(v)))} className="space-y-6" noValidate>
      <Card className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl">The asset</h2>
            <p className="mt-1 text-sm text-mute">Customer-facing text in English and Hindi. Leave a Hindi field blank to show the English.</p>
          </div>
          <TranslationMeter done={translated} total={HINDI_FIELDS.length} />
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Bilingual
            label="Name"
            className="md:col-span-2"
            error={e.name?.message ?? e.hiName?.message}
            placeholder="The Crest · Residence 22F"
            {...pair('name', 'hiName')}
          />
          <Bilingual
            label="Tagline"
            className="md:col-span-2"
            error={e.tagline?.message ?? e.hiTagline?.message}
            placeholder="One line that sells the address"
            {...formatted('tagline', 'hiTagline')}
          />
          <div className="flex flex-col gap-2">
            <Select label="Type" options={TYPES.map((t) => ({ value: t, label: EN.propertyType[t] }))} {...form.register('type')} />
            <AutoHindi value={type ? HI.propertyType[type] : undefined} note="Automatic" />
          </div>
          <div className="flex flex-col gap-2">
            <Input label="Tag" placeholder="Trophy, Leased, New…" list="standard-tags" error={e.tag?.message} {...form.register('tag')} />
            <datalist id="standard-tags">
              {STANDARD_TAGS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <AutoHindi
              value={tag?.trim() ? HI.propertyTag[tag.trim()] : undefined}
              note={!tag?.trim() ? 'Automatic for standard tags' : HI.propertyTag[tag.trim()] ? 'Automatic' : 'Shown as typed — pick a suggested tag for Hindi'}
            />
          </div>
          <Bilingual label="Locality" stacked error={e.locality?.message ?? e.hiLocality?.message} {...pair('locality', 'hiLocality')} />
          <Bilingual label="City" stacked error={e.city?.message ?? e.hiCity?.message} {...pair('city', 'hiCity')} />
          <Bilingual label="State" stacked error={e.state?.message ?? e.hiState?.message} {...pair('state', 'hiState')} />
          <Input label="Area (sq.ft)" type="number" error={e.areaSqft?.message} {...form.register('areaSqft')} />
          <Input label="Bedrooms" type="number" {...form.register('bedrooms')} />
          <Input label="Bathrooms" type="number" {...form.register('bathrooms')} />
          <Bilingual
            label="Description"
            className="md:col-span-2"
            multiline
            rows={6}
            error={e.description?.message ?? e.hiDescription?.message}
            {...formatted('description', 'hiDescription')}
            bullets
          />
          <Bilingual
            label="Highlights (one per line)"
            className="md:col-span-2"
            multiline
            rows={4}
            hint="Same order in both languages"
            placeholder={'Private terrace pool\nTenanted on a 5-year lock-in'}
            {...formatted('highlightsText', 'hiHighlightsText')}
          />
          <label className="flex items-center gap-3 text-[14px] text-umber md:col-span-2">
            <input type="checkbox" className="size-4 accent-[var(--color-ink)]" {...form.register('featured')} /> Feature on the home page
          </label>
        </div>
      </Card>

      <Card className="p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl">Offering terms</h2>
            <p className="mt-1 text-sm text-mute">Unit price = asset value ÷ total units. Locked once investors subscribe.</p>
          </div>
          {validPrice && (
            <div className="rounded-2xl bg-ink px-4 py-3 text-right text-paper">
              <div className="text-[11px] text-paper/55">Unit price · min ticket</div>
              <div className="font-display text-lg text-brass-light">
                {rupees(unitPrice)} · {compactRupees(unitPrice * (Number(minUnits) || 0))}
              </div>
            </div>
          )}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Input label="Asset value (₹)" type="number" disabled={termsLocked} error={e.assetValue?.message} {...form.register('assetValue')} />
          <Input label="Total units" type="number" disabled={termsLocked} error={e.totalUnits?.message} {...form.register('totalUnits')} />
          <Input label="Minimum units" type="number" disabled={termsLocked} error={e.minUnits?.message} {...form.register('minUnits')} />
        </div>
      </Card>

      <Card className="p-6 md:p-8">
        <h2 className="font-display text-2xl">Returns & income</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Input
            label="Guaranteed return (% a year)"
            type="number"
            step="0.5"
            error={e.promisedReturn?.message}
            hint={<DailyReturnHint rate={form.watch('promisedReturn')} />}
            {...form.register('promisedReturn')}
          />
          <Input
            label="Term (months)"
            type="number"
            hint="Earns daily for this long, then matures into the balance"
            error={e.termMonths?.message}
            {...form.register('termMonths')}
          />
          <Input
            label="Rental yield (%)"
            type="number"
            step="0.1"
            hint="Shown for information"
            error={e.grossYield?.message}
            {...form.register('grossYield')}
          />
          <Input label="Target multiple (×)" type="number" step="0.1" {...form.register('targetMultiple')} />
          <Input label="Holding period (years)" type="number" error={e.holdingPeriodYears?.message} {...form.register('holdingPeriodYears')} />
          <Bilingual label="Tenant" className="md:col-span-2" error={e.tenant?.message ?? e.hiTenant?.message} {...formatted('tenant', 'hiTenant')} />
          <Input label="Monthly rent (₹)" type="number" {...form.register('monthlyRent')} />
        </div>
      </Card>

      <div className="sticky bottom-4 z-10 flex justify-end">
        <Button type="submit" size="lg" loading={saving} className="shadow-2xl">
          {detail ? 'Save changes' : 'Create draft offering'}
        </Button>
      </div>
    </form>
  );
}

/** Turns the annual rate into what a ₹10 lakh investment is credited each night, as the manager types. */
function DailyReturnHint({ rate }: { rate: unknown }) {
  const r = Number(rate);
  if (!(r > 0)) return <>Credited daily on the amount invested</>;
  return (
    <>
      ₹10 L earns <span className="font-medium text-moss">₹{(Math.floor((1_000_000 * r) / 365) / 100).toFixed(2)}/day</span>
    </>
  );
}

const control =
  'w-full rounded-2xl border border-ink/12 bg-paper pr-4 pl-12 text-[15px] text-ink placeholder:text-mute/60 outline-none transition-all ' +
  'hover:border-ink/25 focus:border-brass focus:ring-4 focus:ring-brass/15 aria-[invalid=true]:border-rust';

type Registration = ReturnType<ReturnType<typeof useForm<FormValues, unknown, ParsedValues>>['register']>;

/** The Hindi of a fixed word (type, standard tag), shown under its English field like the other हि boxes but read-only. */
function AutoHindi({ value, note }: { value?: string; note: string }) {
  return (
    <div className="flex h-12 items-center gap-3 rounded-2xl border border-dashed border-ink/12 bg-sand/40 pr-4 pl-3">
      <span className="rounded-md bg-brass/25 px-1.5 py-0.5 text-[10px] font-semibold text-brass-deep">हि</span>
      <motion.span
        key={value ?? '—'}
        lang="hi"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={cn('min-w-0 flex-1 truncate text-[15px]', value ? 'text-ink' : 'text-mute/60')}
      >
        {value ?? '—'}
      </motion.span>
      <span className="shrink-0 text-[11.5px] text-mute">{note}</span>
    </div>
  );
}

/** An English field and its Hindi version side by side, tagged EN / हि like the Site content editor. */
function Bilingual({
  label,
  hint,
  error,
  placeholder,
  multiline,
  rows,
  stacked,
  className,
  en,
  hi,
  formatting,
  bullets,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  /** English above Hindi, for half-width fields. */
  stacked?: boolean;
  className?: string;
  en: Registration;
  hi: Registration;
  /** The current English and Hindi text, for fields that take formatting (toolbar + preview). */
  formatting?: { en: string; hi: string };
  /** Long text: offer bullet points and preview paragraphs. */
  bullets?: boolean;
}) {
  const { groupProps, run } = useFormatting();
  const field = (lang: 'en' | 'hi', registration: Registration) => {
    const props = {
      ...registration,
      lang,
      'aria-label': `${label} (${lang === 'en' ? 'English' : 'Hindi'})`,
      'aria-invalid': lang === 'en' && !!error,
      placeholder: lang === 'en' ? placeholder : 'हिन्दी में (वैकल्पिक)',
    };
    return (
      <div className="relative">
        <span
          className={cn(
            'pointer-events-none absolute left-3 rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
            multiline ? 'top-3.5' : 'top-1/2 -translate-y-1/2',
            lang === 'en' ? 'bg-ink text-paper' : 'bg-brass/25 text-brass-deep',
          )}
        >
          {lang === 'en' ? 'EN' : 'हि'}
        </span>
        {multiline ? (
          <textarea rows={rows ?? 3} className={cn(control, 'py-3 leading-relaxed')} {...props} />
        ) : (
          <input className={cn(control, 'h-12')} {...props} />
        )}
      </div>
    );
  };
  return (
    <FieldShell label={formatting ? undefined : label} hint={hint} error={error} className={cn('group/fmt', className)}>
      {formatting && (
        <div className="flex min-h-6 items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-umber">{label}</span>
          <FormatToolbar
            run={run}
            multiline={bullets}
            className="opacity-0 transition-opacity duration-300 group-hover/fmt:opacity-70 group-focus-within/fmt:opacity-100"
          />
        </div>
      )}
      <div className={cn('grid gap-2', !stacked && 'md:grid-cols-2')} {...(formatting ? groupProps : {})}>
        {field('en', en)}
        {field('hi', hi)}
      </div>
      {formatting && <FormatPreview values={formatting} multiline={bullets} />}
    </FieldShell>
  );
}

/** A ring that fills as the Hindi version of the offering is written. */
function TranslationMeter({ done, total }: { done: number; total: number }) {
  const progress = total ? done / total : 0;
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-sand/70 py-2 pr-4 pl-2" title="Hindi fields filled in">
      <div className="relative grid size-11 place-items-center">
        <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
          <circle cx="20" cy="20" r={radius} fill="none" stroke="currentColor" strokeWidth="3.5" className="text-ink/[0.08]" />
          <motion.circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            className={progress === 1 ? 'text-moss' : 'text-brass'}
            strokeDasharray={circumference}
            animate={{ strokeDashoffset: circumference * (1 - progress) }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </svg>
        <Languages className="size-4 text-umber" />
      </div>
      <div className="leading-tight">
        <div className="text-[13px] font-semibold text-ink">
          हिन्दी · {done}/{total}
        </div>
        <div className="text-[11.5px] text-mute">{progress === 1 ? 'Fully translated' : 'Hindi fields filled'}</div>
      </div>
    </div>
  );
}
