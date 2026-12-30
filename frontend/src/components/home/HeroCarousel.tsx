import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { heroBannersApi, type PublicHeroBanner } from '@/lib/heroBanners';
import { mediaUrl } from '@/lib/api';
import { SpaIllustration } from '@/components/customer/PortalArt';

/* ─── Environment hooks ─────────────────────────────────────────────── */
function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** Heavy parallax only on capable desktops with a real mouse. */
function useCanParallax() {
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)');
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
  const lowEnd = !!nav && ((nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2);
  return finePointer && !reduced && !lowEnd;
}

const SPEED: Record<string, number> = { slow: 1.5, normal: 1, fast: 0.65 };

/* ─── Small helpers ─────────────────────────────────────────────────── */
const isExternal = (url: string) => /^https?:\/\//i.test(url);

function HeroButton({
  to, label, primary, light, tabIndex,
}: { to: string; label: string; primary?: boolean; light?: boolean; tabIndex?: number }) {
  const cls = primary
    ? 'np-btn-primary inline-flex items-center justify-center gap-2 h-11 px-6 text-sm'
    : `inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl text-sm font-semibold transition-all hover:-translate-y-0.5 ${
        light
          ? 'text-white bg-white/15 ring-1 ring-white/45 hover:bg-white/25'
          : 'text-[#E91E63] bg-white/80 ring-1 ring-[#F3DCE5] hover:bg-white shadow-sm'
      }`;
  const content = (<>{label}{primary && <ArrowRight size={16} />}</>);
  return isExternal(to)
    ? <a href={to} className={cls} tabIndex={tabIndex} target="_blank" rel="noopener noreferrer">{content}</a>
    : <Link to={to} className={cls} tabIndex={tabIndex}>{content}</Link>;
}

/** Golden sparkles + soft bokeh on the image side; purely decorative. */
function HeroDecor({ align }: { align: string }) {
  const side = align === 'right' ? 'left-[4%]' : 'right-[4%]';
  const sparkles = [
    { t: '14%', x: '8%',  s: 18, d: '0s'   },
    { t: '30%', x: '36%', s: 12, d: '1.1s' },
    { t: '62%', x: '18%', s: 14, d: '0.6s' },
    { t: '78%', x: '44%', s: 10, d: '1.8s' },
    { t: '22%', x: '58%', s: 11, d: '2.3s' },
  ];
  return (
    <div aria-hidden="true" className={`hidden md:block absolute inset-y-0 ${side} w-[46%] pointer-events-none z-[2]`}>
      <div className="np-depth-1 absolute inset-0">
        <span className="np-bokeh absolute top-[12%] left-[20%] w-24 h-24 rounded-full bg-white/25 blur-2xl" style={{ '--d': '0s' } as CSSProperties} />
        <span className="np-bokeh absolute bottom-[10%] left-[52%] w-32 h-32 rounded-full bg-[#FBCFE8]/40 blur-3xl" style={{ '--d': '2s' } as CSSProperties} />
      </div>
      <div className="np-depth-2 absolute inset-0">
        {sparkles.map((p, i) => (
          <svg key={i} viewBox="0 0 24 24" width={p.s} height={p.s} className="np-sparkle absolute drop-shadow-[0_0_6px_rgba(253,224,71,0.8)]"
            style={{ top: p.t, left: p.x, '--d': p.d } as CSSProperties}>
            <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill="#FCD34D" />
          </svg>
        ))}
      </div>
    </div>
  );
}

/* ─── One slide (also used by the admin preview) ────────────────────── */
export function HeroSlideView({
  banner, active, index, total, eager, loadMedia, reducedMotion, playing, asH1,
}: {
  banner: PublicHeroBanner;
  active: boolean;
  index: number;
  total: number;
  eager?: boolean;
  loadMedia: boolean;
  reducedMotion: boolean;
  playing: boolean;
  asH1?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const light = banner.textColor === 'light';
  const align = banner.contentAlignment;
  const spd = SPEED[banner.animationSpeed] ?? 1;
  const isVideo = banner.mediaType === 'video' && !!banner.videoUrl;
  const desktop = mediaUrl(isVideo ? banner.posterImage || banner.desktopImage : banner.desktopImage);
  const mobile = mediaUrl(banner.mobileImage) || desktop;
  const bg = banner.backgroundGradient || banner.backgroundColor || '#FFF1F2';
  const Heading = asH1 ? 'h1' : 'h2';

  // Play the video only while its slide is visible and the carousel is running.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active && playing && banner.videoAutoplay && !reducedMotion) v.play().catch(() => { /* autoplay blocked: poster stays */ });
    else v.pause();
  }, [active, playing, banner.videoAutoplay, reducedMotion]);

  // Readability scrim on the text side; strength follows text colour.
  const tint = light ? '40,10,25' : '255,247,248';
  const scrim =
    align === 'center'
      ? `radial-gradient(ellipse at center, rgba(${tint},${light ? 0.55 : 0.8}) 0%, rgba(${tint},0) 70%)`
      : `linear-gradient(${align === 'right' ? 270 : 90}deg, rgba(${tint},${light ? 0.7 : 0.85}) 0%, rgba(${tint},${light ? 0.45 : 0.55}) 32%, rgba(${tint},0) 62%)`;

  const t = light
    ? { label: 'text-white/90 bg-white/15 ring-white/30', h: 'text-white', p: 'text-white/90' }
    : { label: 'text-[#BE185D] bg-white/75 ring-[#F9C6D7]', h: 'text-[#29212A]', p: 'text-[#4B3F47]' };

  const tab = active ? undefined : -1;

  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}`}
      aria-hidden={!active}
      data-active={active}
      className={`np-hero-slide md:absolute md:inset-0 ${active ? 'relative' : 'absolute inset-0'} np-anim-${banner.animationType}`}
      style={{ '--spd': spd, '--dur': `${banner.slideDuration}s`, '--fy': `${banner.imageFocusY ?? 15}%` } as CSSProperties}
    >
      {/* Media: stacked on phones, full-bleed behind the text from tablet up */}
      <div className="relative h-[230px] sm:h-[300px] md:absolute md:inset-0 md:h-auto overflow-hidden" style={{ background: bg }}>
        {loadMedia && (
          isVideo ? (
            <video
              ref={videoRef}
              className="np-media absolute inset-0 w-full h-full object-cover object-[75%_var(--fy)]"
              src={mediaUrl(banner.videoUrl)}
              poster={desktop || undefined}
              muted
              playsInline
              loop={banner.videoLoop}
              preload={active ? 'auto' : 'none'}
              aria-label={banner.imageAlt || undefined}
            />
          ) : desktop ? (
            <picture>
              {mobile !== desktop && <source media="(max-width: 767px)" srcSet={mobile} />}
              <img
                src={desktop}
                alt={banner.imageAlt || ''}
                className="np-media absolute inset-0 w-full h-full object-cover object-[75%_var(--fy)] md:object-[50%_var(--fy)]"
                loading={eager ? 'eager' : 'lazy'}
                decoding={eager ? 'sync' : 'async'}
                {...({ fetchpriority: eager ? 'high' : 'low' } as Record<string, string>)}
                width={1920}
                height={800}
              />
            </picture>
          ) : null
        )}
        {banner.overlayOpacity > 0 && (
          <div className="absolute inset-0 z-[1]" style={{ background: banner.overlayColor || '#000', opacity: banner.overlayOpacity }} />
        )}
        <div className="hidden md:block absolute inset-0 z-[1]" style={{ background: scrim }} />
      </div>

      {banner.animationType !== 'none' && !reducedMotion && <HeroDecor align={align} />}

      {/* Content */}
      <div className="relative z-[3] md:h-full" style={{ background: undefined }}>
        <div
          className={`container mx-auto px-4 md:px-20 lg:px-24 md:h-full flex items-center py-6 md:py-0 ${
            align === 'center' ? 'justify-center text-center' : align === 'right' ? 'justify-end' : 'justify-start'
          }`}
        >
          <div className={`max-w-[520px] ${align === 'center' ? 'mx-auto' : ''} md:px-2`}>
            {banner.subtitle && (
              <span
                className={`np-rise inline-block text-[11px] sm:text-xs font-semibold tracking-[0.18em] uppercase px-3.5 py-1.5 rounded-full ring-1 backdrop-blur-sm mb-4 ${t.label}`}
                style={{ '--d': '0.05s' } as CSSProperties}
              >
                {banner.subtitle}
              </span>
            )}
            <Heading
              className={`np-rise font-bold leading-[1.08] ${t.h}`}
              style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(28px, 2.2vw + 18px, 52px)', '--d': '0.15s' } as CSSProperties}
            >
              {banner.heading}
              {banner.highlightedHeading && (
                <span
                  className="block bg-clip-text text-transparent pb-1"
                  style={{ backgroundImage: light ? 'linear-gradient(90deg,#FED7AA,#FDA4AF)' : 'var(--np-gradient)' }}
                >
                  {banner.highlightedHeading}
                </span>
              )}
            </Heading>
            {banner.description && (
              <p className={`np-rise mt-3 text-[14px] sm:text-[15px] leading-relaxed ${t.p}`} style={{ '--d': '0.28s' } as CSSProperties}>
                {banner.description}
              </p>
            )}
            {(banner.showPrimaryButton || banner.showSecondaryButton) && (
              <div
                className={`np-rise mt-6 flex flex-col sm:flex-row gap-3 ${align === 'center' ? 'sm:justify-center' : ''}`}
                style={{ '--d': '0.4s' } as CSSProperties}
              >
                {banner.showPrimaryButton && banner.primaryButtonUrl && banner.primaryButtonLabel && (
                  <HeroButton to={banner.primaryButtonUrl} label={banner.primaryButtonLabel} primary light={light} tabIndex={tab} />
                )}
                {banner.showSecondaryButton && banner.secondaryButtonUrl && banner.secondaryButtonLabel && (
                  <HeroButton to={banner.secondaryButtonUrl} label={banner.secondaryButtonLabel} light={light} tabIndex={tab} />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Shell used for loading + empty states (same height = no layout shift) ─ */
const HERO_HEIGHT = 'md:h-[clamp(420px,34vw,520px)]';

function DefaultHero() {
  return (
    <section className={`relative overflow-hidden ${HERO_HEIGHT}`} style={{ background: 'linear-gradient(135deg,#FFE4EC 0%,#FFF1F2 45%,#FFEDD5 100%)' }}>
      <SpaIllustration className="hidden md:block absolute right-0 bottom-0 h-[85%] w-[52%] max-w-[560px] opacity-90" />
      <div className="relative container mx-auto px-4 md:px-20 lg:px-24 h-full flex items-center py-12 md:py-0">
        <div className="max-w-[520px]">
          <span className="inline-block text-xs font-semibold tracking-[0.18em] uppercase px-3.5 py-1.5 rounded-full bg-white/75 ring-1 ring-[#F9C6D7] text-[#BE185D] mb-4">
            Neru Beauty · Premium Salon
          </span>
          <h1 className="font-bold leading-[1.08] text-[#29212A]" style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(28px, 2.2vw + 18px, 52px)' }}>
            Your Beauty,
            <span className="block bg-clip-text text-transparent pb-1" style={{ backgroundImage: 'var(--np-gradient)' }}>Elevated.</span>
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#4B3F47]">
            Makeup artistry for weddings, receptions, birthdays and every milestone in between.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <HeroButton to="/booking" label="Book Appointment" primary />
            <HeroButton to="/services" label="View Services" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Carousel ──────────────────────────────────────────────────────── */
export default function HeroCarousel() {
  const { data, isLoading } = useQuery({
    queryKey: ['hero-banners', 'public', 'home'],
    queryFn: () => heroBannersApi.getPublic('home'),
    staleTime: 30_000,
    refetchOnWindowFocus: true,   // admin edits appear when visitors come back to the tab
    refetchInterval: 60_000,      // scheduled start/end times take effect without a reload
  });
  const slides = useMemo(() => data ?? [], [data]);
  const total = slides.length;

  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(true);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const canParallax = useCanParallax();
  const rootRef = useRef<HTMLElement>(null);
  const touchX = useRef<number | null>(null);

  // Keep index valid when the admin removes banners.
  useEffect(() => { if (index >= total && total > 0) setIndex(0); }, [index, total]);

  const go = useCallback((i: number) => {
    if (!total) return;
    setIndex(((i % total) + total) % total);
  }, [total]);

  // Lazy-load: current slide plus its neighbours; once loaded, keep it.
  useEffect(() => {
    if (!total) return;
    setLoaded((prev) => {
      const next = new Set(prev);
      [index, (index + 1) % total, (index - 1 + total) % total].forEach((i) => next.add(i));
      return next.size === prev.size ? prev : next;
    });
  }, [index, total]);

  // Pause while the hero is scrolled out of view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [total]);

  const autoplay = total > 1 && !reducedMotion;
  const running = autoplay && !userPaused && !hovered && !focused && inView;

  useEffect(() => {
    if (!running) return;
    const secs = slides[index]?.slideDuration ?? 5;
    const t = window.setTimeout(() => go(index + 1), secs * 1000);
    return () => window.clearTimeout(t);
  }, [running, index, slides, go]);

  // Mouse parallax → CSS variables, throttled to one update per frame.
  const frame = useRef(0);
  const onMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!canParallax || slides[index]?.animationType !== 'parallax') return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--px', x.toFixed(3));
      el.style.setProperty('--py', y.toFixed(3));
    });
  };
  const resetParallax = (el: HTMLElement) => { el.style.setProperty('--px', '0'); el.style.setProperty('--py', '0'); };

  if (isLoading) {
    return <section aria-busy="true" aria-label="Loading featured banners" className={`h-[460px] ${HERO_HEIGHT} animate-pulse`} style={{ background: 'linear-gradient(135deg,#FFE4EC,#FFF1F2,#FFEDD5)' }} />;
  }
  if (!total) return <DefaultHero />;

  const current = slides[index];

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label="Featured"
      data-paused={!running && autoplay}
      tabIndex={-1}
      className={`np-hero relative overflow-hidden ${HERO_HEIGHT} outline-none`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={(e) => { setHovered(false); resetParallax(e.currentTarget); }}
      onMouseMove={onMouseMove}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false); }}
      onKeyDown={(e) => {
        if (total < 2) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null || total < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <div className="relative md:h-full" aria-live={running ? 'off' : 'polite'}>
        {slides.map((b, i) => (
          <HeroSlideView
            key={b.id}
            banner={b}
            active={i === index}
            index={i}
            total={total}
            eager={i === 0}
            loadMedia={loaded.has(i)}
            reducedMotion={reducedMotion}
            playing={inView && !userPaused}
            asH1={i === 0}
          />
        ))}
      </div>

      {total > 1 && (
        <>
          {/* Arrows (tablet up) */}
          {(['prev', 'next'] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => go(index + (dir === 'next' ? 1 : -1))}
              aria-label={dir === 'next' ? 'Next slide' : 'Previous slide'}
              className={`hidden md:flex absolute top-1/2 -translate-y-1/2 z-10 ${dir === 'next' ? 'right-4' : 'left-4'} w-11 h-11 rounded-full items-center justify-center bg-white/80 text-[#29212A] shadow-md backdrop-blur hover:bg-white hover:text-[#E91E63] transition`}
            >
              {dir === 'next' ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
            </button>
          ))}

          {/* Dots + pause/play. On phones they sit under the image. */}
          <div className="absolute z-10 left-0 right-0 top-[198px] sm:top-[268px] md:top-auto md:bottom-5 flex items-center justify-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-white/75 backdrop-blur shadow-sm">
              {slides.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Go to slide ${i + 1}: ${b.heading}`}
                  aria-current={i === index ? 'true' : undefined}
                  className={`relative h-2 rounded-full overflow-hidden transition-all duration-300 ${i === index ? 'w-8 bg-[#F9C6D7]' : 'w-2 bg-[#29212A]/25 hover:bg-[#29212A]/45'}`}
                >
                  {i === index && (
                    <span
                      key={`${index}-${running}`}
                      className={`absolute inset-0 rounded-full ${running ? 'np-dot-progress' : ''}`}
                      style={{ background: 'var(--np-gradient)', '--dur': `${current.slideDuration}s`, transform: running ? undefined : 'scaleX(1)' } as CSSProperties}
                    />
                  )}
                </button>
              ))}
              {autoplay && (
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
                  className="ml-1 w-6 h-6 rounded-full flex items-center justify-center text-[#29212A] hover:text-[#E91E63] transition"
                >
                  {userPaused ? <Play size={13} /> : <Pause size={13} />}
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
