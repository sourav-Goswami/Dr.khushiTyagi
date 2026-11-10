import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { homeFor, useLogin, useRegister } from '@/api/auth';
import { track } from '@/analytics/tracker';
import { toProblem } from '@/lib/http';
import { LanguageToggle, useLocalized, useMessages, type Messages } from '@/i18n';
import { useI18n } from '@/i18n/context';
import { PlacedFields } from '@/forms/PlacedFields';
import { usePlacedFields, withPlacedRules } from '@/forms/placed';
import { answerErrorsFrom, answersToSend, requiredWording } from '@/forms/logic';
import type { AnswerValues } from '@/types/api';

const loginSchema = (v: Messages['validation']) =>
  z.object({
    email: z.email(v.email),
    password: z.string().min(1, v.enterPassword),
  });

const signupSchema = (v: Messages['validation']) =>
  z.object({
    fullName: z.string().trim().min(2, v.name),
    email: z.email(v.email),
    phone: z
      .string()
      .trim()
      .regex(/^(\+?[0-9 ]{10,15})?$/, v.phone)
      .optional(),
    password: z.string().min(8, v.min8).regex(/[a-z]/, v.lowercase).regex(/[A-Z]/, v.uppercase).regex(/\d/, v.digit),
    answers: z.record(z.string(), z.any()).optional(),
  });

type LoginValues = z.infer<ReturnType<typeof loginSchema>>;
type SignupValues = z.infer<ReturnType<typeof signupSchema>>;

function AuthScreen({ mode }: { mode: 'login' | 'signup' }) {
  const t = useMessages().auth;
  const quote = mode === 'login' ? { title: t.loginQuoteTitle, body: t.loginQuoteBody } : { title: t.signupQuoteTitle, body: t.signupQuoteBody };
  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1.05fr_1fr]">
      <div className="grain relative hidden overflow-hidden bg-ink lg:block">
        <motion.img
          src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1800&q=80&auto=format&fit=crop"
          alt=""
          className="absolute inset-0 size-full object-cover"
          initial={{ scale: 1.15 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/20 to-ink/90" />
        <div className="relative z-10 flex h-full flex-col justify-between p-12">
          <Logo light />
          <div>
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.6 }}
              >
                <h2 className="max-w-md font-display text-5xl leading-[1.05] text-paper">{quote.title}</h2>
                <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-paper/70">{quote.body}</p>
              </motion.div>
            </AnimatePresence>
            <div className="mt-10 flex items-center gap-6 text-[13px] text-paper/60">
              <span className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-brass" /> {t.spvAudited}
              </span>
              <span>{t.dailyPayouts}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-20">
        <div className="flex items-center justify-between lg:justify-end">
          <Logo className="lg:hidden" />
          <LanguageToggle layoutId="lang-auth" />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <AnimatePresence mode="wait">
            <motion.div key={mode} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.4 }}>
              {mode === 'login' ? <LoginForm /> : <SignupForm />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function PasswordToggle({ visible, onToggle }: { visible: boolean; onToggle: () => void }) {
  const t = useMessages().auth;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="pointer-events-auto absolute top-[38px] right-4 text-mute hover:text-ink"
      aria-label={visible ? t.hidePassword : t.showPassword}
    >
      {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
  );
}

function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const messages = useMessages();
  const t = messages.auth;
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema(messages.validation)) });
  const from = (location.state as { from?: string } | null)?.from;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const user = await login.mutateAsync(values);
      toast.success(t.welcomeBack(user.fullName.split(' ')[0]));
      navigate(from ?? homeFor(user), { replace: true });
    } catch (error) {
      toast.error(toProblem(error).detail);
    }
  });

  return (
    <>
      <div className="eyebrow text-brass-deep">{t.loginEyebrow}</div>
      <h1 className="mt-3 font-display text-4xl text-ink">{t.loginTitle}</h1>
      <p className="mt-2 text-mute">{t.loginSubtitle}</p>
      <form onSubmit={onSubmit} className="mt-10 space-y-5" noValidate>
        <Input
          label={t.email}
          type="email"
          autoComplete="email"
          placeholder={t.emailPlaceholder}
          error={form.formState.errors.email?.message}
          {...form.register('email')}
        />
        <div className="relative">
          <Input
            label={t.password}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            error={form.formState.errors.password?.message}
            {...form.register('password')}
          />
          <PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={login.isPending} iconRight={<ArrowRight className="size-4" />}>
          {t.signIn}
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-mute">
        {t.newHere}{' '}
        <Link to="/signup" className="font-medium text-ink underline decoration-brass decoration-2 underline-offset-4">
          {t.createAccountLink}
        </Link>
      </p>
    </>
  );
}

function SignupForm() {
  const navigate = useNavigate();
  const register = useRegister();
  const messages = useMessages();
  const t = messages.auth;
  const [showPassword, setShowPassword] = useState(false);
  const tx = useLocalized();
  const { locale } = useI18n();
  // The questions come from Admin → Forms → Sign up; until they load it's the four fields below.
  const fields = usePlacedFields('SIGNUP');
  const rules = useRef({ fields, messages });
  useEffect(() => {
    rules.current = { fields, messages };
  });
  const resolver: Resolver<SignupValues> = (values, context, options) =>
    zodResolver(withPlacedRules(signupSchema(rules.current.messages.validation), rules.current.fields, rules.current.messages.forms))(
      values,
      context,
      options,
    ) as ReturnType<Resolver<SignupValues>>;
  const form = useForm<SignupValues>({ resolver });
  const answers = (useWatch({ control: form.control, name: 'answers' }) ?? {}) as AnswerValues;
  const text = (key: string, part: 'label' | 'placeholder', fallback: string) => {
    const field = fields.find((f) => f.system === key);
    return tx(field?.[part]) || requiredWording(fallback, field?.required);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const { answers: given, ...account } = values;
      const user = await register.mutateAsync({ ...account, answers: answersToSend(fields, (given ?? {}) as AnswerValues), locale });
      track('SIGN_UP');
      toast.success(t.accountCreated, { description: t.completeProfileNext });
      navigate(user.role === 'INVESTOR' ? '/app/onboarding' : homeFor(user), { replace: true });
    } catch (error) {
      const problem = toProblem(error);
      if (problem.errors) {
        Object.entries(problem.errors).forEach(([field, message]) => {
          if (!field.startsWith('answers.')) form.setError(field as keyof SignupValues, { message });
        });
        Object.entries(answerErrorsFrom(problem.errors)).forEach(([id, message]) => form.setError(`answers.${id}` as 'answers', { message }));
      }
      toast.error(problem.detail);
    }
  });

  const errors = form.formState.errors;
  return (
    <>
      <div className="eyebrow text-brass-deep">{t.signupEyebrow}</div>
      <h1 className="mt-3 font-display text-4xl text-ink">{t.signupTitle}</h1>
      <p className="mt-2 text-mute">{t.signupSubtitle}</p>
      <form onSubmit={onSubmit} className="mt-10 space-y-5" noValidate>
        <PlacedFields
          fields={fields}
          skin="light"
          answers={answers}
          onAnswers={(next) => form.setValue('answers', next, { shouldValidate: form.formState.isSubmitted })}
          errors={errors.answers as Partial<Record<string, { message?: string }>> | undefined}
          renderSystem={(key) => {
            switch (key) {
              case 'fullName':
                return (
                  <Input
                    label={text('fullName', 'label', t.fullName)}
                    autoComplete="name"
                    placeholder={text('fullName', 'placeholder', t.fullNamePlaceholder)}
                    error={errors.fullName?.message}
                    {...form.register('fullName')}
                  />
                );
              case 'email':
                return (
                  <Input
                    label={text('email', 'label', t.email)}
                    type="email"
                    autoComplete="email"
                    placeholder={text('email', 'placeholder', t.emailPlaceholder)}
                    error={errors.email?.message}
                    {...form.register('email')}
                  />
                );
              case 'phone':
                return (
                  <Input
                    label={text('phone', 'label', t.mobile)}
                    type="tel"
                    autoComplete="tel"
                    placeholder={text('phone', 'placeholder', t.mobilePlaceholder)}
                    error={errors.phone?.message}
                    {...form.register('phone')}
                  />
                );
              case 'password':
                return (
                  <div className="relative">
                    <Input
                      label={text('password', 'label', t.password)}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder={text('password', 'placeholder', t.newPasswordPlaceholder)}
                      hint={t.passwordHint}
                      error={errors.password?.message}
                      {...form.register('password')}
                    />
                    <PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />
                  </div>
                );
              default:
                return null;
            }
          }}
        />
        <Button type="submit" size="lg" className="w-full" loading={register.isPending} iconRight={<ArrowRight className="size-4" />}>
          {t.createAccount}
        </Button>
        <p className="text-center text-[12px] leading-relaxed text-mute">{t.terms}</p>
      </form>
      <p className="mt-6 text-center text-sm text-mute">
        {t.alreadyMember}{' '}
        <Link to="/login" className="font-medium text-ink underline decoration-brass decoration-2 underline-offset-4">
          {t.signInLink}
        </Link>
      </p>
    </>
  );
}

export function LoginPage() {
  return <AuthScreen mode="login" />;
}

export function SignupPage() {
  return <AuthScreen mode="signup" />;
}
