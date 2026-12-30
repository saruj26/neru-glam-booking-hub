import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SafeImage from '@/components/services/SafeImage';
import BeforeAfterSlider from '@/components/services/BeforeAfterSlider';
import { serviceCategoriesApi, galleryApi } from '@/lib/apiService';
import { heroBannersApi } from '@/lib/heroBanners';
import {
  servicesApi, packagesApi, formatPrice, formatDuration, serviceBookingUrl, packageBookingUrl,
  type SalonService, type ServicePackage,
} from '@/lib/services';
import {
  ArrowRight, Award, Shield, Heart, Clock, Camera, Scissors, Search, X, Sparkles, Crown, Star,
  Layers, Gift, Gem, Flower2, Palette, Hand, Brush, LayoutGrid, Check, ImageOff,
  type LucideIcon,
} from 'lucide-react';

/* ─── Static copy (feature content only — no prices, counts or ratings) ─── */
const REASONS = [
  { icon: Award,    title: 'Certified Experts',   desc: 'Professionally trained artists who keep up with the latest techniques.' },
  { icon: Shield,   title: 'Skin-Safe Products',  desc: 'Quality, long-wear products chosen to be gentle on your skin.' },
  { icon: Heart,    title: 'Personalised Styles', desc: 'Every look is planned around your features, skin tone and event.' },
  { icon: Clock,    title: 'Punctual & Reliable', desc: 'We respect your schedule — sessions start on time.' },
  { icon: Camera,   title: 'Photo-Ready Finish',  desc: 'Looks designed to photograph beautifully in any lighting.' },
  { icon: Scissors, title: 'Full Hair Service',   desc: 'Complete hair styling to finish your look, beyond makeup.' },
];

const PRICE_RANGES = [
  { v: 'any',        label: 'Any price',           min: 0,     max: Infinity },
  { v: 'under-3000', label: 'Under Rs. 3,000',     min: 0,     max: 2999 },
  { v: '3000-6000',  label: 'Rs. 3,000 – 6,000',   min: 3000,  max: 6000 },
  { v: '6000-10000', label: 'Rs. 6,000 – 10,000',  min: 6001,  max: 10000 },
  { v: 'over-10000', label: 'Over Rs. 10,000',     min: 10001, max: Infinity },
] as const;

const SORTS = [
  { v: 'recommended', label: 'Recommended' },
  { v: 'name',        label: 'Name (A–Z)' },
  { v: 'price-asc',   label: 'Price: low to high' },
  { v: 'price-desc',  label: 'Price: high to low' },
] as const;

/** Picks an icon from the category slug/name so admins don't have to. */
function categoryIcon(slug: string, name: string): LucideIcon {
  const k = `${slug} ${name}`.toLowerCase();
  if (/wedding|bridal/.test(k)) return Gem;
  if (/birthday|party/.test(k)) return Gift;
  if (/puberty|ceremony/.test(k)) return Flower2;
  if (/reception/.test(k)) return Sparkles;
  if (/photo|model/.test(k)) return Camera;
  if (/hair/.test(k)) return Scissors;
  if (/nail/.test(k)) return Hand;
  if (/facial|skin/.test(k)) return Palette;
  if (/other|special|festive/.test(k)) return Star;
  return Brush;
}

const PKG_ICONS: Record<string, LucideIcon> = { layers: Layers, star: Star, crown: Crown, sparkles: Sparkles, heart: Heart };

/* ─── Small building blocks ─────────────────────────────────────────── */
function SectionHead({ badge, title, sub, id }: { badge: string; title: string; sub?: string; id?: string }) {
  return (
    <div className="text-center mb-5 md:mb-6">
      <span className="inline-block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#E91E63] bg-[#FFF0F5] px-3 py-1 rounded-full">{badge}</span>
      <h2 id={id} className="np-svc-h2 mt-2.5 font-bold text-[#29212A]">{title}</h2>
      {sub && <p className="mt-2 text-sm text-[#6B7280] max-w-2xl mx-auto leading-relaxed">{sub}</p>}
    </div>
  );
}

const Wrap = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`max-w-[1360px] mx-auto px-4 md:px-6 lg:px-8 ${className}`}>{children}</div>
);

const ctrl = 'h-10 rounded-[10px] border border-[#F3DCE5] bg-white text-sm text-[#29212A] focus:outline-none focus:ring-2 focus:ring-[#E91E63]/25 focus:border-[#E91E63]';

/* ─── Hero (content managed in Admin → Hero Banners, placement "Services page") ── */
function ServicesHero({ onExplore }: { onExplore: () => void }) {
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ['hero-banners', 'public', 'services'],
    queryFn: () => heroBannersApi.getPublic('services'),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
  const b = data?.[0];
  const label = b ? b.subtitle : 'Our Beauty Services';
  const heading = b?.heading ?? 'Beauty for';
  const highlight = b ? b.highlightedHeading : 'Every Occasion';
  const desc = b ? b.description : 'Birthdays, ceremonies, weddings and receptions — professional makeup and hair, styled for you.';
  const btnLabel = b ? (b.showPrimaryButton ? b.primaryButtonLabel : null) : 'Explore Services';
  const btnUrl = b?.primaryButtonUrl ?? '/services#services-list';
  const img = b ? (b.mediaType === 'video' ? b.posterImage || b.desktopImage : b.desktopImage) : null;
  const mobileImg = b?.mobileImage || img;

  const go = () => {
    if (!btnUrl || btnUrl.startsWith('/services#') || btnUrl.startsWith('#')) return onExplore();
    if (/^https?:\/\//i.test(btnUrl)) window.location.href = btnUrl;
    else navigate(btnUrl);
  };

  return (
    <section className="np-svc-hero relative overflow-hidden" aria-labelledby="services-hero-title">
      {/* image — stacked on phones, blended to the right on tablet/desktop */}
      {img && (
        <>
          <SafeImage src={mobileImg} alt={b?.imageAlt || ''} {...({ fetchpriority: "high" } as Record<string, string>)} className="md:hidden w-full h-[190px] object-cover object-[70%_30%]" />
          <div className="np-svc-hero-media hidden md:block absolute inset-y-0 right-0 w-[58%] lg:w-[54%]">
            <SafeImage src={img} alt={b?.imageAlt || ''} {...({ fetchpriority: "high" } as Record<string, string>)} className="w-full h-full object-cover object-[62%_8%]" />
          </div>
        </>
      )}
      <span className="np-petal" style={{ left: '46%', top: '18%' }} aria-hidden="true" />
      <span className="np-petal np-petal-2" style={{ left: '40%', top: '68%' }} aria-hidden="true" />
      <span className="np-petal np-petal-3" style={{ left: '55%', top: '40%' }} aria-hidden="true" />

      <Wrap className="relative md:h-full flex items-center py-6 md:py-0">
        <div className="np-svc-rise max-w-[480px]">
          {label && <span className="inline-block text-[11px] font-semibold tracking-[0.2em] uppercase text-[#BE185D] bg-white/80 border border-[#F9C6D7] px-3 py-1 rounded-full">{label}</span>}
          <h1 id="services-hero-title" className="np-svc-h1 mt-3 font-bold text-[#29212A] leading-[1.12]">
            {heading}{highlight && <> <span className="np-grad-text">{highlight}</span></>}
          </h1>
          {desc && <p className="mt-2.5 text-sm md:text-[15px] text-[#4B4450] leading-relaxed">{desc}</p>}
          {btnLabel && (
            <button onClick={go} className="np-btn-primary mt-4 inline-flex items-center gap-2 h-10 px-5 text-[13px]">
              {btnLabel} <ArrowRight size={15} />
            </button>
          )}
        </div>
      </Wrap>
    </section>
  );
}

/* ─── Service card ──────────────────────────────────────────────────── */
function ServiceCard({ s, categoryName }: { s: SalonService; categoryName?: string }) {
  const duration = formatDuration(s.durationMinutes);
  return (
    <article className="np-svc-card group flex flex-col bg-white rounded-2xl border border-[#F3DCE5] overflow-hidden">
      <Link to={`/service/${s.serviceId}`} className="relative block h-[180px] overflow-hidden" tabIndex={-1} aria-hidden="true">
        <SafeImage src={s.image} alt="" loading="lazy" className="w-full h-full object-cover object-[center_12%] origin-top transition-transform duration-500 group-hover:scale-[1.03]" />
        {categoryName && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-white/90 text-[11px] font-semibold text-[#BE185D]">{categoryName}</span>
        )}
      </Link>
      <div className="flex flex-col flex-1 p-4">
        <h3 className="text-base font-semibold text-[#29212A] leading-snug">
          <Link to={`/service/${s.serviceId}`} className="hover:text-[#E91E63] focus-visible:outline-none focus-visible:underline">{s.title}</Link>
        </h3>
        <p className="mt-1 text-sm text-[#6B7280] leading-relaxed line-clamp-2">{s.description}</p>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#9CA3AF]">{s.price != null ? 'From' : '\u00A0'}</p>
            <p className="text-lg font-bold text-[#29212A] leading-tight">{formatPrice(s.price)}</p>
          </div>
          {duration && <span className="inline-flex items-center gap-1 text-xs text-[#6B7280]"><Clock size={13} /> {duration}</span>}
        </div>
        <div className="mt-auto pt-4 grid grid-cols-2 gap-2">
          <Link to={`/service/${s.serviceId}`} className="h-10 inline-flex items-center justify-center rounded-[10px] border border-[#F3DCE5] text-[13px] font-semibold text-[#E91E63] hover:bg-[#FFF0F5] transition">
            View Details
          </Link>
          <Link to={serviceBookingUrl(s)} className="np-btn-primary h-10 inline-flex items-center justify-center text-[13px]">
            Book Now
          </Link>
        </div>
      </div>
    </article>
  );
}

function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-[#F3DCE5] overflow-hidden animate-pulse">
      <div className="h-[172px] bg-[#FFF0F5]" />
      <div className="p-4 space-y-2.5"><div className="h-4 w-2/3 bg-[#FDE7EF] rounded" /><div className="h-3 bg-[#FDF2F6] rounded" /><div className="h-3 w-4/5 bg-[#FDF2F6] rounded" /><div className="h-10 bg-[#FDF2F6] rounded-[10px] mt-4" /></div>
    </div>
  );
}

/* ─── Pricing card ──────────────────────────────────────────────────── */
function PackageCard({ p }: { p: ServicePackage }) {
  const Icon = PKG_ICONS[p.icon] ?? Sparkles;
  const duration = formatDuration(p.durationMinutes);
  const hi = p.featured;
  return (
    <div className={`relative flex flex-col bg-white rounded-2xl p-5 border ${hi ? 'border-[#E91E63]/60 shadow-[0_8px_28px_-12px_rgba(233,30,99,0.35)]' : 'border-[#F3DCE5]'}`}>
      {hi && p.badge && (
        <span className="absolute -top-2.5 right-5 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white" style={{ background: 'var(--np-gradient)' }}>{p.badge}</span>
      )}
      <div className="flex items-center gap-3">
        <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${hi ? 'text-white' : 'text-[#E91E63] bg-[#FFF0F5]'}`} style={hi ? { background: 'var(--np-gradient)' } : undefined}>
          <Icon size={18} />
        </span>
        <div>
          <h3 className="text-[17px] font-semibold text-[#29212A] leading-tight">{p.name}</h3>
          {p.subtitle && <p className="text-xs text-[#6B7280]">{p.subtitle}</p>}
        </div>
      </div>
      <div className="mt-4 flex items-baseline gap-2 flex-wrap">
        {p.price != null && <span className="text-xs text-[#9CA3AF] uppercase tracking-wider">From</span>}
        <span className={`${p.price != null ? 'text-[26px]' : 'text-xl'} font-bold text-[#29212A] leading-none`}>{formatPrice(p.price)}</span>
        {duration && <span className="text-xs text-[#6B7280] inline-flex items-center gap-1"><Clock size={12} /> {duration}</span>}
      </div>
      {p.description && <p className="mt-3 text-sm text-[#6B7280] leading-relaxed">{p.description}</p>}
      {p.features.length > 0 && (
        <ul className="mt-4 space-y-2 flex-1">
          {p.features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm text-[#4B4450]">
              <span className="mt-0.5 w-4 h-4 rounded-full bg-[#FFF0F5] text-[#E91E63] flex items-center justify-center flex-shrink-0"><Check size={10} strokeWidth={3} /></span>
              {f}
            </li>
          ))}
        </ul>
      )}
      <Link
        to={packageBookingUrl(p)}
        className={`mt-5 h-10 inline-flex items-center justify-center text-[13px] font-semibold ${hi ? 'np-btn-primary' : 'rounded-[10px] border border-[#F3DCE5] text-[#E91E63] hover:bg-[#FFF0F5] transition'}`}
      >
        Book {p.name}
      </Link>
    </div>
  );
}

/* ═══ Page ═════════════════════════════════════════════════════════════ */
const Services = () => {
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? 'all';
  const [search, setSearch] = useState('');
  const [range, setRange] = useState<(typeof PRICE_RANGES)[number]['v']>('any');
  const [sort, setSort] = useState<(typeof SORTS)[number]['v']>('recommended');

  const servicesQ = useQuery({ queryKey: ['services', 'public'], queryFn: () => servicesApi.list(), staleTime: 30_000, refetchOnWindowFocus: true });
  const catsQ = useQuery({ queryKey: ['service-categories', 'active'], queryFn: () => serviceCategoriesApi.getActive(), staleTime: 60_000 });
  const pkgQ = useQuery({ queryKey: ['service-packages', 'public'], queryFn: () => packagesApi.list(), staleTime: 30_000, refetchOnWindowFocus: true });
  const baQ = useQuery({ queryKey: ['before-after', 'active'], queryFn: () => galleryApi.getBeforeAfter(true), staleTime: 60_000 });

  const services = useMemo(() => servicesQ.data ?? [], [servicesQ.data]);

  /* Categories that actually have services, in admin order, with live counts. */
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    services.forEach((s) => counts.set(s.category, (counts.get(s.category) ?? 0) + 1));
    return (catsQ.data ?? [])
      .filter((c) => counts.has(c.slug))
      .map((c) => ({ slug: c.slug, name: c.name, count: counts.get(c.slug)!, Icon: categoryIcon(c.slug, c.name) }));
  }, [services, catsQ.data]);
  const catName = useMemo(() => Object.fromEntries(categories.map((c) => [c.slug, c.name])), [categories]);

  const setCategory = (slug: string) => {
    const next = new URLSearchParams(params);
    if (slug === 'all') next.delete('category'); else next.set('category', slug);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const r = PRICE_RANGES.find((x) => x.v === range)!;
    const list = services.filter((s) =>
      (category === 'all' || s.category === category) &&
      (!q || s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)) &&
      (range === 'any' || (s.price != null && s.price >= r.min && s.price <= r.max)));
    const byPrice = (a: SalonService, b: SalonService, dir: 1 | -1) =>
      ((a.price ?? Infinity) - (b.price ?? Infinity)) * dir;
    if (sort === 'name') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'price-asc') list.sort((a, b) => byPrice(a, b, 1));
    if (sort === 'price-desc') list.sort((a, b) => (a.price == null ? 1 : b.price == null ? -1 : b.price - a.price));
    return list;
  }, [services, category, search, range, sort]);

  const hasFilters = category !== 'all' || !!search.trim() || range !== 'any' || sort !== 'recommended';
  const clearFilters = () => { setSearch(''); setRange('any'); setSort('recommended'); setCategory('all'); };

  const scrollToList = () => document.getElementById('services-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  useEffect(() => {
    if (location.hash) {
      const t = setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 150);
      return () => clearTimeout(t);
    }
  }, [location.hash]);

  const pairs = baQ.data ?? [];
  const packages = pkgQ.data ?? [];

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="np-svc flex-grow">
        <ServicesHero onExplore={scrollToList} />

        {/* ── Categories + toolbar + cards ─────────────────────────── */}
        <section id="services-list" className="scroll-mt-20 pt-5 md:pt-6 pb-8 md:pb-10" aria-label="Service packages">
          <Wrap>
            {/* unified category navigation */}
            <div className="np-svc-cats flex gap-2.5 overflow-x-auto pb-1.5 -mx-4 px-4 md:mx-0 md:px-0" role="tablist" aria-label="Service categories">
              {[{ slug: 'all', name: 'All Services', count: services.length, Icon: LayoutGrid }, ...categories].map(({ slug, name, count, Icon }) => {
                const on = category === slug;
                return (
                  <button
                    key={slug}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setCategory(slug)}
                    className={`flex-shrink-0 flex items-center gap-2.5 h-16 pl-2.5 pr-4 rounded-xl border text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E63]/40 ${
                      on ? 'bg-[#FFF0F5] border-[#E91E63]/50' : 'bg-white border-[#F3DCE5] hover:border-[#F9A8C4]'
                    }`}
                  >
                    <span className={`w-10 h-10 rounded-lg flex items-center justify-center ${on ? 'text-white' : 'text-[#E91E63] bg-[#FFF0F5]'}`} style={on ? { background: 'var(--np-gradient)' } : undefined}>
                      <Icon size={18} />
                    </span>
                    <span>
                      <span className={`block text-[13px] font-semibold whitespace-nowrap ${on ? 'text-[#BE185D]' : 'text-[#29212A]'}`}>{name}</span>
                      <span className="block text-[11px] text-[#6B7280]">{servicesQ.isLoading ? '…' : `${count} package${count === 1 ? '' : 's'}`}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* toolbar */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="relative flex-1 min-w-[200px]">
                <span className="sr-only">Search services</span>
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search services…" className={`${ctrl} w-full pl-9 pr-3`} />
              </label>
              <label className="flex-1 sm:flex-none min-w-[150px]">
                <span className="sr-only">Category</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${ctrl} w-full sm:w-auto px-3`}>
                  <option value="all">All categories</option>
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </label>
              <label className="flex-1 sm:flex-none min-w-[150px]">
                <span className="sr-only">Price range</span>
                <select value={range} onChange={(e) => setRange(e.target.value as typeof range)} className={`${ctrl} w-full sm:w-auto px-3`}>
                  {PRICE_RANGES.map((r) => <option key={r.v} value={r.v}>{r.label}</option>)}
                </select>
              </label>
              <label className="flex-1 sm:flex-none min-w-[150px]">
                <span className="sr-only">Sort by</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={`${ctrl} w-full sm:w-auto px-3`}>
                  {SORTS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
                </select>
              </label>
              {hasFilters && (
                <button onClick={clearFilters} className="h-10 px-3 inline-flex items-center gap-1 rounded-[10px] text-[13px] font-semibold text-[#E91E63] hover:bg-[#FFF0F5]">
                  <X size={14} /> Clear
                </button>
              )}
              <p className="w-full sm:w-auto sm:ml-auto text-xs text-[#6B7280]" aria-live="polite">
                {servicesQ.isLoading ? 'Loading services…' : `${filtered.length} of ${services.length} services`}
              </p>
            </div>

            {/* cards */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
              {servicesQ.isLoading && Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
              {!servicesQ.isLoading && filtered.map((s) => <ServiceCard key={s.serviceId} s={s} categoryName={category === 'all' ? catName[s.category] : undefined} />)}
            </div>

            {servicesQ.isError && (
              <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-700">
                We couldn't load our services right now. Please refresh the page or <Link to="/contact" className="underline font-semibold">contact us</Link>.
              </div>
            )}
            {!servicesQ.isLoading && !servicesQ.isError && filtered.length === 0 && (
              <div className="mt-4 rounded-2xl border border-[#F3DCE5] bg-white p-8 text-center">
                <Search className="mx-auto text-[#F9A8C4]" size={28} />
                <p className="mt-2 font-semibold text-[#29212A]">No services match your filters</p>
                <p className="text-sm text-[#6B7280]">Try a different search or price range.</p>
                {hasFilters && <button onClick={clearFilters} className="mt-3 text-sm font-semibold text-[#E91E63] hover:underline">Clear all filters</button>}
              </div>
            )}
          </Wrap>
        </section>

        {/* ── Why customers love us ───────────────────────────────── */}
        <section className="bg-white py-8 md:py-10 border-y border-[#F3DCE5]">
          <Wrap>
            <SectionHead badge="Why Us" title="Why Customers Love Our Services" />
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {REASONS.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3 p-4 rounded-xl bg-[#FFF7F8] border border-[#F3DCE5]">
                  <span className="w-9 h-9 rounded-lg bg-white text-[#E91E63] flex items-center justify-center flex-shrink-0 border border-[#F3DCE5]"><Icon size={17} /></span>
                  <div>
                    <h3 className="text-[15px] font-semibold text-[#29212A]">{title}</h3>
                    <p className="mt-0.5 text-[13px] text-[#6B7280] leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Wrap>
        </section>

        {/* ── Before & After (genuine pairs from Admin → Gallery) ─── */}
        <section className="py-8 md:py-10" aria-labelledby="ba-title">
          <Wrap>
            <SectionHead id="ba-title" badge="Results" title="Before & After" sub={pairs.length ? (pairs.every((x) => x.styleInspiration) ? 'Drag the handle to compare. These are illustrative examples of our styling, not client photos.' : pairs.some((x) => x.styleInspiration) ? 'Drag the handle to compare. Pairs marked "Illustrative example" are not client photos.' : 'Drag the handle to compare real client transformations.') : undefined} />
            {pairs.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                {pairs.map((p) => (
                  <figure key={p.pairId ?? p.id} className="bg-white rounded-2xl border border-[#F3DCE5] overflow-hidden">
                    <BeforeAfterSlider before={p.beforeImage} after={p.afterImage} title={p.title} />
                    <figcaption className="px-4 py-3">
                      <p className="text-[15px] font-semibold text-[#29212A]">{p.title}</p>
                      {p.serviceType && <p className="text-xs text-[#6B7280]">{p.serviceType}</p>}
                      {p.styleInspiration && (
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#FFF0F5] border border-[#F3DCE5] px-2 py-0.5 text-[10px] font-semibold text-[#BE185D]">Illustrative example</span>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="max-w-xl mx-auto rounded-2xl border border-dashed border-[#F3DCE5] bg-white px-6 py-7 text-center">
                <ImageOff className="mx-auto text-[#F9A8C4]" size={26} />
                <p className="mt-2 font-semibold text-[#29212A]">Transformations coming soon</p>
                <p className="text-sm text-[#6B7280]">We only share real client results, with permission. Meanwhile, browse our recent work.</p>
                <Link to="/gallery" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#E91E63] hover:underline">View gallery <ArrowRight size={14} /></Link>
              </div>
            )}
          </Wrap>
        </section>

        {/* ── Packages & pricing ──────────────────────────────────── */}
        {(pkgQ.isLoading || packages.length > 0) && (
          <section id="packages" className="bg-white py-8 md:py-10 border-y border-[#F3DCE5] scroll-mt-20">
            <Wrap>
              <SectionHead badge="Packages & Pricing" title="Choose Your Perfect Package" sub="Professional artistry and quality products in every package." />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 max-w-5xl mx-auto pt-2">
                {pkgQ.isLoading
                  ? Array.from({ length: 3 }, (_, i) => <div key={i} className="h-80 rounded-2xl bg-[#FFF7F8] border border-[#F3DCE5] animate-pulse" />)
                  : packages.map((p) => <PackageCard key={p.packageId} p={p} />)}
              </div>
            </Wrap>
          </section>
        )}

        {/* ── Custom services ─────────────────────────────────────── */}
        <section className="pt-8 md:pt-10 pb-10 md:pb-12">
          <Wrap>
            <div className="relative overflow-hidden rounded-2xl border border-[#F9D5C2] px-5 py-6 md:px-8 md:py-7 flex flex-col md:flex-row md:items-center gap-4 md:gap-8"
              style={{ background: 'linear-gradient(120deg,#FFF0F5 0%,#FFF1EA 60%,#FFE9DC 100%)' }}>
              <Flower2 className="absolute -right-4 -bottom-6 text-[#F9A8C4]/40 hidden md:block" size={130} aria-hidden="true" />
              <div className="relative flex-1">
                <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#E91E63]">Custom Services</span>
                <h2 className="np-svc-h2 mt-1 font-bold text-[#29212A]">Need Something Special?</h2>
                <p className="mt-1.5 text-sm text-[#6B7280] max-w-xl">Can't find exactly what you need? We create fully customised looks for your occasion, preferences and budget.</p>
              </div>
              <Link to="/contact" className="relative np-btn-primary h-10 px-5 inline-flex items-center justify-center gap-2 text-[13px] whitespace-nowrap self-start md:self-auto">
                Contact Us for Custom Services <ArrowRight size={15} />
              </Link>
            </div>
          </Wrap>
        </section>

      </main>

      <Footer />
    </div>
  );
};

export default Services;
