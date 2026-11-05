import { useState } from 'react';
import { motion } from 'motion/react';
import { Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Input } from '@/components/ui/Field';
import { Tabs } from '@/components/ui/Tabs';
import type { LocalizedText, SiteContent } from '@/types/api';
import { ImageField } from './BrandEditor';
import { CopyFields } from './CopyFields';
import { Bilingual, ListEditor, Panel, PreviewLine, type SectionProps } from './parts';
import { rich } from '@/lib/rich';

export function ContactSection({ draft, update, errors }: SectionProps) {
  const c = draft.company;
  return (
    <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <Panel title="Company & contact" subtitle="Shown in the contact section and the footer of every public page.">
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Company name" value={c.name} error={errors['company.name']} onChange={(e) => update((d) => void (d.company.name = e.target.value))} />
          <Input
            label="Email"
            type="email"
            leading={<Mail className="size-4" />}
            value={c.email}
            error={errors['company.email']}
            onChange={(e) => update((d) => void (d.company.email = e.target.value))}
          />
          <Input
            label="Phone"
            leading={<Phone className="size-4" />}
            value={c.phone}
            error={errors['company.phone']}
            hint="As it should read, e.g. +91 92184 67500"
            onChange={(e) => update((d) => void (d.company.phone = e.target.value))}
          />
          <Input
            label="WhatsApp number"
            leading={<MessageCircle className="size-4" />}
            value={c.whatsapp}
            error={errors['company.whatsapp']}
            hint="Digits with country code, e.g. 919218467500. Leave blank to hide."
            onChange={(e) => update((d) => void (d.company.whatsapp = e.target.value.replace(/\D/g, '')))}
          />
        </div>
        <Bilingual
          className="mt-4"
          label="Office address"
          multiline
          value={c.address}
          errors={errors}
          path="company.address"
          onChange={(v) => update((d) => void (d.company.address = v))}
        />
        <Input
          className="mt-4"
          label="Map link"
          leading={<MapPin className="size-4" />}
          value={c.mapUrl}
          error={errors['company.mapUrl']}
          hint="Optional Google Maps link — the address becomes clickable."
          onChange={(e) => update((d) => void (d.company.mapUrl = e.target.value.trim()))}
        />
      </Panel>
      <Panel title="How it looks" subtitle="Contact section on the home page.">
        <div className="grain space-y-2.5 rounded-[22px] bg-ink p-5 text-paper">
          <PreviewLine icon={<MapPin className="size-4" />} label="Visit us">
            {c.address.en || '—'}
          </PreviewLine>
          <PreviewLine icon={<Mail className="size-4" />} label="Email">
            {c.email || '—'}
          </PreviewLine>
          <PreviewLine icon={<Phone className="size-4" />} label="Call">
            {c.phone || '—'}
          </PreviewLine>
          {c.whatsapp && (
            <PreviewLine icon={<MessageCircle className="size-4" />} label="WhatsApp">
              wa.me/{c.whatsapp}
            </PreviewLine>
          )}
        </div>
      </Panel>
    </div>
  );
}

export function HeroSection({ draft, update, errors }: SectionProps) {
  const h = draft.hero;
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const pick = (t: LocalizedText) => (lang === 'hi' && t.hi.trim() ? t.hi : t.en);
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="First screen" subtitle="The first thing every visitor sees.">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-[0.6fr_1.4fr]">
              <Bilingual
                label="Badge label"
                value={h.badgeLabel}
                errors={errors}
                path="hero.badgeLabel"
                onChange={(v) => update((d) => void (d.hero.badgeLabel = v))}
                stacked
              />
              <Bilingual
                label="Badge text"
                value={h.badge}
                errors={errors}
                path="hero.badge"
                onChange={(v) => update((d) => void (d.hero.badge = v))}
                stacked
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Bilingual
                label="Tagline — first line"
                value={h.taglineLead}
                errors={errors}
                path="hero.taglineLead"
                onChange={(v) => update((d) => void (d.hero.taglineLead = v))}
                stacked
              />
              <Bilingual
                label="Tagline — second line (gold)"
                value={h.taglineAccent}
                errors={errors}
                path="hero.taglineAccent"
                onChange={(v) => update((d) => void (d.hero.taglineAccent = v))}
                stacked
              />
            </div>
            <Bilingual
              label="Intro paragraph"
              hint="Wrap one phrase in **double asterisks** to make it stand out."
              multiline
              value={h.subtitle}
              errors={errors}
              path="hero.subtitle"
              onChange={(v) => update((d) => void (d.hero.subtitle = v))}
            />
            <ImageField
              label="Background image"
              value={h.imageUrl}
              error={errors['hero.imageUrl']}
              hint="Click the picture to upload a wide, high-resolution photo, or paste an https:// link."
              onChange={(url) => update((d) => void (d.hero.imageUrl = url))}
            />
          </div>
        </Panel>

        <div className="xl:sticky xl:top-6 xl:self-start">
          <Panel
            title="Live preview"
            action={
              <Tabs
                value={lang}
                onChange={setLang}
                layoutId="hero-preview-lang"
                items={[
                  { value: 'en', label: 'EN' },
                  { value: 'hi', label: 'हि' },
                ]}
              />
            }
          >
            <div className="grain relative aspect-[4/3] overflow-hidden rounded-[22px] bg-ink text-paper">
              {h.imageUrl && <img src={h.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_40%,color-mix(in_srgb,var(--color-ink)_35%,transparent),color-mix(in_srgb,var(--color-ink)_90%,transparent))]" />
              <div className="relative flex h-full flex-col justify-end p-6" lang={lang}>
                <div className="mb-3 inline-flex max-w-full items-center gap-2 self-start rounded-full border border-brass/30 bg-paper/[0.06] py-1 pr-3 pl-1 backdrop-blur">
                  <span className="shrink-0 rounded-full bg-gradient-to-r from-brass-light to-brass px-2 py-0.5 text-[9.5px] font-semibold text-ink">
                    {rich(pick(h.badgeLabel))}
                  </span>
                  <span className="truncate text-[10.5px] text-paper/90">{rich(pick(h.badge))}</span>
                </div>
                <motion.div
                  key={`${pick(h.taglineLead)}|${pick(h.taglineAccent)}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-display text-[34px] leading-[0.98] tracking-[-0.02em]"
                >
                  <div>{rich(pick(h.taglineLead))}</div>
                  <div className="text-gradient-brass">{rich(pick(h.taglineAccent))}</div>
                </motion.div>
                <p className="mt-3 line-clamp-3 text-[11.5px] leading-relaxed text-paper/70 [&_.rich-b]:text-paper">
                  {rich(pick(h.subtitle), { links: false })}
                </p>
              </div>
            </div>
          </Panel>
        </div>
      </div>
      <CopyFields
        section="hero"
        title="Buttons, carousel & stats"
        subtitle="Everything else on the first screen."
        draft={draft}
        update={update}
        errors={errors}
      />
    </div>
  );
}

export function StorySection({ draft, update, errors }: SectionProps) {
  return (
    <div className="space-y-5">
      <CopyFields section="story" title="Heading" draft={draft} update={update} errors={errors} />
      <ListEditor
        title="Our story"
        subtitle="The timeline in the “Our story” section, top to bottom."
        items={draft.story}
        addLabel="Add milestone"
        max={12}
        onAdd={() => update((d) => void d.story.push({ year: String(new Date().getFullYear()), title: { en: '', hi: '' }, body: { en: '', hi: '' } }))}
        onMove={(from, to) => update((d) => void d.story.splice(to, 0, ...d.story.splice(from, 1)))}
        onRemove={(i) => update((d) => void d.story.splice(i, 1))}
        render={(item, i) => (
          <div className="grid gap-4 md:grid-cols-[110px_1fr]">
            <Input label="Year" value={item.year} error={errors[`story[${i}].year`]} onChange={(e) => update((d) => void (d.story[i].year = e.target.value))} />
            <div className="space-y-4">
              <Bilingual
                label="Title"
                value={item.title}
                errors={errors}
                path={`story[${i}].title`}
                onChange={(v) => update((d) => void (d.story[i].title = v))}
              />
              <Bilingual
                label="Text"
                multiline
                value={item.body}
                errors={errors}
                path={`story[${i}].body`}
                onChange={(v) => update((d) => void (d.story[i].body = v))}
              />
            </div>
          </div>
        )}
      />
    </div>
  );
}

export function FaqSection({ draft, update, errors }: SectionProps) {
  return (
    <div className="space-y-5">
      <CopyFields section="faq" title="Heading" draft={draft} update={update} errors={errors} />
      <ListEditor
        title="Questions & answers"
        subtitle="The FAQ on the home page, in this order. The first one opens by default."
        items={draft.faq}
        addLabel="Add question"
        max={30}
        onAdd={() => update((d) => void d.faq.push({ q: { en: '', hi: '' }, a: { en: '', hi: '' } }))}
        onMove={(from, to) => update((d) => void d.faq.splice(to, 0, ...d.faq.splice(from, 1)))}
        onRemove={(i) => update((d) => void d.faq.splice(i, 1))}
        render={(item, i) => (
          <div className="space-y-4">
            <Bilingual label="Question" value={item.q} errors={errors} path={`faq[${i}].q`} onChange={(v) => update((d) => void (d.faq[i].q = v))} />
            <Bilingual label="Answer" multiline value={item.a} errors={errors} path={`faq[${i}].a`} onChange={(v) => update((d) => void (d.faq[i].a = v))} />
          </div>
        )}
      />
    </div>
  );
}

export function FooterSection({ draft, update, errors }: SectionProps) {
  const links: [keyof SiteContent['social'], string][] = [
    ['instagram', 'Instagram'],
    ['linkedin', 'LinkedIn'],
    ['youtube', 'YouTube'],
    ['x', 'X (Twitter)'],
    ['facebook', 'Facebook'],
  ];
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Footer" subtitle="The line under the logo at the bottom of every public page.">
          <Bilingual
            label="Tagline"
            multiline
            value={draft.footerTagline}
            errors={errors}
            path="footerTagline"
            onChange={(v) => update((d) => void (d.footerTagline = v))}
          />
        </Panel>
        <Panel title="Social links" subtitle="Only the ones you fill in appear in the footer.">
          <div className="space-y-3">
            {links.map(([key, label]) => (
              <Input
                key={key}
                label={label}
                leading={<Globe className="size-4" />}
                placeholder="https://"
                value={draft.social[key]}
                error={errors[`social.${key}`]}
                onChange={(e) => update((d) => void (d.social[key] = e.target.value.trim()))}
              />
            ))}
          </div>
        </Panel>
      </div>
      <CopyFields
        section="footer"
        title="Columns & links"
        subtitle="Column titles, link names and the small print."
        draft={draft}
        update={update}
        errors={errors}
      />
    </div>
  );
}
