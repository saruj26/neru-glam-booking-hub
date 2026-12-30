import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  ChevronLeft, ChevronRight, X, ZoomIn, Clock, Tag,
  ArrowRight, Check, Sparkles, ArrowLeft,
} from 'lucide-react';
import { servicesApi, formatPrice, formatDuration, serviceBookingUrl, mediaUrl, type SalonService } from '@/lib/services';
import { serviceCategoriesApi } from '@/lib/apiService';

/* View model: API service with display-ready price and absolute image URLs. */
type ServiceView = SalonService & { priceLabel: string; durationLabel: string | null };

function toView(s: SalonService): ServiceView {
  const images = (s.images?.length ? s.images : [s.image]).filter(Boolean).map(mediaUrl);
  return { ...s, image: mediaUrl(s.image) || images[0] || '', images, priceLabel: formatPrice(s.price), durationLabel: formatDuration(s.durationMinutes) };
}

const bookingUrl = (s: ServiceView) => serviceBookingUrl(s);

/* ── Image Carousel ────────────────────────────────────────────── */
function ImageCarousel({ images, title, frameClass = 'aspect-[4/3]' }: { images: string[]; title: string; frameClass?: string }) {
  const [active, setActive]     = useState(0);
  const [lightbox, setLightbox] = useState(false);

  /* keyboard nav in lightbox */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!lightbox) return;
      if (e.key === 'ArrowRight') setActive(a => (a + 1) % images.length);
      if (e.key === 'ArrowLeft')  setActive(a => (a - 1 + images.length) % images.length);
      if (e.key === 'Escape')     setLightbox(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox, images.length]);

  /* body scroll lock */
  useEffect(() => {
    document.body.style.overflow = lightbox ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [lightbox]);

  const prev = () => setActive(a => (a - 1 + images.length) % images.length);
  const next = () => setActive(a => (a + 1) % images.length);

  if (!images.length) return null;

  return (
    <>
      {/* ── Main viewer ──────────────────────────────────────────── */}
      <div className={`relative rounded-2xl overflow-hidden bg-[#FFF0F5] group ${frameClass}`}>
        <div className="relative w-full h-full overflow-hidden cursor-zoom-in" onClick={() => setLightbox(true)}>
          {images.map((src, i) => (
            <img key={i} src={src} alt={`${title} ${i + 1}`}
              loading={i === 0 ? 'eager' : 'lazy'}
              className={`absolute inset-0 w-full h-full object-cover object-[center_12%] transition-opacity duration-400 ${i === active ? 'opacity-100' : 'opacity-0'}`} />
          ))}
          {/* Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
          {/* Zoom hint */}
          <div className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <ZoomIn size={16} className="text-white" />
          </div>
          {images.length > 1 && (
            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white text-xs font-bold">
              {active + 1} / {images.length}
            </div>
          )}
        </div>

        {/* Prev / Next arrows (visible when > 1 image) */}
        {images.length > 1 && (
          <>
            <button onClick={e => { e.stopPropagation(); prev(); }}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70 transition-colors opacity-0 group-hover:opacity-100 z-10">
              <ChevronLeft size={18} />
            </button>
            <button onClick={e => { e.stopPropagation(); next(); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/70 transition-colors opacity-0 group-hover:opacity-100 z-10">
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {/* ── Dots, overlaid so the frame height never changes ─────── */}
      {images.length > 1 && (
        <div className="relative -mt-8 mb-2 flex justify-center gap-1.5 z-10 pointer-events-none">
          {images.map((_, i) => (
            <button key={i} onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`}
              className="pointer-events-auto rounded-full transition-all duration-200 h-2"
              style={{ width: i === active ? '20px' : '8px', background: i === active ? '#fff' : 'rgba(255,255,255,0.55)' }} />
          ))}
        </div>
      )}

      {/* ── Lightbox ─────────────────────────────────────────────── */}
      {lightbox && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center"
          onClick={() => setLightbox(false)}>
          {/* Close */}
          <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors z-10"
            onClick={() => setLightbox(false)}>
            <X size={20} />
          </button>

          {/* Counter */}
          <div className="absolute top-5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold">
            {active + 1} / {images.length}
          </div>

          {/* Image */}
          <div className="relative flex items-center justify-center w-full h-full px-16"
            onClick={e => e.stopPropagation()}>
            <img src={images[active]} alt={title}
              className="max-h-[80vh] max-w-full rounded-xl object-contain shadow-2xl" />
          </div>

          {/* Arrows */}
          {images.length > 1 && (
            <>
              <button onClick={e => { e.stopPropagation(); prev(); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors">
                <ChevronLeft size={22} />
              </button>
              <button onClick={e => { e.stopPropagation(); next(); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors">
                <ChevronRight size={22} />
              </button>
            </>
          )}

          {/* Bottom thumbnails in lightbox */}
          {images.length > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 overflow-x-auto max-w-[90vw] pb-1"
              onClick={e => e.stopPropagation()}>
              {images.map((src, i) => (
                <button key={i} onClick={() => setActive(i)} className="flex-shrink-0">
                  <div className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${i === active ? 'border-white' : 'border-white/20 opacity-50 hover:opacity-80'}`}>
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

/* ═══ Page ══════════════════════════════════════════════════════════ */

export default function ServiceDetail() {
  const { id }    = useParams<{ id: string }>();
  const navigate  = useNavigate();
  const [service, setService] = useState<ServiceView | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryName, setCategoryName] = useState<string>('');

  useEffect(() => {
    if (!id) { navigate('/services'); return; }
    let alive = true;
    setLoading(true);
    servicesApi.get(id)
      .then((s) => {
        if (!alive) return;
        setService(toView(s));
        serviceCategoriesApi.getActive()
          .then((cats) => alive && setCategoryName(cats.find((c) => c.slug === s.category)?.name ?? ''))
          .catch(() => {});
      })
      .catch(() => alive && setService(null))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-neru-rose border-t-transparent animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow flex items-center justify-center">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-300 mb-2">Service not found</p>
            <Link to="/services" className="text-neru-rose text-sm font-semibold hover:underline">← Back to services</Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const images = service.images?.length ? service.images : [service.image].filter(Boolean);

  const included = [
    'Professional consultation',
    'Full face makeup application',
    'Premium long-wear products',
    'Setting spray for lasting finish',
    'Touch-up tips & guidance',
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      {/* Compact detail: everything fits in one laptop screen (header + ~620px) */}
      <main className="flex-grow bg-[#FFF7F8]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-5">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-[13px] text-[#6B7280] mb-3" aria-label="Breadcrumb">
            <Link to="/services" className="inline-flex items-center gap-1 font-medium hover:text-[#E91E63] transition-colors">
              <ArrowLeft size={14} /> All Services
            </Link>
            <ChevronRight size={13} className="text-[#D1A3B5]" />
            <Link to={`/services?category=${service.category}`} className="hover:text-[#E91E63] transition-colors">{categoryName || service.category}</Link>
            <ChevronRight size={13} className="text-[#D1A3B5]" />
            <span className="text-[#29212A] font-medium truncate">{service.title}</span>
          </nav>

          <article className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-5 lg:gap-8 bg-white rounded-2xl border border-[#F3DCE5] shadow-[0_10px_30px_-18px_rgba(233,30,99,0.35)] p-3 sm:p-4 lg:p-5">
            {/* Photo — fills the card height on desktop */}
            <div>
              <ImageCarousel images={images} title={service.title}
                frameClass="aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:h-[clamp(380px,calc(100vh-190px),560px)]" />
            </div>

            {/* Details */}
            <div className="flex flex-col justify-center min-w-0 lg:py-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#BE185D] bg-[#FFF0F5] border border-[#F9C6D7] px-2.5 py-1 rounded-full">
                  <Sparkles size={12} /> {categoryName || service.category}
                </span>
                {!service.active && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/90 text-white">Unavailable</span>
                )}
              </div>

              <h1 className="mt-3 font-bold text-[#29212A] leading-[1.15]"
                style={{ fontFamily: "'Playfair Display',serif", fontSize: 'clamp(26px, 1.4vw + 16px, 34px)' }}>
                {service.title}
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[#4B4450]">{service.description}</p>

              {/* Price + duration */}
              <div className="mt-4 flex items-stretch rounded-xl border border-[#F3DCE5] overflow-hidden">
                <div className="flex-1 px-4 py-3 bg-gradient-to-br from-[#FFF0F5] to-[#FFF5EC]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9F5A76] flex items-center gap-1"><Tag size={12} /> Starting price</p>
                  <p className="mt-0.5 text-2xl font-extrabold text-[#29212A]">{service.priceLabel}</p>
                </div>
                <div className="flex-1 px-4 py-3 border-l border-[#F3DCE5]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9F5A76] flex items-center gap-1"><Clock size={12} /> Duration</p>
                  <p className="mt-1 text-[15px] font-semibold text-[#29212A]">{service.durationLabel ?? 'Varies by look'}</p>
                </div>
              </div>

              {/* What's included */}
              <div className="mt-4">
                <p className="text-sm font-semibold text-[#29212A] mb-2">What's included</p>
                <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-2">
                  {included.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-[13.5px] text-[#4B4450]">
                      <span className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--np-gradient)' }}>
                        <Check size={9} className="text-white" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Actions */}
              <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
                {service.active ? (
                  <Link to={bookingUrl(service)} className="np-btn-primary flex-1 inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-semibold">
                    Book This Service <ArrowRight size={15} />
                  </Link>
                ) : (
                  <div className="flex-1 flex items-center justify-center h-11 rounded-[10px] bg-gray-100 text-gray-400 font-semibold text-sm">
                    Currently Unavailable
                  </div>
                )}
                <Link to="/contact" className="sm:w-auto inline-flex items-center justify-center h-11 px-5 rounded-[10px] border border-[#F3DCE5] bg-white text-sm font-semibold text-[#E91E63] hover:bg-[#FFF0F5] transition-colors">
                  Ask a Question
                </Link>
              </div>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
