import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SafeImage from '@/components/services/SafeImage';
import BeforeAfterSlider from '@/components/services/BeforeAfterSlider';
import GalleryLightbox, { type LightboxService } from '@/components/gallery/GalleryLightbox';
import { galleryApi, siteSettingsApi } from '@/lib/apiService';
import { heroBannersApi } from '@/lib/heroBanners';
import { servicesApi, serviceBookingUrl } from '@/lib/services';
import type { GalleryImage, GalleryCategory } from '@/lib/galleryUtils';
import { ZoomIn, Star, Instagram, ImageOff, ArrowRight, Sparkles, Images } from 'lucide-react';

const PAGE = 12;

const Wrap = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`max-w-[1360px] mx-auto px-3 sm:px-5 lg:px-8 ${className}`}>{children}</div>
);

function SectionHead({ badge, title, sub, id }: { badge: string; title: string; sub?: string; id?: string }) {
  return (
    <div className="text-center mb-5 md:mb-6">
      <span className="inline-block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#E91E63] bg-[#FFF0F5] px-3 py-1 rounded-full">{badge}</span>
      <h2 id={id} className="np-gal-h2 mt-2.5 font-bold text-[#29212A]">{title}</h2>
      {sub && <p className="mt-2 text-sm text-[#6B7280] max-w-2xl mx-auto leading-relaxed">{sub}</p>}
    </div>
  );
}

/** An image belongs to a category whether it stores the seed id (gc-1) or the record id. */
const inCategory = (img: GalleryImage, c: GalleryCategory) =>
  img.galleryCategoryId === c.categoryId || img.galleryCategoryId === c.id;

/** Instagram handle from the configured profile URL, e.g. https://instagram.com/nerubeauty → @nerubeauty */
const igHandle = (url: string) => {
  try { const h = new URL(url).pathname.split('/').filter(Boolean)[0]; return h ? `@${h}` : null; } catch { return null; }
};

/* ─── Card ──────────────────────────────────────────────────────────── */
function GalleryCard({ img, category, onOpen, eager }: { img: GalleryImage; category: string; onOpen: () => void; eager?: boolean }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="np-gal-card group relative block w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#FFF0F5] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E63] focus-visible:ring-offset-2"
      aria-label={`View ${img.title}`}
    >
      <SafeImage
        src={img.imageUrl}
        alt={img.imageAlt || img.title}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        style={{ objectPosition: img.focalPoint || 'center' }}
      />
      <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
      <span className="absolute inset-0 bg-[#831843]/0 group-hover:bg-[#831843]/15 transition-colors duration-300" />
      {img.featured && (
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-[#E91E63]">
          <Star size={10} className="fill-[#E91E63]" /> Featured
        </span>
      )}
      <span className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 text-[#E91E63] flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity" aria-hidden="true">
        <ZoomIn size={15} />
      </span>
      <span className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
        <span className="block text-[13px] sm:text-[15px] font-semibold text-white leading-tight line-clamp-1">{img.title}</span>
        <span className="block text-[11px] sm:text-xs text-white/80 mt-0.5 line-clamp-1">
          {category}{img.styleInspiration ? ' · Inspiration' : ''}
        </span>
      </span>
    </button>
  );
}

/* ═══ Page ═════════════════════════════════════════════════════════════ */
const Gallery = () => {
  const [active, setActive] = useState('all');
  const [shown, setShown] = useState(PAGE);
  const [lightbox, setLightbox] = useState<{ list: GalleryImage[]; index: number } | null>(null);

  const imagesQ = useQuery({ queryKey: ['gallery', 'images', 'public'], queryFn: () => galleryApi.getImages({ active: true }), staleTime: 30_000, refetchOnWindowFocus: true });
  const catsQ = useQuery({ queryKey: ['gallery', 'categories'], queryFn: () => galleryApi.getCategories(), staleTime: 60_000 });
  const pairsQ = useQuery({ queryKey: ['before-after', 'active'], queryFn: () => galleryApi.getBeforeAfter(true), staleTime: 60_000 });
  const heroQ = useQuery({ queryKey: ['hero-banners', 'public', 'gallery'], queryFn: () => heroBannersApi.getPublic('gallery'), staleTime: 30_000 });
  const servicesQ = useQuery({ queryKey: ['services', 'public'], queryFn: () => servicesApi.list(), staleTime: 60_000 });
  const settingsQ = useQuery({ queryKey: ['site-settings'], queryFn: () => siteSettingsApi.get(), staleTime: 60_000 });

  const images = useMemo(() => imagesQ.data ?? [], [imagesQ.data]);
  const pairs = pairsQ.data ?? [];
  const categories = useMemo(() => (catsQ.data ?? []).filter((c) => c.active), [catsQ.data]);

  const catOf = (img: GalleryImage) => categories.find((c) => inCategory(img, c));
  const catName = (img: GalleryImage) => catOf(img)?.name ?? 'Gallery';
  const countFor = (c: GalleryCategory) => images.filter((i) => inCategory(i, c)).length + (c.slug === 'before-after' ? pairs.length : 0);

  const filtered = useMemo(() => {
    if (active === 'all') return images;
    const c = categories.find((x) => x.categoryId === active || x.id === active);
    return c ? images.filter((i) => inCategory(i, c)) : [];
  }, [images, categories, active]);
  const visible = filtered.slice(0, shown);
  const featured = images.filter((i) => i.featured).slice(0, 6);
  const activeCat = categories.find((x) => x.categoryId === active || x.id === active);

  const serviceFor = (img: Pick<GalleryImage, 'relatedServiceId'>): LightboxService | null => {
    const s = img.relatedServiceId ? servicesQ.data?.find((x) => x.serviceId === img.relatedServiceId) : undefined;
    return s ? { serviceId: s.serviceId, title: s.title, bookingUrl: serviceBookingUrl(s) } : null;
  };

  const instagram = settingsQ.data?.instagram || '';
  const handle = instagram ? igHandle(instagram) : null;
  const socialImages = images.filter((i) => i.showInSocial).slice(0, 8);

  const hero = heroQ.data?.[0];
  const heroImg = hero ? (hero.mediaType === 'video' ? hero.posterImage || hero.desktopImage : hero.desktopImage) : '/uploads/banners/seed-gallery-hero.webp';
  const heroMobile = hero?.mobileImage || heroImg;

  const pick = (id: string) => { setActive(id); setShown(PAGE); };

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="np-gal flex-grow">
        {/* ── Hero (Admin → Hero Banners → "Gallery page hero") ───── */}
        <section className="np-gal-hero relative overflow-hidden" aria-labelledby="gallery-title">
          {heroImg && (
            <>
              <SafeImage src={heroMobile} alt={hero?.imageAlt || ''} className="md:hidden w-full h-[180px] object-cover object-[70%_30%]" {...({ fetchpriority: 'high' } as Record<string, string>)} />
              <div className="np-gal-hero-media hidden md:block absolute inset-y-0 right-0 w-[56%] lg:w-[52%]">
                <SafeImage src={heroImg} alt={hero?.imageAlt || ''} className="w-full h-full object-cover object-[66%_8%]" {...({ fetchpriority: 'high' } as Record<string, string>)} />
              </div>
            </>
          )}
          <Wrap className="relative md:h-full flex items-center py-5 md:py-0">
            <div className="np-gal-rise max-w-[470px]">
              <span className="inline-block text-[11px] font-semibold tracking-[0.2em] uppercase text-[#BE185D] bg-white/80 border border-[#F9C6D7] px-3 py-1 rounded-full">
                {hero ? hero.subtitle || 'Our Gallery' : 'Our Gallery'}
              </span>
              <h1 id="gallery-title" className="np-gal-h1 mt-2.5 font-bold text-[#29212A] leading-[1.12]">
                {hero?.heading ?? 'Beauty Artistry'}{' '}
                {(hero ? hero.highlightedHeading : 'Gallery') && <span className="np-grad-text">{hero ? hero.highlightedHeading : 'Gallery'}</span>}
              </h1>
              <p className="mt-2 text-sm md:text-[15px] text-[#4B4450] leading-relaxed">
                {hero?.description ?? 'Discover beautiful looks, elegant styles and artistry for every special occasion.'}
              </p>
              {images.length > 0 && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#831843]">
                  <Images size={15} /> {images.length} looks in our gallery
                </p>
              )}
            </div>
          </Wrap>
        </section>

        {/* ── Category filters (sticky, below the header) ─────────── */}
        <nav className="np-gal-bar sticky top-16 lg:top-[68px] z-30 bg-[#FFF5F7]/95 backdrop-blur border-b border-[#F3DCE5]" aria-label="Gallery categories">
          <Wrap>
            <div className="np-noscroll flex gap-2 overflow-x-auto py-2.5 -mx-3 px-3 sm:mx-0 sm:px-0">
              {[{ id: 'all', name: 'All Work', count: images.length }, ...categories.map((c) => ({ id: c.categoryId || c.id, name: c.name, count: countFor(c) }))].map(({ id, name, count }) => {
                const on = active === id;
                return (
                  <button
                    key={id}
                    onClick={() => pick(id)}
                    aria-pressed={on}
                    className={`flex-shrink-0 h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E63]/40 ${
                      on ? 'text-white shadow-[0_4px_14px_-6px_rgba(233,30,99,0.6)]' : 'bg-white text-[#29212A] border border-[#F3DCE5] hover:border-[#F9A8C4]'
                    }`}
                    style={on ? { background: 'var(--np-gradient)' } : undefined}
                  >
                    {name}
                    {!imagesQ.isLoading && <span className={`ml-1.5 text-[11px] ${on ? 'text-white/85' : 'text-[#9CA3AF]'}`}>{count}</span>}
                  </button>
                );
              })}
            </div>
          </Wrap>
        </nav>

        {/* ── Grid ─────────────────────────────────────────────────── */}
        <section className="py-5 md:py-7" aria-label="Gallery images">
          <Wrap>
            {imagesQ.isLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 xl:gap-5">
                {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[4/3] rounded-xl bg-[#FDE7EF] animate-pulse" />)}
              </div>
            ) : imagesQ.isError ? (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-700">
                We couldn't load the gallery right now. Please refresh the page.
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#F3DCE5] bg-white px-6 py-8 text-center">
                <ImageOff className="mx-auto text-[#F9A8C4]" size={26} />
                <p className="mt-2 font-semibold text-[#29212A]">No looks in {activeCat?.name ?? 'this category'} yet</p>
                <p className="text-sm text-[#6B7280]">New work is added regularly — check back soon.</p>
                {activeCat?.slug === 'before-after' && pairs.length > 0 ? (
                  <a href="#before-after" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#E91E63] hover:underline">See before &amp; after comparisons <ArrowRight size={14} /></a>
                ) : (
                  <button onClick={() => pick('all')} className="mt-3 text-sm font-semibold text-[#E91E63] hover:underline">View all work</button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 xl:gap-5">
                  {visible.map((img, i) => (
                    <GalleryCard key={img.imageId ?? img.id} img={img} category={catName(img)} eager={i < 4} onOpen={() => setLightbox({ list: filtered, index: i })} />
                  ))}
                </div>
                {filtered.length > shown && (
                  <div className="mt-5 text-center">
                    <button onClick={() => setShown((s) => s + PAGE)} className="h-10 px-5 rounded-[10px] border border-[#F3DCE5] bg-white text-[13px] font-semibold text-[#E91E63] hover:bg-[#FFF0F5]">
                      Load more ({filtered.length - shown} more)
                    </button>
                  </div>
                )}
                {images.some((i) => i.styleInspiration) && (
                  <p className="mt-4 text-center text-xs text-[#9CA3AF]">Images marked “Inspiration” are sample looks for style ideas, not photos of our clients.</p>
                )}
              </>
            )}
          </Wrap>
        </section>

        {/* ── Featured looks ──────────────────────────────────────── */}
        {featured.length > 0 && (
          <section className="bg-white border-y border-[#F3DCE5] py-8 md:py-10" aria-labelledby="featured-title">
            <Wrap>
              <SectionHead id="featured-title" badge="Highlights" title="Featured Beauty Looks" />
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 xl:gap-5">
                {featured.map((img, i) => (
                  <figure key={img.imageId ?? img.id} className="np-gal-card group bg-white rounded-xl border border-[#F3DCE5] overflow-hidden">
                    <button type="button" onClick={() => setLightbox({ list: featured, index: i })} className="relative block w-full aspect-[4/3] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E91E63]" aria-label={`View ${img.title}`}>
                      <SafeImage src={img.imageUrl} alt={img.imageAlt || img.title} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" style={{ objectPosition: img.focalPoint || 'center' }} />
                    </button>
                    <figcaption className="px-4 py-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#29212A] truncate">{img.title}</p>
                        <p className="text-xs text-[#6B7280] truncate">{catName(img)}{img.styleInspiration ? ' · Inspiration' : ''}</p>
                      </div>
                      {serviceFor(img) && (
                        <Link to={serviceFor(img)!.bookingUrl} className="flex-shrink-0 text-[12px] font-semibold text-[#E91E63] hover:underline">Book this look</Link>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </Wrap>
          </section>
        )}

        {/* ── Before & After (consented client pairs, or labelled examples) ── */}
        <section id="before-after" className="py-8 md:py-10 scroll-mt-32" aria-labelledby="ba-title">
          <Wrap>
            <SectionHead id="ba-title" badge="Results" title="Before & After" sub={pairs.length ? (pairs.every((x) => x.styleInspiration) ? 'Drag the handle to compare. These are illustrative examples of our styling, not client photos.' : pairs.some((x) => x.styleInspiration) ? 'Drag the handle to compare. Pairs marked "Illustrative example" are not client photos.' : 'Drag the handle to compare real client transformations.') : undefined} />
            {pairs.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5">
                {pairs.map((p) => (
                  <figure key={p.pairId ?? p.id} className="bg-white rounded-xl border border-[#F3DCE5] overflow-hidden">
                    <BeforeAfterSlider before={p.beforeImage} after={p.afterImage} title={p.title} />
                    <figcaption className="px-4 py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[15px] font-semibold text-[#29212A]">{p.title}</p>
                          {p.serviceType && <p className="text-xs text-[#6B7280]">{p.serviceType}</p>}
                        </div>
                        {serviceFor(p) && (
                          <Link to={serviceFor(p)!.bookingUrl} className="flex-shrink-0 text-[12px] font-semibold text-[#E91E63] hover:underline">Book this look</Link>
                        )}
                      </div>
                      {p.styleInspiration && (
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#FFF0F5] border border-[#F3DCE5] px-2 py-0.5 text-[10px] font-semibold text-[#BE185D]">Illustrative example</span>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="max-w-xl mx-auto rounded-2xl border border-dashed border-[#F3DCE5] bg-white px-6 py-6 text-center">
                <ImageOff className="mx-auto text-[#F9A8C4]" size={24} />
                <p className="mt-2 font-semibold text-[#29212A]">Transformations coming soon</p>
                <p className="text-sm text-[#6B7280]">We only publish real client results, shared with their permission.</p>
              </div>
            )}
          </Wrap>
        </section>

        {/* ── Instagram (only with a configured official profile) ─── */}
        {instagram && handle && socialImages.length > 0 && (
          <section className="bg-white border-y border-[#F3DCE5] py-7 md:py-8" aria-labelledby="ig-title">
            <Wrap className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-8">
              <div className="lg:w-[300px] flex-shrink-0 flex items-start gap-3">
                <span className="w-11 h-11 rounded-xl text-white flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)' }}>
                  <Instagram size={20} />
                </span>
                <div>
                  <h2 id="ig-title" className="text-lg font-bold text-[#29212A]">{handle}</h2>
                  <p className="text-[13px] text-[#6B7280]">Beauty inspiration from our salon. Follow us for new looks.</p>
                  <a href={instagram} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] border border-[#F3DCE5] text-[13px] font-semibold text-[#E91E63] hover:bg-[#FFF0F5]">
                    <Instagram size={14} /> Follow on Instagram
                  </a>
                </div>
              </div>
              <div className="np-noscroll flex-1 flex lg:grid lg:grid-cols-8 gap-2 overflow-x-auto -mx-3 px-3 lg:mx-0 lg:px-0">
                {socialImages.map((img) => (
                  <button key={img.imageId ?? img.id} type="button" onClick={() => setLightbox({ list: socialImages, index: socialImages.indexOf(img) })} className="flex-shrink-0 w-24 sm:w-28 lg:w-auto aspect-square rounded-lg overflow-hidden group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E63]" aria-label={`View ${img.title}`}>
                    <SafeImage src={img.imageUrl} alt={img.imageAlt || img.title} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" style={{ objectPosition: img.focalPoint || 'center' }} />
                  </button>
                ))}
              </div>
            </Wrap>
          </section>
        )}

        {/* ── Page CTA. The shared footer already has a "Book Appointment"
               banner right below, so this one links to services instead
               of repeating the same booking button. ─────────────────── */}
        <section className="py-8 md:py-10">
          <Wrap>
            <div className="rounded-2xl border border-[#F9D5C2] px-5 py-5 md:px-8 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6" style={{ background: 'linear-gradient(120deg,#FFF0F5 0%,#FFF0E8 100%)' }}>
              <span className="hidden sm:flex w-11 h-11 rounded-xl bg-white text-[#E91E63] items-center justify-center flex-shrink-0 border border-[#F3DCE5]"><Sparkles size={19} /></span>
              <div className="flex-1">
                <h2 className="np-gal-h2 font-bold text-[#29212A]">Love What You See?</h2>
                <p className="text-sm text-[#6B7280]">Let us create your perfect look — explore the services behind these looks.</p>
              </div>
              <Link to="/services" className="h-10 px-5 inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#E91E63]/40 bg-white text-[13px] font-semibold text-[#E91E63] hover:bg-[#FFF0F5] self-start sm:self-auto">
                Explore Services <ArrowRight size={15} />
              </Link>
            </div>
          </Wrap>
        </section>
      </main>

      <Footer />

      {lightbox && (
        <GalleryLightbox
          items={lightbox.list}
          index={lightbox.index}
          onIndex={(i) => setLightbox((l) => (l ? { ...l, index: i } : l))}
          onClose={() => setLightbox(null)}
          categoryName={catName}
          serviceFor={serviceFor}
        />
      )}
    </div>
  );
};

export default Gallery;
