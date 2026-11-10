import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Maximize2, Monitor, Smartphone, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { I18nContext } from '@/i18n/context';
import { dictionaries, type Locale } from '@/i18n/locales';
import { useLocalized, useMessages } from '@/i18n';
import { plain, rich } from '@/lib/rich';
import { useSection } from '@/site/useSite';
import type { AnswerValues, FormContent, FormPlacement, FormStatus } from '@/types/api';
import { FormExperience } from '@/forms/FormExperience';
import { PlacedFields } from '@/forms/PlacedFields';
import { checkAnswers, requiredWording } from '@/forms/logic';
import { Segmented } from './controls';

const pretend = () => new Promise<void>((resolve) => setTimeout(resolve, 700));

/** The form as people will see it, updating while you edit — in English or Hindi, on a phone or a desktop. */
export function Preview({ content, placement, status, slug }: { content: FormContent; placement?: FormPlacement; status: FormStatus; slug: string }) {
  const [lang, setLang] = useState<Locale>('en');
  const [device, setDevice] = useState<'phone' | 'desktop'>('phone');
  const [full, setFull] = useState(false);

  return (
    <div className="rounded-[26px] border border-ink/[0.07] bg-paper p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12px] font-medium tracking-wide text-umber/80 uppercase">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-glow opacity-70" />
            <span className="relative inline-flex size-2 rounded-full bg-moss" />
          </span>
          Live preview
        </div>
        <div className="flex items-center gap-1.5">
          <Segmented
            layoutId="preview-lang"
            value={lang}
            onChange={setLang}
            items={[
              { value: 'en', label: 'EN' },
              { value: 'hi', label: 'हिं' },
            ]}
          />
          {!placement && (
            <Segmented
              layoutId="preview-device"
              value={device}
              onChange={setDevice}
              items={[
                { value: 'phone', label: <Smartphone className="size-3.5" aria-label="Phone" /> },
                { value: 'desktop', label: <Monitor className="size-3.5" aria-label="Desktop" /> },
              ]}
            />
          )}
        </div>
      </div>

      <I18nContext.Provider value={{ locale: lang, m: dictionaries[lang] }}>
        <div className="mt-4">
          {placement === 'CALLBACK' ? (
            <CallbackReplica fields={content.fields} />
          ) : placement === 'SIGNUP' ? (
            <SignupReplica fields={content.fields} />
          ) : device === 'phone' ? (
            <PhoneFrame>
              <FormExperience
                key={`${content.settings.layout}-${content.settings.theme}`}
                content={content}
                status={status === 'CLOSED' ? 'CLOSED' : 'OPEN'}
                onSubmit={pretend}
                embedded
              />
            </PhoneFrame>
          ) : (
            <DesktopFrame slug={slug}>
              <FormExperience
                key={`${content.settings.layout}-${content.settings.theme}`}
                content={content}
                status={status === 'CLOSED' ? 'CLOSED' : 'OPEN'}
                onSubmit={pretend}
                embedded
              />
            </DesktopFrame>
          )}
        </div>
        {!placement && (
          <Button variant="outline" size="sm" className="mt-3 w-full" icon={<Maximize2 className="size-3.5" />} onClick={() => setFull(true)}>
            Try it full screen
          </Button>
        )}
        {full &&
          createPortal(
            <AnimatePresence>
              <motion.div className="fixed inset-0 z-[120] overflow-y-auto bg-cream" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
                <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/[0.07] bg-cream/85 px-5 backdrop-blur">
                  <span className="text-[13px] text-mute">Preview — nothing you send here is saved</span>
                  <button
                    type="button"
                    onClick={() => setFull(false)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] text-paper"
                  >
                    <X className="size-4" /> Close
                  </button>
                </div>
                <div className="h-[calc(100dvh-56px)]">
                  <FormExperience content={content} status={status === 'CLOSED' ? 'CLOSED' : 'OPEN'} onSubmit={pretend} embedded />
                </div>
              </motion.div>
            </AnimatePresence>,
            document.body,
          )}
      </I18nContext.Provider>
    </div>
  );
}

function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[360px] rounded-[46px] bg-ink p-[9px] shadow-[0_40px_80px_-40px_rgba(21,17,13,0.7)]">
      <div className="relative h-[680px] overflow-hidden rounded-[38px] bg-cream">
        <div className="absolute top-2 left-1/2 z-40 h-6 w-24 -translate-x-1/2 rounded-full bg-ink" />
        <div className="h-full overflow-y-auto pt-6 [scrollbar-width:none]">{children}</div>
      </div>
    </div>
  );
}

/** A 1100px-wide browser window, scaled down to fit the column. */
function DesktopFrame({ slug, children }: { slug: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.38);
  const width = 1100;
  const height = 760;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full overflow-hidden rounded-xl shadow-[0_30px_60px_-36px_rgba(21,17,13,0.6)]" style={{ height: (height + 36) * scale }}>
      <div style={{ width, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <div className="flex h-9 items-center gap-2 bg-ink px-4">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
          <span className="ml-4 flex-1 rounded-md bg-paper/10 px-3 py-1 text-[13px] text-paper/60">mittimoney.com/f/{slug}</span>
        </div>
        <div className="overflow-y-auto bg-cream" style={{ height }}>
          {children}
        </div>
      </div>
    </div>
  );
}

const darkInput =
  'h-12 w-full rounded-2xl border border-paper/15 bg-paper/[0.06] px-4 text-[15px] text-paper placeholder:text-paper/35 outline-none transition focus:border-brass focus:bg-paper/[0.1]';

/** The home page's contact card, exactly as the site draws it. */
function CallbackReplica({ fields }: { fields: FormContent['fields'] }) {
  const t = useSection('contact');
  const tx = useLocalized();
  const m = useMessages();
  const [answers, setAnswers] = useState<AnswerValues>({});
  const [errors, setErrors] = useState<Record<string, { message?: string }>>({});
  const [sent, setSent] = useState(false);
  const text = (key: string, fallback: string) => {
    const f = fields.find((x) => x.system === key);
    return tx(f?.placeholder) || tx(f?.label) || requiredWording(fallback, f?.required);
  };
  return (
    <div className="grain relative overflow-hidden rounded-[28px] bg-ink p-4">
      <div className="rounded-[24px] border border-paper/10 bg-paper/[0.04] p-5 text-paper backdrop-blur-xl">
        <div className="font-display text-xl">{rich(t.formTitle)}</div>
        <p className="mt-1 text-[13px] text-paper/50">{rich(t.formSubtitle)}</p>
        <div className="mt-5 space-y-3">
          <PlacedFields
            fields={fields}
            skin="dark"
            answers={answers}
            onAnswers={setAnswers}
            errors={errors}
            renderSystem={(key) =>
              key === 'message' ? (
                <textarea placeholder={text('message', plain(t.message))} rows={3} className={cn(darkInput, 'h-auto py-3')} />
              ) : (
                <input placeholder={text(key, plain(t[key as 'name' | 'email' | 'phone']))} className={darkInput} />
              )
            }
          />
        </div>
        <Button
          variant="light"
          size="lg"
          className="mt-5 w-full"
          icon={sent ? <Check className="size-4" /> : undefined}
          onClick={() => {
            const found = checkAnswers(fields, answers, m.forms);
            setErrors(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, { message: v }])));
            setSent(Object.keys(found).length === 0);
          }}
        >
          {rich(t.submit, { links: false })}
        </Button>
      </div>
    </div>
  );
}

/** The sign-up form, as the create-account page draws it. */
function SignupReplica({ fields }: { fields: FormContent['fields'] }) {
  const m = useMessages();
  const t = m.auth;
  const tx = useLocalized();
  const [answers, setAnswers] = useState<AnswerValues>({});
  const [errors, setErrors] = useState<Record<string, { message?: string }>>({});
  const label = (key: string, fallback: string) => {
    const f = fields.find((x) => x.system === key);
    return tx(f?.label) || requiredWording(fallback, f?.required);
  };
  const hint = (key: string, fallback: string) => tx(fields.find((f) => f.system === key)?.placeholder) || fallback;
  const system: Record<string, ReactNode> = {
    fullName: <Input label={label('fullName', t.fullName)} placeholder={hint('fullName', t.fullNamePlaceholder)} />,
    email: <Input label={label('email', t.email)} type="email" placeholder={hint('email', t.emailPlaceholder)} />,
    phone: <Input label={label('phone', t.mobile)} type="tel" placeholder={hint('phone', t.mobilePlaceholder)} />,
    password: <Input label={label('password', t.password)} type="password" placeholder={hint('password', t.newPasswordPlaceholder)} hint={t.passwordHint} />,
  };
  return (
    <div className="max-h-[720px] overflow-y-auto rounded-[28px] bg-cream p-6">
      <div className="eyebrow text-brass-deep">{t.signupEyebrow}</div>
      <div className="mt-2 font-display text-3xl text-ink">{t.signupTitle}</div>
      <div className="mt-6 space-y-5">
        <PlacedFields fields={fields} skin="light" answers={answers} onAnswers={setAnswers} errors={errors} renderSystem={(key) => system[key]} />
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            const found = checkAnswers(fields, answers, m.forms);
            setErrors(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, { message: v }])));
          }}
        >
          {t.createAccount}
        </Button>
      </div>
    </div>
  );
}
