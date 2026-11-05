import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, BedDouble, Bath, Building, CalendarClock, FileText, Lock, MapPin, Maximize, Sparkles, Users } from 'lucide-react';
import { useProperty } from '@/api/public';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PageLoader } from '@/components/ui/Spinner';
import { Reveal } from '@/components/ui/Reveal';
import { compactRupees, date, fileSize, number, percent, rupees, sqft } from '@/lib/format';
import { useMessages } from '@/i18n';
import { openPrivateFile } from '@/lib/files';
import { errorMessage } from '@/lib/http';
import { toast } from 'sonner';
import { ValuationChart } from './ValuationChart';
import { GalleryMosaic, HeroGallery, Lightbox } from './PropertyGallery';
import type { PropertyDetail } from '@/types/api';
import { rich } from '@/lib/rich';

export function PropertyDetailPage() {
  const { slug = '' } = useParams();
  const { data, isLoading, isError } = useProperty(slug);
  const t = useMessages().detail;
  if (isLoading)
    return (
      <div className="pt-32">
        <PageLoader />
      </div>
    );
  if (isError || !data) {
    return (
      <div className="grid min-h-[70vh] place-items-center px-6 pt-24 text-center">
        <div>
          <h1 className="font-display text-4xl">{t.notListed}</h1>
          <Link to="/properties" className="mt-6 inline-block">
            <Button>{t.backToOfferings}</Button>
          </Link>
        </div>
      </div>
    );
  }
  return <PropertyDetailView detail={data} />;
}

function PropertyDetailView({ detail }: { detail: PropertyDetail }) {
  const p = detail.summary;
  const m = useMessages();
  const t = m.detail;
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const canInvest = p.status === 'OPEN';
  const [photo, setPhoto] = useState(0);
  const [viewer, setViewer] = useState<{ index: number; grid: boolean } | null>(null);
  const openViewer = (index: number, grid = false) => setViewer({ index, grid });
  // Closing the viewer leaves the header on the photo the visitor was last looking at.
  const closeViewer = useCallback((last: number) => {
    setViewer(null);
    setPhoto(last);
  }, []);

  const invest = () => {
    if (!user) navigate('/signup', { state: { from: `/app/invest/${p.slug}` } });
    else if (user.role === 'INVESTOR') navigate(`/app/invest/${p.slug}`);
    else navigate(`/manage/properties/${p.id}`);
  };

  const facts = [
    { icon: Building, label: t.facts.type, value: m.propertyType[p.type] },
    { icon: Maximize, label: t.facts.area, value: sqft(p.areaSqft) },
    p.bedrooms ? { icon: BedDouble, label: t.facts.bedrooms, value: String(p.bedrooms) } : null,
    p.bathrooms ? { icon: Bath, label: t.facts.bathrooms, value: String(p.bathrooms) } : null,
    { icon: CalendarClock, label: t.facts.hold, value: m.common.years(p.holdingPeriodYears) },
    { icon: Users, label: t.facts.coOwners, value: number(detail.investorCount) },
  ].filter(Boolean) as { icon: typeof Building; label: string; value: string }[];

  return (
    <div className="bg-cream">
      <div className="relative">
        <HeroGallery images={detail.images} name={p.name} index={photo} onIndex={setPhoto} onOpen={openViewer} />
        {/* Click-through, so the slider underneath stays usable; only the back link takes clicks. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto max-w-7xl px-6 pb-36 text-paper md:px-10 md:pb-20">
          <Link to="/properties" className="pointer-events-auto mb-6 inline-flex items-center gap-2 text-[13px] text-paper/70 hover:text-paper">
            <ArrowLeft className="size-4" /> {t.allOfferings}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={p.status} />
            {p.tag && <span className="rounded-full bg-paper/15 px-2.5 py-1 text-[11.5px] font-semibold backdrop-blur">{m.propertyTag[p.tag] ?? p.tag}</span>}
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 max-w-4xl font-display text-[clamp(34px,4.8vw,68px)] leading-[0.95] tracking-[-0.03em]"
          >
            {p.name}
          </motion.h1>
          <div className="mt-4 flex items-center gap-2 text-paper/75">
            <MapPin className="size-4" /> {p.locality}, {p.city}, {p.state}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:px-10 lg:grid-cols-[1fr_400px]">
        <div className="space-y-14">
          <Reveal>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <BigStat label={t.assetValue} value={compactRupees(p.currentValuation)} />
              <BigStat label={t.promisedReturn} value={percent(p.promisedReturn)} accent />
              <BigStat label={t.term} value={m.common.months(p.termMonths)} />
              <BigStat label={t.targetMultiple} value={detail.targetMultiple ? `${detail.targetMultiple}×` : '—'} />
            </div>
            <p className="mt-3 text-[13px] text-mute">{t.returnNote(percent(p.promisedReturn), m.common.months(p.termMonths))}</p>
          </Reveal>

          <Reveal>
            {p.tagline && <p className="font-display text-[24px] leading-snug text-ink md:text-[30px]">“{rich(p.tagline)}”</p>}
            <div className="mt-6 text-[16px] leading-[1.8] text-umber [&_.rich-b]:text-ink">{rich(detail.description, { block: true })}</div>
          </Reveal>

          <Reveal>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[28px] bg-ink/[0.08] md:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label} className="flex items-center gap-4 bg-paper p-5">
                  <f.icon className="size-5 text-brass-deep" strokeWidth={1.6} />
                  <div>
                    <div className="text-[12px] text-mute">{f.label}</div>
                    <div className="font-medium text-ink">{f.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <GalleryMosaic images={detail.images} name={p.name} onOpen={openViewer} />

          {detail.highlights.length > 0 && (
            <Reveal>
              <h2 className="font-display text-3xl text-ink">{t.whyAsset}</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {detail.highlights.map((h) => (
                  <div key={h} className="flex items-start gap-3 rounded-2xl bg-paper p-4 ring-1 ring-ink/[0.06]">
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-terra" />
                    <span className="text-[15px] text-ink">{rich(h)}</span>
                  </div>
                ))}
              </div>
            </Reveal>
          )}

          {(detail.tenant || detail.monthlyRent) && (
            <Reveal>
              <div className="grain relative overflow-hidden rounded-[28px] bg-ink p-8 text-paper">
                <div className="eyebrow text-brass">{t.incomeProfile}</div>
                <div className="mt-5 grid gap-6 sm:grid-cols-3">
                  <div>
                    <div className="text-[12px] text-paper/50">{t.tenant}</div>
                    <div className="mt-1 font-display text-xl">{detail.tenant ? rich(detail.tenant) : '—'}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-paper/50">{t.monthlyRent}</div>
                    <div className="mt-1 font-display text-xl">{compactRupees(detail.monthlyRent)}</div>
                  </div>
                  <div>
                    <div className="text-[12px] text-paper/50">{t.rentalYield}</div>
                    <div className="mt-1 font-display text-xl text-brass-light">{p.grossYield > 0 ? percent(p.grossYield) : '—'}</div>
                  </div>
                </div>
              </div>
            </Reveal>
          )}

          {detail.valuations.length > 0 && (
            <Reveal>
              <Card className="p-6 md:p-8">
                <div className="flex items-end justify-between">
                  <div>
                    <h2 className="font-display text-2xl text-ink">{t.valuationsTitle}</h2>
                    <p className="mt-1 text-sm text-mute">{t.unitValueToday(rupees(p.unitValue), rupees(p.unitPrice))}</p>
                  </div>
                  <div className="font-display text-2xl text-moss">{percent(((p.unitValue - p.unitPrice) / p.unitPrice) * 100)}</div>
                </div>
                <div className="mt-6">
                  <ValuationChart valuations={detail.valuations} assetValue={p.assetValue} />
                </div>
              </Card>
            </Reveal>
          )}

          {detail.distributions.length > 0 && (
            <Reveal>
              <h2 className="font-display text-3xl text-ink">{t.distributionHistory}</h2>
              <div className="mt-6 overflow-hidden rounded-[24px] ring-1 ring-ink/[0.08]">
                {detail.distributions
                  .slice()
                  .reverse()
                  .map((d) => (
                    <div
                      key={d.periodLabel + d.declaredAt}
                      className="flex items-center justify-between border-b border-ink/[0.06] bg-paper px-6 py-4 last:border-0"
                    >
                      <div>
                        <div className="font-medium text-ink">{d.periodLabel}</div>
                        <div className="text-[12.5px] text-mute">{t.declared(m.distributionType[d.type], date(d.declaredAt))}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-display text-lg text-ink">{rupees(d.perUnitAmount, true)}</div>
                        <div className="text-[12px] text-mute">{t.perUnit}</div>
                      </div>
                    </div>
                  ))}
              </div>
            </Reveal>
          )}

          {detail.documents.length > 0 && (
            <Reveal>
              <h2 className="font-display text-3xl text-ink">{t.documents}</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {detail.documents.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => {
                      if (!user) return navigate('/login');
                      openPrivateFile(`/properties/${p.id}/documents/${doc.id}/file`).catch((e) => toast.error(errorMessage(e)));
                    }}
                    className="flex items-center gap-4 rounded-2xl bg-paper p-4 text-left ring-1 ring-ink/[0.06] transition hover:ring-brass"
                  >
                    <div className="grid size-11 place-items-center rounded-xl bg-sand text-brass-deep">
                      {user ? <FileText className="size-5" /> : <Lock className="size-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-ink">{doc.title}</div>
                      <div className="text-[12px] text-mute">{user ? t.pdf(fileSize(doc.sizeBytes)) : t.signInToView}</div>
                    </div>
                  </button>
                ))}
              </div>
            </Reveal>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <Card className="overflow-hidden p-0">
            <div className="grain relative bg-ink p-7 text-paper">
              <div className="text-[12px] text-paper/50">{t.investFrom}</div>
              <div className="mt-1 font-display text-5xl text-brass-light">{compactRupees(p.minInvestment)}</div>
              <div className="mt-2 text-[13px] text-paper/60">{t.unitsTimes(p.minUnits, rupees(p.unitPrice))}</div>
            </div>
            <div className="space-y-5 p-7">
              <div>
                <div className="mb-2 flex justify-between text-[13px]">
                  <span className="text-mute">{t.subscribed(Math.round(p.subscribedPercent))}</span>
                  <span className="font-medium text-ink">{t.unitsLeft(number(p.unitsAvailable))}</span>
                </div>
                <ProgressBar value={p.fundedPercent} reserved={p.subscribedPercent} />
              </div>
              <dl className="space-y-3 text-[14px]">
                <Row label={t.totalUnits} value={number(p.totalUnits)} />
                <Row label={t.unitPriceAtOffer} value={rupees(p.unitPrice)} />
                <Row label={t.latestUnitValue} value={rupees(p.unitValue)} />
                <Row label={t.holdingPeriod} value={m.common.years(p.holdingPeriodYears)} />
              </dl>
              {canInvest ? (
                <Button size="lg" className="w-full" onClick={invest} iconRight={<ArrowUpRight className="size-4" />}>
                  {user?.role === 'INVESTOR' ? t.investNow : user ? t.manageOffering : t.signUpToInvest}
                </Button>
              ) : (
                <div className="rounded-2xl bg-sand p-4 text-center text-[13.5px] text-umber">
                  {p.status === 'COMING_SOON' && t.comingSoonNote}
                  {p.status === 'FULLY_FUNDED' && t.fullyFundedNote}
                  {p.status === 'EXITED' && t.exitedNote}
                </div>
              )}
            </div>
          </Card>
        </aside>
      </div>
      <Lightbox images={detail.images} name={p.name} start={viewer} onClose={closeViewer} />
    </div>
  );
}

function BigStat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-[24px] p-5 ${accent ? 'bg-ink text-paper' : 'bg-paper ring-1 ring-ink/[0.06]'}`}>
      <div className={`text-[11px] font-semibold tracking-[0.14em] uppercase ${accent ? 'text-brass-light' : 'text-mute'}`}>{label}</div>
      <div className="mt-2 font-display text-[26px] leading-none">{value}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-mute">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}
