import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { FacebookIcon, InstagramIcon, LinkedinIcon, XIcon, YoutubeIcon } from '@/components/brand/SocialIcons';
import { useSiteContent } from '@/api/public';
import { useLocalized } from '@/i18n';
import { useBrand, useSection, useSectionVisible, type LayoutSectionId } from '@/site/useSite';
import { rich } from '@/lib/rich';
import { BuildBadge } from './BuildBadge';

/** Contact details, tagline and social links come from the admin-edited site content. */
export function PublicFooter() {
  const { data: site } = useSiteContent();
  const tx = useLocalized();
  const f = useSection('footer');
  const company = site?.company;
  const brand = useBrand();
  const shown = useSectionVisible();
  const link = (label: string, to: string, section?: LayoutSectionId) => (!section || shown(section) ? [[label, to]] : []);
  const columns = [
    {
      title: f.invest,
      links: [...link(f.offerings, '/properties'), ...link(f.howFractions, '/#how-it-works', 'how'), ...link(f.calculator, '/#returns', 'calculator')],
    },
    {
      title: f.company,
      links: [...link(f.about, '/#story', 'story'), ...link(f.faq, '/#faq', 'faq'), ...link(f.talkToDesk, '/#contact', 'contact'), ...link(f.signIn, '/login')],
    },
  ];
  const socials = site
    ? (
        [
          ['Instagram', site.social.instagram, InstagramIcon],
          ['LinkedIn', site.social.linkedin, LinkedinIcon],
          ['YouTube', site.social.youtube, YoutubeIcon],
          ['X', site.social.x, XIcon],
          ['Facebook', site.social.facebook, FacebookIcon],
        ] as const
      ).filter(([, url]) => url)
    : [];

  return (
    <footer className="grain overflow-hidden bg-ink text-paper">
      <div className="mx-auto max-w-7xl px-6 pt-20 pb-10 md:px-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
          <div>
            <Logo light />
            <p className="mt-6 max-w-xs text-[14px] leading-relaxed text-paper/60">{rich(tx(site?.footerTagline))}</p>
            {socials.length > 0 && (
              <div className="mt-6 flex gap-2">
                {socials.map(([label, url, Icon]) => (
                  <motion.a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    whileHover={{ y: -3 }}
                    className="grid size-10 place-items-center rounded-full border border-paper/15 text-paper/70 transition-colors hover:border-brass hover:text-brass-light"
                  >
                    <Icon className="size-[18px]" />
                  </motion.a>
                ))}
              </div>
            )}
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <div className="eyebrow text-brass">{rich(col.title)}</div>
              <ul className="mt-5 space-y-3">
                {col.links.map(([label, to]) => (
                  <li key={label}>
                    <Link to={to} className="text-[14px] text-paper/70 transition hover:text-paper">
                      {rich(label, { links: false })}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <div className="eyebrow text-brass">{rich(f.contact)}</div>
            {company && (
              <ul className="mt-5 space-y-3.5 text-[14px] text-paper/70">
                <ContactLine icon={<MapPin className="size-4" />} href={company.mapUrl || undefined}>
                  {rich(tx(company.address), { links: false })}
                </ContactLine>
                <ContactLine icon={<Mail className="size-4" />} href={`mailto:${company.email}`}>
                  {company.email}
                </ContactLine>
                <ContactLine icon={<Phone className="size-4" />} href={`tel:${company.phone.replace(/\s/g, '')}`}>
                  {company.phone}
                </ContactLine>
                {company.whatsapp && (
                  <ContactLine icon={<MessageCircle className="size-4" />} href={`https://wa.me/${company.whatsapp}`}>
                    {rich(f.whatsapp, { links: false })}
                  </ContactLine>
                )}
              </ul>
            )}
          </div>
        </div>
        <Wordmark text={brand.wordmark} />
        <div data-nosnippet className="mt-8 flex flex-col justify-between gap-4 border-t border-paper/10 pt-8 text-[12px] text-paper/45 md:flex-row">
          <div>
            © {new Date().getFullYear()} {company?.name ?? 'MittiMoney Private Limited'} · {rich(f.riskNote)}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <span>{rich(f.privacy)}</span>
            <span>{rich(f.riskDisclosure)}</span>
            <span>{rich(f.terms)}</span>
            <BuildBadge className="basis-full md:-mt-1.5 md:basis-auto" popoverClassName="left-0 md:left-auto md:right-0" />
          </div>
        </div>
      </div>
    </footer>
  );
}

function ContactLine({ icon, href, children }: { icon: ReactNode; href?: string; children: ReactNode }) {
  const external = href?.startsWith('http');
  const body = (
    <>
      <span className="mt-0.5 shrink-0 text-brass">{icon}</span>
      <span>{children}</span>
    </>
  );
  return (
    <li>
      {href ? (
        <a
          href={href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
          className="flex gap-2.5 leading-snug transition hover:text-paper"
        >
          {body}
        </a>
      ) : (
        <div className="flex gap-2.5 leading-snug">{body}</div>
      )}
    </li>
  );
}

/**
 * The brand word across the bottom of the footer. It rises in letter by letter when it scrolls into view and the
 * letters lift as the pointer passes over them.
 */
function Wordmark({ text }: { text: string }) {
  return (
    <motion.div
      aria-hidden
      className="mt-20 flex select-none font-display text-[17vw] leading-[0.8] tracking-tight text-paper/[0.06] md:text-[13vw]"
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: '-40px' }}
      transition={{ staggerChildren: 0.045 }}
    >
      {[...text].map((char, i) => (
        <motion.span
          key={i}
          className="inline-block whitespace-pre transition-colors duration-500 hover:text-brass/40"
          variants={{ hidden: { y: '40%', opacity: 0 }, shown: { y: 0, opacity: 1 } }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ y: -12 }}
        >
          {char}
        </motion.span>
      ))}
    </motion.div>
  );
}
