import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useCaptureLead, useSiteContent } from '@/api/public';
import { toProblem } from '@/lib/http';
import { cn } from '@/lib/cn';
import { useLocalized, useMessages, type Messages } from '@/i18n';
import { useI18n } from '@/i18n/context';
import { PlacedFields } from '@/forms/PlacedFields';
import { usePlacedFields, withPlacedRules } from '@/forms/placed';
import { answerErrorsFrom, answersToSend, requiredWording } from '@/forms/logic';
import type { AnswerValues } from '@/types/api';
import { useSection } from '@/site/useSite';
import { track } from '@/analytics/tracker';
import { plain, rich } from '@/lib/rich';

const buildSchema = (v: Messages['validation']) =>
  z.object({
    name: z.string().trim().min(2, v.name),
    email: z.email(v.email),
    phone: z
      .string()
      .trim()
      .regex(/^(\+?[0-9 ]{10,15})?$/, v.phone)
      .optional(),
    message: z.string().max(2000).optional(),
    answers: z.record(z.string(), z.any()).optional(),
  });
type Values = z.infer<ReturnType<typeof buildSchema>>;

const darkInput =
  'h-12 w-full rounded-2xl border border-paper/15 bg-paper/[0.06] px-4 text-[15px] text-paper placeholder:text-paper/35 outline-none transition focus:border-brass focus:bg-paper/[0.1]';

export function ContactCta() {
  const messages = useMessages();
  const t = useSection('contact');
  const capture = useCaptureLead();
  const { data: site } = useSiteContent();
  const tx = useLocalized();
  const company = site?.company;
  const { locale } = useI18n();
  // The questions come from Admin → Forms → Request a call; until they load it's the four fields below.
  const fields = usePlacedFields('CALLBACK');
  const rules = useRef({ fields, messages });
  useEffect(() => {
    rules.current = { fields, messages };
  });
  const resolver: Resolver<Values> = (values, context, options) =>
    zodResolver(withPlacedRules(buildSchema(rules.current.messages.validation), rules.current.fields, rules.current.messages.forms))(
      values,
      context,
      options,
    ) as ReturnType<Resolver<Values>>;
  const form = useForm<Values>({ resolver });
  const answers = (useWatch({ control: form.control, name: 'answers' }) ?? {}) as AnswerValues;
  const errors = form.formState.errors;
  const fieldText = (key: string, fallback: string) => {
    const field = fields.find((f) => f.system === key);
    return tx(field?.placeholder) || tx(field?.label) || requiredWording(fallback, field?.required);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const { answers: given, ...lead } = values;
      await capture.mutateAsync({ ...lead, answers: answersToSend(fields, (given ?? {}) as AnswerValues), type: 'CALLBACK', locale });
      track('LEAD_SUBMITTED');
      form.reset();
      toast.success(t.success);
    } catch (error) {
      const problem = toProblem(error);
      Object.entries(answerErrorsFrom(problem.errors)).forEach(([id, message]) => form.setError(`answers.${id}` as 'answers', { message }));
      ['name', 'email', 'phone', 'message'].forEach((key) => {
        const message = problem.errors?.[key];
        if (message) form.setError(key as 'name', { message });
      });
      toast.error(problem.detail);
    }
  });

  return (
    <section id="contact" className="grain relative overflow-hidden bg-ink px-6 py-16 text-paper md:px-10 md:py-24">
      <motion.div
        className="absolute top-1/2 left-1/2 size-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/[0.06]"
        animate={{ rotate: 360 }}
        transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
      >
        <span className="absolute top-0 left-1/2 size-3 -translate-x-1/2 rounded-full bg-brass" />
      </motion.div>
      <div className="relative z-10 mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <h2 className="font-display text-[clamp(38px,5.4vw,84px)] leading-[0.95] tracking-[-0.03em]">
            {rich(t.titleLine1)}
            <br />
            <span className="text-gradient-brass">{rich(t.titleLine2)}</span>
          </h2>
          <p className="mt-7 max-w-md text-[16px] leading-relaxed text-paper/65">{rich(t.body)}</p>
          <Link to="/signup" className="mt-9 inline-block">
            <Button variant="brass" size="lg" iconRight={<ArrowUpRight className="size-5" />}>
              {rich(t.cta, { links: false })}
            </Button>
          </Link>
          {company && (
            <div className="mt-12 grid max-w-xl gap-3 sm:grid-cols-2">
              <ContactTile icon={<MapPin className="size-4" />} label={plain(t.visit)} href={company.mapUrl || undefined} wide index={0}>
                {rich(tx(company.address), { links: false })}
              </ContactTile>
              <ContactTile icon={<Mail className="size-4" />} label={plain(t.write)} href={`mailto:${company.email}`} index={1}>
                {company.email}
              </ContactTile>
              <ContactTile icon={<Phone className="size-4" />} label={plain(t.call)} href={`tel:${company.phone.replace(/\s/g, '')}`} index={2}>
                {company.phone}
              </ContactTile>
              {company.whatsapp && (
                <ContactTile icon={<MessageCircle className="size-4" />} label={plain(t.whatsapp)} href={`https://wa.me/${company.whatsapp}`} wide index={3}>
                  {rich(t.whatsappCta, { links: false })}
                </ContactTile>
              )}
            </div>
          )}
        </div>
        <form onSubmit={onSubmit} className="rounded-[32px] border border-paper/10 bg-paper/[0.04] p-7 backdrop-blur-xl md:p-9" noValidate>
          <div className="font-display text-2xl">{rich(t.formTitle)}</div>
          <p className="mt-1 text-[14px] text-paper/50">{rich(t.formSubtitle)}</p>
          <div className="mt-7 space-y-3">
            <PlacedFields
              fields={fields}
              skin="dark"
              answers={answers}
              onAnswers={(next) => form.setValue('answers', next, { shouldValidate: form.formState.isSubmitted })}
              errors={errors.answers as Partial<Record<string, { message?: string }>> | undefined}
              renderSystem={(key) => {
                switch (key) {
                  case 'name':
                    return (
                      <input
                        placeholder={fieldText('name', plain(t.name))}
                        className={cn(darkInput, errors.name && 'border-rust')}
                        {...form.register('name')}
                      />
                    );
                  case 'email':
                    return (
                      <input
                        placeholder={fieldText('email', plain(t.email))}
                        type="email"
                        className={cn(darkInput, errors.email && 'border-rust')}
                        {...form.register('email')}
                      />
                    );
                  case 'phone':
                    return (
                      <input
                        placeholder={fieldText('phone', plain(t.phone))}
                        type="tel"
                        className={cn(darkInput, errors.phone && 'border-rust')}
                        {...form.register('phone')}
                      />
                    );
                  case 'message':
                    return (
                      <textarea
                        placeholder={fieldText('message', plain(t.message))}
                        rows={3}
                        className={cn(darkInput, 'h-auto py-3', errors.message && 'border-rust')}
                        {...form.register('message')}
                      />
                    );
                  default:
                    return null;
                }
              }}
            />
          </div>
          <Button
            type="submit"
            variant="light"
            size="lg"
            className="mt-5 w-full"
            loading={capture.isPending}
            icon={capture.isSuccess ? <Check className="size-4" /> : undefined}
          >
            {rich(t.submit, { links: false })}
          </Button>
        </form>
      </div>
    </section>
  );
}

function ContactTile({
  icon,
  label,
  href,
  wide,
  index,
  children,
}: {
  icon: ReactNode;
  label: string;
  href?: string;
  wide?: boolean;
  index: number;
  children: ReactNode;
}) {
  const external = href?.startsWith('http');
  return (
    <motion.a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: 0.1 + index * 0.08, duration: 0.6 }}
      whileHover={{ y: -3 }}
      className={cn(
        'group flex gap-3 rounded-2xl border border-paper/10 bg-paper/[0.04] p-4 backdrop-blur transition-colors hover:border-brass/50 hover:bg-paper/[0.07]',
        wide && 'sm:col-span-2',
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brass/15 text-brass-light transition group-hover:bg-brass group-hover:text-ink">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] tracking-wide text-paper/45 uppercase">{label}</span>
        <span className="mt-0.5 block text-[14px] leading-snug text-paper/85">{children}</span>
      </span>
    </motion.a>
  );
}
