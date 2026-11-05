import type { ComponentType } from 'react';
import { useSiteContent } from '@/api/public';
import { completeLayout, type LayoutSectionId } from '@/site/useSite';
import { Hero } from './sections/Hero';
import { Manifesto } from './sections/Manifesto';
import { Showcase } from './sections/Showcase';
import { HowItWorks } from './sections/HowItWorks';
import { ReturnsCalculator } from './sections/ReturnsCalculator';
import { WhyMitti } from './sections/WhyMitti';
import { Story } from './sections/Story';
import { Faq } from './sections/Faq';
import { ContactCta } from './sections/ContactCta';

const SECTIONS: Record<LayoutSectionId, ComponentType> = {
  manifesto: Manifesto,
  showcase: Showcase,
  how: HowItWorks,
  calculator: ReturnsCalculator,
  why: WhyMitti,
  story: Story,
  faq: Faq,
  contact: ContactCta,
};

/** The hero, then the sections an admin chose in Site content → Layout, in their order. */
export function LandingPage() {
  const { data: site, isError } = useSiteContent();
  const layout = site || isError ? completeLayout(site?.layout) : [];
  return (
    <>
      <Hero />
      {layout
        .filter((s) => s.visible)
        .map(({ id }) => {
          const Section = SECTIONS[id as LayoutSectionId];
          return <Section key={id} />;
        })}
    </>
  );
}
