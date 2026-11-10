import { Link, useParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { PageLoader } from '@/components/ui/Spinner';
import { usePublicForm, useSubmitForm } from '@/api/public';
import { LanguageToggle, useMessages } from '@/i18n';
import { useI18n } from '@/i18n/context';
import { FormExperience } from './FormExperience';

/** /f/:slug — a form shared by its link: a quiet page with just the brand, the language switch and the form. */
export function FormPage() {
  const { slug = '' } = useParams();
  const { data, isLoading, isError } = usePublicForm(slug);
  const submit = useSubmitForm(slug);
  const { locale } = useI18n();

  return (
    <div className="grain min-h-dvh bg-cream">
      <header className="relative z-20 flex h-[72px] items-center justify-between px-5 md:px-10">
        <Logo />
        <LanguageToggle layoutId="lang-form" />
      </header>
      {isLoading ? (
        <PageLoader />
      ) : isError || !data ? (
        <NotFound />
      ) : (
        <FormExperience
          content={data.content}
          status={data.status}
          onSubmit={async (answers, website) => {
            await submit.mutateAsync({ answers, locale, website: website || undefined });
          }}
        />
      )}
    </div>
  );
}

function NotFound() {
  const t = useMessages().forms;
  return (
    <div className="grid min-h-[calc(100dvh-72px)] place-items-center px-6 text-center">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md">
        <motion.div
          className="mx-auto grid size-16 place-items-center rounded-full bg-sand text-brass-deep"
          animate={{ rotate: [0, -8, 8, 0] }}
          transition={{ duration: 1.2, delay: 0.4 }}
        >
          <SearchX className="size-7" />
        </motion.div>
        <h1 className="mt-6 font-display text-4xl text-ink">{t.notFoundTitle}</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-mute">{t.notFoundBody}</p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 text-[14px] font-medium text-ink underline decoration-brass decoration-2 underline-offset-4"
        >
          <ArrowLeft className="size-4" /> {t.backHome}
        </Link>
      </motion.div>
    </div>
  );
}
