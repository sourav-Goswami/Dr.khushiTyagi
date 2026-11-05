import { PageHeader } from '@/components/layout/PageHeader';
import { PropertyGrid } from '@/features/properties/PropertyGrid';
import { OnboardingBanner } from '../components/OnboardingBanner';
import { useMessages } from '@/i18n';

export function DiscoverPage() {
  const t = useMessages().discover;
  return (
    <>
      <OnboardingBanner />
      <PageHeader eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <PropertyGrid linkTo={(slug) => `/app/invest/${slug}`} />
    </>
  );
}
