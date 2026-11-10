import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { FacebookIcon, InstagramIcon, LinkedinIcon, XIcon, YoutubeIcon } from '@/components/brand/SocialIcons';
import { useSiteContent } from '@/api/public';
import { useLocalized } from '@/i18n';
import { completeLayout, resolveBrand, useSection } from '@/site/useSite';
import { ANCHOR_SECTIONS, fillSmallPrint, useFooter } from '@/site/footer';
import { cn } from '@/lib/cn';
import type { FooterLink, SiteContent, SiteFooter } from '@/types/api';
import { FooterDocument } from './FooterDocument';
import { rich } from '@/lib/rich';
import { BuildBadge } from './BuildBadge';

/** The site's footer, as configured in Admin → Site content → Footer (or the built-in one). */
export function PublicFooter() {
  const { data: site } = useSiteContent();
  const footer = useFooter();
  return <FooterView site={site} footer={footer} />;
}

/**
 * Draws a footer from its configuration. `preview` (the admin's live preview) keeps document windows local instead
 * of putting `?doc=` in the address, and drops the giant wordmark.
 */
export function FooterView({ site, footer, preview }: { site?: SiteContent; footer: SiteFooter; preview?: boolean }) {
  const tx = useLocalized();
  const f = useSection('footer');
  const company = site?.company;
  const brand = resolveBrand(site?.brand);
  const visible = new Set(
    completeLayout(site?.layout)
      .filter((s) => s.visible)
      .map((s) => s.id),
  );
  const shown = (link: FooterLink) =>
    !link.hidden && !(link.kind === 'PAGE' && link.href && ANCHOR_SECTIONS[link.href] && site && !visible.has(ANCHOR_SECTIONS[link.href]));

  // Text and PDF links open over the page; the open one is in the address (?doc=privacy) so it can be shared.
  const [params, setParams] = useSearchParams();
  const [localDoc, setLocalDoc] = useState<string | null>(null);
  const docId = preview ? localDoc : params.get('doc');
  const documents = [...footer.columns.flatMap((c) => c.links), ...footer.legal].filter((l) => !l.hidden && (l.kind === 'TEXT' || l.kind === 'FILE'));
  const openDoc = documents.find((l) => l.id === docId) ?? null;
  const setDoc = (id: string | null) => {
    if (preview) return setLocalDoc(id);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id) next.set('doc', id);
        else next.delete('doc');
        return next;
      },
      { preventScrollReset: true },
    );
  };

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
  const columns = footer.columns.map((c) => ({ ...c, links: c.links.filter(shown) })).filter((c) => c.links.length || tx(c.title));
  const legal = footer.legal.filter(shown);
  // Logo, then the link columns, then contact: one grid track each.
  const gridCols = [
    'md:grid-cols-[1.4fr_1.3fr]',
    'md:grid-cols-[1.4fr_1fr_1.3fr]',
    'md:grid-cols-[1.4fr_1fr_1fr_1.3fr]',
    'md:grid-cols-[1.4fr_1fr_1fr_1fr_1.3fr]',
    'md:grid-cols-[1.3fr_1fr_1fr_1fr_1fr_1.2fr]',
  ];

  return (
    <footer className="grain overflow-hidden bg-ink text-paper">
      <div className="mx-auto max-w-7xl px-6 pt-20 pb-10 md:px-10">
        <div className={cn('grid gap-12', gridCols[Math.min(columns.length + (footer.showContact ? 1 : 0), 5) - 1] ?? gridCols[2])}>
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
            <div key={col.id}>
              <div className="eyebrow text-brass">{rich(tx(col.title))}</div>
              <ul className="mt-5 space-y-3">
                {col.links.map((link) => (
                  <li key={link.id}>
                    <FooterLinkView link={link} onOpen={setDoc} className="text-[14px] text-paper/70 transition hover:text-paper" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {footer.showContact && (
            <div>
              <div className="eyebrow text-brass">{rich(tx(footer.contactTitle))}</div>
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
          )}
        </div>
        {!preview && <Wordmark text={brand.wordmark} />}
        <div
          data-nosnippet
          className={cn('flex flex-col justify-between gap-4 border-t border-paper/10 pt-8 text-[12px] text-paper/45 md:flex-row', preview ? 'mt-12' : 'mt-8')}
        >
          <div>{rich(fillSmallPrint(tx(footer.smallPrint), company?.name ?? 'MittiMoney Private Limited'))}</div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {legal.map((link) => (
              <FooterLinkView key={link.id} link={link} onOpen={setDoc} className="transition hover:text-paper" />
            ))}
            {!preview && <BuildBadge className="basis-full md:-mt-1.5 md:basis-auto" popoverClassName="left-0 md:left-auto md:right-0" />}
          </div>
        </div>
      </div>
      <FooterDocument link={openDoc} onClose={() => setDoc(null)} />
    </footer>
  );
}

/** One footer link, doing what it was configured to do. */
function FooterLinkView({ link, onOpen, className }: { link: FooterLink; onOpen: (id: string) => void; className?: string }) {
  const tx = useLocalized();
  const label = rich(tx(link.label), { links: false });
  switch (link.kind) {
    case 'PAGE':
      return (
        <Link to={link.href || '/'} className={className}>
          {label}
        </Link>
      );
    case 'URL': {
      const external = link.href?.startsWith('http');
      return (
        <a
          href={link.href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
          className={cn(className, 'inline-flex items-center gap-1')}
        >
          {label}
          {external && <ArrowUpRight className="size-3 opacity-50" />}
        </a>
      );
    }
    case 'TEXT':
    case 'FILE':
      return (
        <button type="button" onClick={() => onOpen(link.id)} className={cn(className, 'group/doc inline-flex items-center gap-1 text-left')}>
          {label}
          {link.kind === 'FILE' && (
            <span className="rounded bg-paper/10 px-1 text-[9px] font-semibold tracking-wide text-paper/50 transition group-hover/doc:bg-brass group-hover/doc:text-ink">
              PDF
            </span>
          )}
        </button>
      );
    default:
      return <span>{label}</span>;
  }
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
