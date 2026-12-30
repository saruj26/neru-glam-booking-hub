import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HeroCarousel from '@/components/home/HeroCarousel';
import {
  Award, ShieldCheck, Heart, CalendarCheck, ArrowRight, Sparkles, Search, Check,
  Star, Tag, Clock, Phone, Quote, Gift,
} from 'lucide-react';
import {
  serviceCategoriesApi, offersApi, galleryApi, reviewsApi, beautyTipsApi,
} from '@/lib/apiService';

/* ─── Static, non-numeric content (no invented stats or reviews) ───── */
const promises = [
  { icon: Award,         title: 'Certified Artists',   desc: 'Professionally trained makeup artists' },
  { icon: ShieldCheck,   title: 'Premium Products',    desc: 'Skin-safe, long-wear brands' },
  { icon: Heart,         title: 'Personalised Looks',  desc: 'Tailored to your features and style' },
  { icon: CalendarCheck, title: 'Easy Online Booking', desc: 'Pick a slot and confirm in minutes' },
];

const benefits = [
  { icon: Award,       title: 'Certified Artists',     desc: 'Our team is professionally trained in bridal, occasion and editorial makeup techniques.' },
  { icon: ShieldCheck, title: 'Premium Products',      desc: 'We use top-tier, skin-safe, long-lasting products — your skin comes first.' },
  { icon: Heart,       title: 'Personalised Service',  desc: 'Every look is planned around your face shape, skin tone and the occasion.' },
  { icon: Clock,       title: 'Long-lasting Results',  desc: 'Techniques and products chosen to keep you camera-ready from start to finish.' },
];

const steps = [
  { num: '01', icon: Search,        title: 'Choose Your Service', desc: 'Browse our services and pick the look for your occasion.' },
  { num: '02', icon: CalendarCheck, title: 'Book Appointment',    desc: 'Choose a date and time, then confirm with a small deposit.' },
  { num: '03', icon: Sparkles,      title: 'Get Gorgeous',        desc: 'Relax while our artists create your look with care.' },
];

const bridalFeatures = [
  'Pre-event trial session',
  'Airbrush foundation for a flawless finish',
  'Long-wear products for all-day events',
  'Traditional and contemporary styles',
];

/* ─── Shared bits ───────────────────────────────────────────────────── */
const SectionHead = ({ badge, title, subtitle, align = 'center' }: { badge: string; title: string; subtitle?: string; align?: 'center' | 'left' }) => (
  <div className={`mb-9 ${align === 'center' ? 'text-center' : ''}`}>
    <span className="inline-block text-[11px] font-semibold tracking-[0.2em] uppercase px-3.5 py-1 rounded-full mb-3 text-[#E91E63] bg-[#E91E63]/10">
      {badge}
    </span>
    <h2 className="text-[26px] md:text-[32px] font-bold text-[#29212A] leading-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
      {title}
    </h2>
    {subtitle && (
      <p className={`mt-2.5 text-[15px] leading-relaxed text-[#6B7280] ${align === 'center' ? 'max-w-2xl mx-auto' : 'max-w-xl'}`}>{subtitle}</p>
    )}
  </div>
);

const CardSkeleton = ({ h = 'h-64' }: { h?: string }) => (
  <div className={`rounded-2xl bg-white border border-[#F3DCE5] ${h} animate-pulse`} />
);

const btnPrimary = 'inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl text-sm font-semibold text-white shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all';
const btnOutline = 'inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl text-sm font-semibold text-[#E91E63] border border-[#F3DCE5] bg-white hover:bg-[#FFF0F5] transition-all';

/* ─── Page ──────────────────────────────────────────────────────────── */
const Index = () => {
  const categories = useQuery({ queryKey: ['home', 'categories'], queryFn: serviceCategoriesApi.getActive });
  const offers     = useQuery({ queryKey: ['home', 'offers'],     queryFn: offersApi.getActive });
  const gallery    = useQuery({ queryKey: ['home', 'gallery'],    queryFn: () => galleryApi.getImages({ active: true, featured: true, limit: 6 }) });
  const reviews    = useQuery({ queryKey: ['home', 'reviews'],    queryFn: reviewsApi.getApproved });
  const tips       = useQuery({ queryKey: ['home', 'tips'],       queryFn: beautyTipsApi.getActive });

  const cats = (categories.data ?? []).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).slice(0, 4);
  const activeOffers = (offers.data ?? []).slice(0, 3);
  const photos = (gallery.data ?? []).slice(0, 6);
  const approved = (reviews.data ?? []).slice().sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 3);
  const latestTips = (tips.data ?? []).slice(0, 3);

  return (
    <div className="flex flex-col min-h-screen bg-[#FFF7F8]">
      <Header />
      <main className="flex-grow">

        {/* ══ HERO (admin-managed) ═════════════════════════════════════ */}
        <HeroCarousel />

        {/* ══ PROMISE STRIP ═════════════════════════════════════════════ */}
        <section className="bg-white border-y border-[#F3DCE5]">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 lg:grid-cols-4">
              {promises.map(({ icon: Icon, title, desc }, i) => (
                <div key={title} className={`flex items-center gap-3 px-3 sm:px-5 py-5 ${i % 2 ? 'border-l' : ''} ${i > 1 ? 'border-t lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''} border-[#F3DCE5]`}>
                  <div className="w-10 h-10 rounded-xl bg-[#FFF0F5] flex items-center justify-center flex-shrink-0">
                    <Icon size={18} className="text-[#E91E63]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#29212A] leading-tight">{title}</p>
                    <p className="text-xs text-[#6B7280] mt-0.5 leading-snug hidden sm:block">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ OUR SERVICES (dynamic) ════════════════════════════════════ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <SectionHead badge="Our Services" title="Beauty Made for Every Occasion" subtitle="From intimate birthdays to grand weddings — choose the look that tells your story." />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {categories.isLoading
                ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
                : cats.map((c) => (
                    <Link key={c.id} to="/services" className="group bg-white rounded-2xl overflow-hidden border border-[#F3DCE5] shadow-[var(--np-shadow)] hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
                      <div className="h-44 overflow-hidden bg-[#FFF0F5]">
                        {c.thumbnail && <img src={c.thumbnail} alt={c.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
                      </div>
                      <div className="p-4">
                        <h3 className="text-base font-semibold text-[#29212A] group-hover:text-[#E91E63] transition-colors">{c.name}</h3>
                        <p className="text-[13px] text-[#6B7280] mt-1 leading-relaxed line-clamp-2">{c.description}</p>
                        <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#E91E63] mt-3">
                          Explore <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </Link>
                  ))}
            </div>
            {!categories.isLoading && cats.length === 0 && (
              <p className="text-center text-sm text-[#6B7280]">Our service menu is being updated — please check back soon.</p>
            )}
            <div className="mt-9 text-center">
              <Link to="/services" className={btnOutline}>View All Services <ArrowRight size={15} /></Link>
            </div>
          </div>
        </section>

        {/* ══ SPECIAL OFFERS (only when real offers are active) ═════════ */}
        {activeOffers.length > 0 && (
          <section className="py-14 bg-white border-y border-[#F3DCE5]">
            <div className="container mx-auto px-4">
              <SectionHead badge="Special Offers" title="Current Offers" subtitle="Limited-time savings on our most-loved services." />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {activeOffers.map((o) => (
                  <div key={o.offerId ?? o.id} className="relative overflow-hidden rounded-2xl p-5 border border-[#F3DCE5] bg-gradient-to-br from-[#FFF0F5] to-[#FFEDD5]">
                    <Gift size={64} className="absolute -right-3 -top-3 text-[#E91E63]/10" aria-hidden="true" />
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white px-2.5 py-1 rounded-full" style={{ background: 'var(--np-gradient)' }}>
                      <Tag size={11} />
                      {o.discountType === 'percentage' ? `${o.discountValue}% OFF` : `₹${o.discountValue} OFF`}
                    </span>
                    <h3 className="mt-3 text-base font-semibold text-[#29212A]">{o.name}</h3>
                    <p className="text-[13px] text-[#6B7280] mt-1 leading-relaxed">{o.description}</p>
                    <div className="mt-3 flex items-center justify-between text-xs text-[#6B7280]">
                      <span>Valid until {o.endDate}</span>
                      {o.code && <span className="font-mono font-bold text-[#BE185D] bg-white px-2 py-0.5 rounded">{o.code}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ══ WHY CHOOSE US ═════════════════════════════════════════════ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <SectionHead badge="Why Choose Us" title="The Neru Beauty Difference" subtitle="More than makeup — your confidence partner for life's most memorable moments." />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {benefits.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="bg-white rounded-2xl p-5 border border-[#F3DCE5] shadow-[var(--np-shadow)] hover:-translate-y-1 transition-transform duration-300">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4" style={{ background: 'var(--np-gradient)' }}>
                    <Icon size={18} className="text-white" />
                  </div>
                  <h3 className="text-base font-semibold text-[#29212A] mb-1.5">{title}</h3>
                  <p className="text-[13px] text-[#6B7280] leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ BRIDAL SHOWCASE ═══════════════════════════════════════════ */}
        <section className="py-16 bg-white border-y border-[#F3DCE5]">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center max-w-6xl mx-auto">
              <img
                src="https://images.unsplash.com/photo-1607779097040-17baf87ddab0?auto=format&fit=crop&w=700&q=80"
                alt="Bride with traditional bridal makeup and jewellery"
                loading="lazy"
                className="rounded-2xl shadow-xl w-full object-cover aspect-[4/3] lg:aspect-[5/4]"
              />
              <div>
                <SectionHead align="left" badge="Bridal Makeup" title="Our Signature Bridal Collection" subtitle="Your wedding day is the most photographed day of your life. We make sure you look and feel breathtaking from the trial to the final touch-up." />
                <ul className="space-y-2.5 -mt-3 mb-7">
                  {bridalFeatures.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-[#29212A]">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: 'var(--np-gradient)' }}>
                        <Check size={11} className="text-white" />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-3">
                  <Link to="/booking" className={btnPrimary} style={{ background: 'var(--np-gradient)' }}>Book Bridal Package <ArrowRight size={15} /></Link>
                  <Link to="/services" className={btnOutline}>View Services</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ══ HOW IT WORKS ══════════════════════════════════════════════ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <SectionHead badge="How It Works" title="Your Glamour in 3 Simple Steps" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
              {steps.map(({ num, icon: Icon, title, desc }) => (
                <div key={num} className="relative bg-white rounded-2xl p-6 text-center border border-[#F3DCE5] shadow-[var(--np-shadow)]">
                  <span className="absolute top-3 right-4 text-4xl font-black text-[#FFF0F5] select-none leading-none">{num}</span>
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--np-gradient)' }}>
                    <Icon size={20} className="text-white" />
                  </div>
                  <h3 className="text-base font-semibold text-[#29212A] mb-1.5">{title}</h3>
                  <p className="text-[13px] text-[#6B7280] leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ GALLERY (dynamic) ═════════════════════════════════════════ */}
        {(gallery.isLoading || photos.length > 0) && (
          <section className="py-16 bg-white border-y border-[#F3DCE5]">
            <div className="container mx-auto px-4">
              <SectionHead badge="Gallery" title="Looks We've Created" subtitle="A glimpse of recent work from our studio." />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
                {gallery.isLoading
                  ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} h="aspect-square" />)
                  : photos.map((g) => (
                      <Link key={g.id} to="/gallery" className="group relative rounded-2xl overflow-hidden aspect-square bg-[#FFF0F5]">
                        <img src={g.imageUrl} alt={g.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-white text-sm font-semibold">{g.title}</p>
                        </div>
                      </Link>
                    ))}
              </div>
              <div className="mt-8 text-center">
                <Link to="/gallery" className={btnOutline}>View Full Gallery <ArrowRight size={15} /></Link>
              </div>
            </div>
          </section>
        )}

        {/* ══ TESTIMONIALS (approved reviews only) ══════════════════════ */}
        {approved.length > 0 && (
          <section className="py-16">
            <div className="container mx-auto px-4">
              <SectionHead badge="Client Stories" title="What Our Clients Say" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {approved.map((r) => (
                  <figure key={r.reviewId ?? r.id} className="bg-white rounded-2xl p-5 border border-[#F3DCE5] shadow-[var(--np-shadow)]">
                    <Quote size={22} className="text-[#E91E63]/30" aria-hidden="true" />
                    <div className="flex gap-0.5 mt-2" aria-label={`${r.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={14} className={i < r.rating ? 'text-[#F97316] fill-[#F97316]' : 'text-[#F3DCE5]'} />
                      ))}
                    </div>
                    <blockquote className="mt-3 text-sm text-[#29212A] leading-relaxed">{r.comment}</blockquote>
                    <figcaption className="mt-4 text-sm font-semibold text-[#29212A]">
                      {r.customerName}
                      {r.serviceCategory && <span className="block text-xs font-normal text-[#6B7280] capitalize">{r.serviceCategory} client</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ══ BEAUTY TIPS (dynamic) ═════════════════════════════════════ */}
        {(tips.isLoading || latestTips.length > 0) && (
          <section className={`py-16 ${approved.length > 0 ? 'bg-white border-y border-[#F3DCE5]' : ''}`}>
            <div className="container mx-auto px-4">
              <SectionHead badge="Beauty Tips" title="Pro Tips from Our Artists" subtitle="Expert advice to prep, maintain and elevate your routine between visits." />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {tips.isLoading
                  ? Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)
                  : latestTips.map((t) => (
                      <Link key={t.id} to={`/beauty-tips/${t.tipId || t.id}`} className="group bg-white rounded-2xl overflow-hidden border border-[#F3DCE5] shadow-[var(--np-shadow)] hover:-translate-y-1 transition-all duration-300">
                        <div className="h-40 overflow-hidden bg-[#FFF0F5]">
                          {t.coverImage && <img src={t.coverImage} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
                        </div>
                        <div className="p-4">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F97316]">{t.category}</span>
                          <h3 className="mt-1 text-base font-semibold text-[#29212A] leading-snug line-clamp-2 group-hover:text-[#E91E63] transition-colors">{t.title}</h3>
                          <p className="text-[13px] text-[#6B7280] mt-1.5 leading-relaxed line-clamp-2">{t.excerpt}</p>
                        </div>
                      </Link>
                    ))}
              </div>
              <div className="mt-8 text-center">
                <Link to="/beauty-tips" className={btnOutline}>More Beauty Tips <ArrowRight size={15} /></Link>
              </div>
            </div>
          </section>
        )}

        {/* ══ CTA ═══════════════════════════════════════════════════════ */}
        <section className="py-14">
          <div className="container mx-auto px-4">
            <div className="relative overflow-hidden rounded-2xl px-6 py-10 md:px-12 text-center md:text-left md:flex md:items-center md:justify-between gap-8" style={{ background: 'linear-gradient(135deg,#831843 0%,#E91E63 55%,#F97316 100%)' }}>
              <div className="absolute -top-16 -right-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
              <div className="relative">
                <h2 className="text-[26px] md:text-[30px] font-bold text-white leading-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
                  Ready for your next look?
                </h2>
                <p className="mt-2 text-white/85 text-[15px]">Book your session online, or talk to us about your plans.</p>
              </div>
              <div className="relative mt-6 md:mt-0 flex flex-col sm:flex-row justify-center gap-3 flex-shrink-0">
                <Link to="/booking" className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl text-sm font-semibold bg-white text-[#E91E63] shadow-md hover:-translate-y-0.5 transition-all">
                  Book Appointment <ArrowRight size={15} />
                </Link>
                <Link to="/contact" className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl text-sm font-semibold text-white ring-1 ring-white/45 hover:bg-white/10 transition-all">
                  <Phone size={15} /> Contact Us
                </Link>
              </div>
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </div>
  );
};

export default Index;
