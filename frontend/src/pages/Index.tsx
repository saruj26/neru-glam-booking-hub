import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HeroCarousel from '@/components/home/HeroCarousel';
import {
  Award, ShieldCheck, Heart, CalendarCheck, ArrowRight, Sparkles, Search, Check,
  Star, Tag, Clock, Phone, Quote, Mail, MapPin, MessageCircle, Crown, Gem, Brush, Flower2,
} from 'lucide-react';
import {
  serviceCategoriesApi, offersApi, galleryApi, reviewsApi, beautyTipsApi, siteSettingsApi,
} from '@/lib/apiService';
import { servicesApi, formatPrice, formatDuration, serviceBookingUrl } from '@/lib/services';
import { mediaUrl } from '@/lib/api';
import bridalImg from '@/assets/home-bridal.webp';
import bridal2Img from '@/assets/home-bridal-2.webp';
import spaImg from '@/assets/home-spa.webp';
import ctaImg from '@/assets/home-cta.webp';

/* Home page sections below the (admin-managed) hero. All business data — categories, services,
   prices, offers, gallery, reviews, tips, contact details — comes from the API; nothing numeric
   is invented. Section styles are scoped under .np-home in index.css. */

/* ─── Static, non-numeric content ───────────────────────────────────── */
const promises = [
  { icon: Award,         title: 'Certified Artists',   desc: 'Professionally trained makeup artists' },
  { icon: ShieldCheck,   title: 'Premium Products',    desc: 'Skin-safe, long-wear brands' },
  { icon: Heart,         title: 'Personalised Looks',  desc: 'Tailored to your features and style' },
  { icon: CalendarCheck, title: 'Easy Online Booking', desc: 'Pick a slot and confirm in minutes' },
];

const benefits = [
  { icon: Award,       title: 'Certified Artists',    desc: 'Professionally trained in bridal, occasion and editorial makeup techniques.' },
  { icon: ShieldCheck, title: 'Premium Products',     desc: 'Top-tier, skin-safe, long-lasting products — your skin always comes first.' },
  { icon: Heart,       title: 'Personalised Service', desc: 'Every look is planned around your face shape, skin tone and occasion.' },
  { icon: Clock,       title: 'Long-lasting Results', desc: 'Techniques chosen to keep you camera-ready from start to finish.' },
];

const steps = [
  { num: '01', icon: Search,        title: 'Choose Your Service', desc: 'Browse our services and pick the look for your occasion.' },
  { num: '02', icon: CalendarCheck, title: 'Book Appointment',    desc: 'Choose a date and time, then confirm online in minutes.' },
  { num: '03', icon: Sparkles,      title: 'Get Gorgeous',        desc: 'Relax while our artists create your look with care.' },
];

const bridalFeatures = [
  { icon: Brush, text: 'Pre-event trial session' },
  { icon: Gem,   text: 'Airbrush foundation for a flawless finish' },
  { icon: Clock, text: 'Long-wear products for all-day events' },
  { icon: Crown, text: 'Traditional and contemporary styles' },
];

const TREATMENT_RE = /facial|hair|nail|skin|spa|treatment/i;
const FALLBACKS = [bridal2Img, ctaImg, bridalImg];
/* Swap a broken admin image for a bundled one (once, so a missing fallback can't loop). */
const onImgError = (i: number) => (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (img.dataset.fallback) return;
  img.dataset.fallback = '1';
  img.src = FALLBACKS[i % FALLBACKS.length];
};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const to12 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  if (Number.isNaN(h)) return t;
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/* ─── Shared bits ───────────────────────────────────────────────────── */
const SectionHead = ({ badge, title, accent, subtitle, align = 'center', light = false }: {
  badge: string; title: string; accent?: string; subtitle?: string; align?: 'center' | 'left'; light?: boolean;
}) => (
  <div className={`np-home-head np-rv ${align === 'center' ? 'is-center' : ''} ${light ? 'is-light' : ''}`}>
    <span className="np-home-badge"><Flower2 size={13} aria-hidden="true" />{badge}</span>
    <h2>{title}{accent && <> <em>{accent}</em></>}</h2>
    <i className="np-home-swash" aria-hidden="true" />
    {subtitle && <p>{subtitle}</p>}
  </div>
);

const Skel = ({ className = '' }: { className?: string }) => <div className={`np-home-skel ${className}`} />;

/* Fade/slide sections in as they scroll into view (skipped for reduced motion). */
function useReveal(dep: unknown) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.np-home .np-rv:not(.is-in)'));
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((e) => e.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [dep]);
}

/* ─── Page ──────────────────────────────────────────────────────────── */
const Index = () => {
  const categories = useQuery({ queryKey: ['home', 'categories'], queryFn: serviceCategoriesApi.getActive });
  const services   = useQuery({ queryKey: ['services', 'public'],  queryFn: () => servicesApi.list(), staleTime: 30_000 });
  const offers     = useQuery({ queryKey: ['home', 'offers'],     queryFn: offersApi.getActive });
  const gallery    = useQuery({ queryKey: ['home', 'gallery'],    queryFn: () => galleryApi.getImages({ active: true, featured: true, limit: 6 }) });
  const reviews    = useQuery({ queryKey: ['home', 'reviews'],    queryFn: reviewsApi.getApproved });
  const tips       = useQuery({ queryKey: ['home', 'tips'],       queryFn: beautyTipsApi.getActive });
  const settings   = useQuery({ queryKey: ['site-settings'],      queryFn: siteSettingsApi.get, staleTime: 60_000 });

  const allCats = useMemo(() => (categories.data ?? []).slice().sort((a, b) => Number(b.featured) - Number(a.featured) || (a.order ?? 0) - (b.order ?? 0)), [categories.data]);
  const occasionCats = allCats.filter((c) => !TREATMENT_RE.test(c.name)).slice(0, 5);
  const treatmentCats = allCats.filter((c) => TREATMENT_RE.test(c.name));
  const svcList = useMemo(() => (services.data ?? []).filter((s) => s.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [services.data]);
  const bridalFrom = useMemo(() => {
    const p = svcList.filter((s) => s.category === 'wedding' && s.price).map((s) => s.price as number);
    return p.length ? Math.min(...p) : null;
  }, [svcList]);
  const svcTabs = useMemo(() => {
    const keys = Array.from(new Set(svcList.map((s) => s.category)));
    return keys.map((k) => ({ key: k, label: allCats.find((c) => c.slug === k)?.name ?? k }));
  }, [svcList, allCats]);
  const [tab, setTab] = useState('all');
  /* "All" mixes categories (round-robin) so the first six aren't all from one occasion. */
  const mixed = useMemo(() => {
    const groups = svcTabs.map((t) => svcList.filter((x) => x.category === t.key));
    const out: typeof svcList = [];
    for (let r = 0; out.length < svcList.length; r++) groups.forEach((g) => { if (g[r]) out.push(g[r]); });
    return out;
  }, [svcList, svcTabs]);
  const shownSvcs = (tab === 'all' ? mixed : svcList.filter((x) => x.category === tab)).slice(0, 6);

  const activeOffers = (offers.data ?? []).slice(0, 3);
  const photos = (gallery.data ?? []).slice(0, 6);
  const approved = (reviews.data ?? []).slice().sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 3);
  const latestTips = (tips.data ?? []).slice(0, 3);
  const tipTopics = Array.from(new Set((tips.data ?? []).map((t) => t.category).filter(Boolean))).slice(0, 6);
  const s = settings.data;
  const today = s?.openingHours?.find((h) => h.day === DAYS[new Date().getDay()]);
  const waDigits = (s?.whatsappNumber || '').replace(/\D/g, '');
  const week = s?.openingHours ?? [];
  /* Live open/closed badge from today's hours (visitor's local time). */
  const status = useMemo(() => {
    if (!today) return null;
    if (today.closed) return { open: false, label: 'Closed today' };
    const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
    const d = new Date(); const now = d.getHours() * 60 + d.getMinutes();
    if (now < mins(today.open)) return { open: false, label: `Opens ${to12(today.open)}` };
    if (now >= mins(today.close)) return { open: false, label: 'Closed now' };
    return { open: true, label: `Open until ${to12(today.close)}` };
  }, [today]);

  useReveal(`${allCats.length}-${svcList.length}-${photos.length}-${latestTips.length}-${approved.length}-${activeOffers.length}-${tab}-${!!s}`);

  return (
    <div className="flex flex-col min-h-screen bg-[#FFF7F8]">
      <Header />
      <main className="np-home flex-grow">

        {/* ══ HERO (admin-managed, unchanged) ═══════════════════════════ */}
        <HeroCarousel />

        {/* ══ PROMISE RIBBON ════════════════════════════════════════════ */}
        <section className="np-home-ribbon" aria-label="Why clients trust Neru Beauty">
          <div className="container mx-auto px-4">
            <ul>
              {promises.map(({ icon: Icon, title, desc }) => (
                <li key={title}>
                  <span className="np-home-ribbon-ic"><Icon size={18} aria-hidden="true" /></span>
                  <div><b>{title}</b><small>{desc}</small></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ══ OUR SERVICES — occasion bento (dynamic categories) ════════ */}
        <section className="np-home-sec">
          <div className="container mx-auto px-4">
            <SectionHead badge="Our Services" title="Beauty Made for" accent="Every Occasion" subtitle="From intimate birthdays to grand weddings — choose the look that tells your story." />
            <div className="np-home-bento">
              {categories.isLoading
                ? Array.from({ length: 5 }).map((_, i) => <Skel key={i} className="np-home-bento-card" />)
                : occasionCats.map((c, i) => (
                    <Link key={c.id ?? c.categoryId} to={`/services?category=${encodeURIComponent(c.slug)}`} className="np-home-bento-card np-rv" style={{ transitionDelay: `${i * 70}ms` }}>
                      <img src={c.thumbnail ? mediaUrl(c.thumbnail) : FALLBACKS[i % FALLBACKS.length]} alt="" loading="lazy" onError={onImgError(i)} />
                      <div className="np-home-bento-txt">
                        {c.featured && i === 0 && <span className="np-home-chip">Most loved</span>}
                        <h3>{c.name}</h3>
                        {i === 0 && c.description && <p>{c.description}</p>}
                        <span className="np-home-more">Explore <ArrowRight size={14} aria-hidden="true" /></span>
                      </div>
                    </Link>
                  ))}
            </div>
            {!categories.isLoading && occasionCats.length === 0 && (
              <p className="text-center text-sm text-[#6B7280]">Our service menu is being updated — please check back soon.</p>
            )}
            <div className="mt-9 text-center np-rv">
              <Link to="/services" className="np-home-btn-ghost">View All Services <ArrowRight size={15} /></Link>
            </div>
          </div>
        </section>

        {/* ══ BRIDAL SIGNATURE ═════════════════════════════════════════ */}
        <section className="np-home-sec np-home-bridal">
          <div className="container mx-auto px-4">
            <div className="np-home-bridal-grid">
              <div className="np-home-bridal-art np-rv">
                <div className="np-home-arch"><img src={bridalImg} alt="Bride with traditional bridal makeup, gold jewellery and jasmine" loading="lazy" /></div>
                <div className="np-home-round"><img src={bridal2Img} alt="" loading="lazy" /></div>
                <div className="np-home-float">
                  <span><Crown size={16} aria-hidden="true" /></span>
                  <div><b>Signature Bridal</b><small>Trial to final touch-up</small></div>
                </div>
              </div>
              <div className="np-rv">
                <SectionHead align="left" badge="Bridal Makeup" title="Our Signature" accent="Bridal Collection" subtitle="Your wedding day is the most photographed day of your life. We make sure you look and feel breathtaking from the trial to the final touch-up." />
                <ul className="np-home-bridal-list">
                  {bridalFeatures.map(({ icon: Icon, text }) => (
                    <li key={text}><span><Icon size={16} aria-hidden="true" /></span>{text}</li>
                  ))}
                </ul>
                {bridalFrom != null && (
                  <p className="np-home-from">Bridal looks from <b>{formatPrice(bridalFrom)}</b></p>
                )}
                <div className="flex flex-wrap gap-3 mt-6">
                  <Link to="/booking?category=wedding" className="np-home-btn">Book Bridal Package <ArrowRight size={15} /></Link>
                  <Link to="/services?category=wedding" className="np-home-btn-ghost">View Bridal Looks</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ══ FEATURED SERVICES (dynamic services + real prices) ════════ */}
        {(services.isLoading || svcList.length > 0) && (
          <section className="np-home-sec">
            <div className="container mx-auto px-4">
              <SectionHead badge="Featured Services" title="Popular" accent="Looks & Prices" subtitle="Real services from our menu — tap a look to book it with the details pre-filled." />
              {svcTabs.length > 1 && (
                <div className="np-home-tabs np-rv" role="tablist" aria-label="Filter services by category">
                  {[{ key: 'all', label: 'All' }, ...svcTabs].map((t) => (
                    <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'is-on' : ''} onClick={() => setTab(t.key)}>{t.label}</button>
                  ))}
                </div>
              )}
              <div className="np-home-svcs">
                {services.isLoading
                  ? Array.from({ length: 6 }).map((_, i) => <Skel key={i} className="h-[132px]" />)
                  : shownSvcs.map((sv, i) => (
                      <article key={sv.serviceId} className="np-home-svc np-rv" style={{ transitionDelay: `${(i % 3) * 60}ms` }}>
                        <Link to={`/services/${encodeURIComponent(sv.serviceId)}`} className="np-home-svc-img" aria-label={`View ${sv.title}`}>
                          {sv.image ? <img src={mediaUrl(sv.image)} alt="" loading="lazy" onError={onImgError(i)} /> : <Sparkles size={22} />}
                        </Link>
                        <div className="np-home-svc-body">
                          <span className="np-home-svc-cat">{svcTabs.find((t) => t.key === sv.category)?.label ?? sv.category}</span>
                          <h3><Link to={`/services/${encodeURIComponent(sv.serviceId)}`}>{sv.title}</Link></h3>
                          <div className="np-home-svc-meta">
                            <b>{formatPrice(sv.price)}</b>
                            {formatDuration(sv.durationMinutes) && <span><Clock size={12} aria-hidden="true" /> {formatDuration(sv.durationMinutes)}</span>}
                          </div>
                        </div>
                        <Link to={serviceBookingUrl(sv)} className="np-home-svc-book" aria-label={`Book ${sv.title}`}><CalendarCheck size={17} /></Link>
                      </article>
                    ))}
              </div>
              <div className="mt-8 text-center np-rv">
                <Link to="/services" className="np-home-btn-ghost">Browse Full Menu <ArrowRight size={15} /></Link>
              </div>
            </div>
          </section>
        )}

        {/* ══ BEAUTY TREATMENTS (categories like facials, hair, nails) ══ */}
        {treatmentCats.length > 0 && (
          <section className="np-home-sec np-home-treat">
            <div className="container mx-auto px-4">
              <div className="np-home-treat-grid">
                <div className="np-rv">
                  <SectionHead align="left" badge="Beauty Treatments" title="Pamper, Refresh &" accent="Glow" subtitle="Beyond makeup — relaxing treatments to keep your skin, hair and nails looking their best between occasions." />
                  <div className="np-home-treat-list">
                    {treatmentCats.map((c) => (
                      <Link key={c.id ?? c.categoryId} to={`/services?category=${encodeURIComponent(c.slug)}`} className="np-home-treat-item">
                        <span className="np-home-treat-thumb">{c.thumbnail ? <img src={mediaUrl(c.thumbnail)} alt="" loading="lazy" onError={onImgError(3)} /> : <Flower2 size={18} />}</span>
                        <span className="min-w-0"><b>{c.name}</b>{c.description && <small>{c.description}</small>}</span>
                        <ArrowRight size={16} className="np-home-treat-arrow" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="np-home-treat-art np-rv">
                  <img src={spaImg} alt="Relaxing facial treatment with flowers and candles" loading="lazy" />
                  <div className="np-home-treat-note"><Flower2 size={18} aria-hidden="true" /> Calm, hygienic and personalised care</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ══ SPECIAL OFFERS (only when real offers are active) ═════════ */}
        {activeOffers.length > 0 && (
          <section className="np-home-sec">
            <div className="container mx-auto px-4">
              <SectionHead badge="Special Offers" title="Current" accent="Offers" subtitle="Limited-time savings on our most-loved services." />
              <div className="np-home-offers">
                {activeOffers.map((o, i) => (
                  <div key={o.offerId ?? o.id} className="np-home-ticket np-rv" style={{ transitionDelay: `${i * 80}ms` }}>
                    <div className="np-home-ticket-val">
                      <b>{o.discountType === 'percentage' ? `${o.discountValue}%` : formatPrice(o.discountValue)}</b>
                      <span>OFF</span>
                    </div>
                    <div className="np-home-ticket-body">
                      <h3>{o.name}</h3>
                      <p>{o.description}</p>
                      <div className="np-home-ticket-foot">
                        <span>Valid until {o.endDate}</span>
                        {o.code && <code><Tag size={11} aria-hidden="true" /> {o.code}</code>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ══ WHY CHOOSE + HOW IT WORKS (burgundy band) ═════════════════ */}
        <section className="np-home-why">
          <div className="container mx-auto px-4">
            <SectionHead light badge="Why Choose Neru Beauty" title="The Neru Beauty" accent="Difference" subtitle="More than makeup — your confidence partner for life's most memorable moments." />
            <div className="np-home-why-grid">
              {benefits.map(({ icon: Icon, title, desc }, i) => (
                <div key={title} className="np-home-why-card np-rv" style={{ transitionDelay: `${i * 70}ms` }}>
                  <span><Icon size={20} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </div>
              ))}
            </div>
            <div className="np-home-steps">
              <h3 className="np-rv">Your Glamour in <em>3 Simple Steps</em></h3>
              <ol>
                {steps.map(({ num, icon: Icon, title, desc }, i) => (
                  <li key={num} className="np-rv" style={{ transitionDelay: `${i * 90}ms` }}>
                    <span className="np-home-step-ic"><Icon size={20} aria-hidden="true" /><i>{num}</i></span>
                    <b>{title}</b>
                    <small>{desc}</small>
                  </li>
                ))}
              </ol>
              <div className="text-center np-rv">
                <Link to="/booking" className="np-home-btn np-home-btn-light">Start Booking <ArrowRight size={15} /></Link>
              </div>
            </div>
          </div>
        </section>

        {/* ══ GALLERY (dynamic, bento) ═════════════════════════════════ */}
        {(gallery.isLoading || photos.length > 0) && (
          <section className="np-home-sec">
            <div className="container mx-auto px-4">
              <SectionHead badge="Gallery" title="Looks We've" accent="Created" subtitle="A glimpse of recent work from our studio." />
              <div className={`np-home-gal n${Math.max(photos.length, gallery.isLoading ? 6 : 0)}`}>
                {gallery.isLoading
                  ? Array.from({ length: 6 }).map((_, i) => <Skel key={i} className="np-home-gal-item" />)
                  : photos.map((g, i) => (
                      <Link key={g.id} to="/gallery" className="np-home-gal-item np-rv" style={{ transitionDelay: `${i * 60}ms` }}>
                        <img src={mediaUrl(g.imageUrl)} alt={g.title} loading="lazy" onError={onImgError(i)} />
                        <span className="np-home-gal-cap">{g.title}</span>
                      </Link>
                    ))}
              </div>
              <div className="mt-8 text-center np-rv">
                <Link to="/gallery" className="np-home-btn-ghost">View Full Gallery <ArrowRight size={15} /></Link>
              </div>
            </div>
          </section>
        )}

        {/* ══ TESTIMONIALS (approved reviews only) ══════════════════════ */}
        {approved.length > 0 && (
          <section className="np-home-sec np-home-soft">
            <div className="container mx-auto px-4">
              <SectionHead badge="Client Stories" title="What Our" accent="Clients Say" />
              <div className="np-home-reviews">
                {approved.map((r, i) => (
                  <figure key={r.reviewId ?? r.id} className="np-home-review np-rv" style={{ transitionDelay: `${i * 80}ms` }}>
                    <Quote size={26} className="np-home-review-q" aria-hidden="true" />
                    <div className="flex gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, k) => (
                        <Star key={k} size={14} className={k < r.rating ? 'text-[#F97316] fill-[#F97316]' : 'text-[#F3DCE5]'} />
                      ))}
                    </div>
                    <blockquote>{r.comment}</blockquote>
                    <figcaption>
                      <span className="np-home-avatar">{r.customerName?.trim()?.[0]?.toUpperCase() ?? '♥'}</span>
                      <span><b>{r.customerName}</b>{r.serviceCategory && <small>{r.serviceCategory} client</small>}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ══ BEAUTY TIPS (magazine layout) ═════════════════════════════ */}
        {(tips.isLoading || latestTips.length > 0) && (
          <section className={`np-home-sec ${approved.length > 0 ? '' : 'np-home-soft'}`}>
            <div className="container mx-auto px-4">
              <div className="np-home-journal">
                <div className="np-home-journal-intro np-rv">
                  <SectionHead align="left" badge="Beauty Journal" title="Pro Tips from" accent="Our Artists" subtitle="Expert advice to prep, maintain and elevate your routine between visits." />
                  {tipTopics.length > 0 && (
                    <div className="np-home-topics" aria-label="Tip topics">
                      {tipTopics.map((c) => <Link key={c} to="/beauty-tips">{c}</Link>)}
                    </div>
                  )}
                  <Link to="/beauty-tips" className="np-home-btn">Explore All Tips <ArrowRight size={15} /></Link>
                </div>
                <div className="np-home-jcards">
                  {tips.isLoading
                    ? Array.from({ length: 3 }).map((_, i) => <Skel key={i} className="np-home-jcard is-skel" />)
                    : latestTips.map((t, i) => (
                        <Link key={t.id} to={`/beauty-tips/${t.tipId || t.id}`} className="np-home-jcard np-rv" style={{ transitionDelay: `${i * 90}ms` }}>
                          <span className="np-home-jcard-img">
                            {t.coverImage && <img src={mediaUrl(t.coverImage)} alt="" loading="lazy" onError={onImgError(i)} />}
                            <i className="np-home-jcard-no">{String(i + 1).padStart(2, '0')}</i>
                          </span>
                          <span className="np-home-jcard-body">
                            <small>{t.category}</small>
                            <b>{t.title}</b>
                            <span className="np-home-jcard-foot">
                              {t.readTime > 0 ? <span><Clock size={12} aria-hidden="true" /> {t.readTime} min read</span> : <span>Read tip</span>}
                              <em aria-hidden="true"><ArrowRight size={15} /></em>
                            </span>
                          </span>
                        </Link>
                      ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ══ BOOK CTA + CONTACT INFORMATION (site settings) ════════════ */}
        <section className="np-home-sec np-home-last">
          <div className="container mx-auto px-4">
            <div className="np-home-cta np-rv">
              <div className="np-home-cta-main">
                <span className="np-home-badge is-light"><Sparkles size={13} aria-hidden="true" />Book Appointment</span>
                <h2>Ready for Your <em>Next Look?</em></h2>
                <p>Book your session online in minutes, or talk to us about your plans — we'd love to help you glow.</p>
                <div className="flex flex-wrap gap-3 mt-6">
                  <Link to="/booking" className="np-home-btn np-home-btn-light">Book Appointment <ArrowRight size={15} /></Link>
                  <Link to="/contact" className="np-home-btn-line"><Phone size={15} /> Contact Us</Link>
                </div>
                <img src={ctaImg} alt="" className="np-home-cta-img" loading="lazy" />
              </div>
              <div className="np-home-contact">
                <div className="np-home-contact-head">
                  <h3>Visit or Reach Us</h3>
                  {status && <span className={`np-home-status ${status.open ? 'is-open' : ''}`}><i />{status.label}</span>}
                </div>
                {settings.isLoading ? (
                  <div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skel key={i} className="h-[74px]" />)}</div>
                ) : (
                  <>
                    <div className="np-home-tiles">
                      {s?.phone && (
                        <a className="np-home-tile" href={`tel:${s.phone.replace(/\s/g, '')}`}>
                          <span className="np-home-tile-ic"><Phone size={17} /></span>
                          <small>Call us</small><b>{s.phone}</b>
                        </a>
                      )}
                      {waDigits && (
                        <a className="np-home-tile is-wa" href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer">
                          <span className="np-home-tile-ic"><MessageCircle size={17} /></span>
                          <small>WhatsApp</small><b>Chat with us</b>
                        </a>
                      )}
                      {s?.email && (
                        <a className="np-home-tile is-wide" href={`mailto:${s.email}`}>
                          <span className="np-home-tile-ic"><Mail size={17} /></span>
                          <small>Email</small><b>{s.email}</b>
                        </a>
                      )}
                    </div>
                    {s?.address && (
                      <a className="np-home-map" href={s.mapsLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`} target="_blank" rel="noopener noreferrer">
                        <span className="np-home-map-pin"><MapPin size={18} /></span>
                        <span className="min-w-0"><small>Our studio</small><b>{s.address}</b></span>
                        <em>Directions <ArrowRight size={13} /></em>
                      </a>
                    )}
                    {week.length === 7 && (
                      <div className="np-home-week">
                        <div className="np-home-week-top">
                          <span><Clock size={14} aria-hidden="true" /> Hours</span>
                          {today && <b>Today: {today.closed ? 'Closed' : `${to12(today.open)} – ${to12(today.close)}`}</b>}
                        </div>
                        <ul>
                          {week.map((h) => (
                            <li key={h.day} className={`${h.day === today?.day ? 'is-today' : ''} ${h.closed ? 'is-closed' : ''}`}
                              title={`${h.day}: ${h.closed ? 'Closed' : `${to12(h.open)} – ${to12(h.close)}`}`}>
                              {h.day.slice(0, 3)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
                {!settings.isLoading && !s?.phone && !s?.email && !s?.address && (
                  <p className="text-sm text-[#6B7280]">Contact details are being updated. <Link to="/contact" className="text-[#E91E63] font-semibold">Send us a message</Link>.</p>
                )}
                <Link to="/contact" className="np-home-contact-link">All contact options <ArrowRight size={14} /></Link>
              </div>
            </div>
          </div>
        </section>

      </main>
      <Footer hideCta />
    </div>
  );
};

export default Index;
