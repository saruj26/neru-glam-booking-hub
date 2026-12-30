import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SafeImage from '@/components/services/SafeImage';
import { beautyTipsApi } from '@/lib/apiService';
import { heroBannersApi } from '@/lib/heroBanners';
import { TIP_CATEGORIES, TIP_CATEGORY_META, formatDate, type BeautyTip } from '@/lib/tipsUtils';
import { ArrowRight, ArrowUpRight, Clock, Search, X, LayoutGrid, RefreshCw, BookOpen, CalendarHeart } from 'lucide-react';

/* ──────────────────────────────────────────────────────────────────────────
   Beauty Tips — "The Neru Beauty Edit"
   An editorial / magazine layout with its own palette (scoped under .np-tips):
   blush #FFF7F8 · rose #F5D5DF · deep rose #B51B57 · gold #C69A52 · plum #38212C
   All articles, the hero and images come from the backend (Admin → Beauty Tips,
   Admin → Hero Banners → "Beauty Tips page hero").
────────────────────────────────────────────────────────────────────────── */

const ALL = 'All';
const tipUrl = (t: BeautyTip) => `/beauty-tips/${t.tipId || t.id}`;
const altFor = (t: BeautyTip) => t.imageAlt || t.title;

const Wrap = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>
);

/** Magazine-style section heading: "01 — Editor's Picks". */
function SectionTitle({ no, kicker, title, aside, id }: { no: string; kicker: string; title: string; aside?: ReactNode; id: string }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6 md:mb-7">
      <div>
        <p className="np-tips-kicker flex items-center gap-3">
          <span className="font-serif italic text-[15px] text-[#C69A52] tracking-normal normal-case">{no}</span>
          <span className="h-px w-8 bg-[#C69A52]/60" aria-hidden="true" />
          {kicker}
        </p>
        <h2 id={id} className="np-tips-h2 mt-2">{title}</h2>
      </div>
      {aside}
    </div>
  );
}

const Meta = ({ tip, light = false }: { tip: BeautyTip; light?: boolean }) => (
  <p className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] ${light ? 'text-[#6E5A63]' : 'text-[#7A6670]'}`}>
    <time dateTime={tip.createdAt} className="whitespace-nowrap">{formatDate(tip.createdAt)}</time>
    <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#C69A52]" />
    <span className="inline-flex items-center gap-1 whitespace-nowrap"><Clock size={12} aria-hidden="true" /> {tip.readTime} min read</span>
  </p>
);

const CatLabel = ({ children }: { children: ReactNode }) => (
  <span className="inline-block text-[10.5px] font-semibold tracking-[0.16em] uppercase text-[#B51B57]">{children}</span>
);

/* ── Editor's Picks ─────────────────────────────────────────────────────── */
function LeadStory({ tip }: { tip: BeautyTip }) {
  return (
    <article className="np-tips-lead group relative flex flex-col h-full bg-white rounded-[18px] border border-[#F0DCE3] overflow-hidden">
      <Link to={tipUrl(tip)} tabIndex={-1} aria-hidden="true" className="block relative aspect-[16/10] overflow-hidden">
        <SafeImage src={tip.coverImage} alt="" loading="eager" className="np-tips-img w-full h-full object-cover object-[center_25%]" />
        <span className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#38212C]">Editor's pick</span>
      </Link>
      <div className="flex flex-col flex-1 p-5 md:p-6">
        <CatLabel>{tip.category}</CatLabel>
        <h3 className="np-tips-serif mt-2 text-[24px] md:text-[28px] leading-[1.2] text-[#38212C]">
          <Link to={tipUrl(tip)} className="np-tips-link">{tip.title}</Link>
        </h3>
        <p className="mt-2.5 text-[15px] leading-relaxed text-[#5C4A52] line-clamp-3">{tip.excerpt}</p>
        <div className="mt-auto pt-4 flex items-center justify-between gap-3 flex-wrap">
          <Meta tip={tip} />
          <Link to={tipUrl(tip)} className="np-tips-more" aria-label={`Read article: ${tip.title}`}>Read Article <ArrowRight size={14} /></Link>
        </div>
      </div>
    </article>
  );
}

function SideStory({ tip }: { tip: BeautyTip }) {
  return (
    <article className="group grid grid-cols-[minmax(0,42%)_1fr] bg-white rounded-[18px] border border-[#F0DCE3] overflow-hidden">
      <Link to={tipUrl(tip)} tabIndex={-1} aria-hidden="true" className="relative block overflow-hidden min-h-[170px]">
        <SafeImage src={tip.coverImage} alt="" loading="lazy" className="np-tips-img absolute inset-0 w-full h-full object-cover object-[center_25%]" />
      </Link>
      <div className="flex flex-col p-4 md:p-5 min-w-0">
        <CatLabel>{tip.category}</CatLabel>
        <h3 className="np-tips-serif mt-1.5 text-[18px] leading-[1.28] text-[#38212C] line-clamp-3">
          <Link to={tipUrl(tip)} className="np-tips-link">{tip.title}</Link>
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5C4A52] line-clamp-2">{tip.excerpt}</p>
        <div className="mt-auto pt-3 flex items-center justify-between gap-2 flex-wrap">
          <Meta tip={tip} />
          <Link to={tipUrl(tip)} className="np-tips-more" aria-label={`Read article: ${tip.title}`}>Read <ArrowRight size={14} /></Link>
        </div>
      </div>
    </article>
  );
}

/* ── Article grid card ──────────────────────────────────────────────────── */
function ArticleCard({ tip }: { tip: BeautyTip }) {
  return (
    <article className="np-tips-card group flex flex-col bg-white rounded-[16px] border border-[#F0DCE3] overflow-hidden">
      <Link to={tipUrl(tip)} tabIndex={-1} aria-hidden="true" className="relative block aspect-[4/3] overflow-hidden">
        <SafeImage src={tip.coverImage} alt="" loading="lazy" className="np-tips-img w-full h-full object-cover object-[center_25%]" />
      </Link>
      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2">
          <CatLabel>{tip.category}</CatLabel>
          {tip.featured && <span className="text-[10px] font-semibold text-[#C69A52] tracking-wide uppercase">Featured</span>}
        </div>
        <h3 className="np-tips-serif mt-2 text-[19px] leading-[1.3] text-[#38212C] line-clamp-2">
          <Link to={tipUrl(tip)} className="np-tips-link">{tip.title}</Link>
        </h3>
        <div className="mt-1.5"><Meta tip={tip} /></div>
        <p className="mt-2.5 text-[14px] leading-relaxed text-[#5C4A52] line-clamp-3">{tip.excerpt}</p>
        {tip.tags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
            {tip.tags.slice(0, 3).map((t) => (
              <li key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-[#FFF7F8] border border-[#F5D5DF] text-[#8A3A5A]">#{t}</li>
            ))}
          </ul>
        )}
        <div className="flex-1 min-h-4" aria-hidden="true" />
        <div className="pt-3.5 border-t border-dashed border-[#F0DCE3]">
          <Link to={tipUrl(tip)} className="np-tips-more" aria-label={`Read full article: ${tip.title}`}>Read Full Article <ArrowRight size={14} /></Link>
        </div>
      </div>
    </article>
  );
}

const CardSkeleton = () => (
  <div className="bg-white rounded-[16px] border border-[#F0DCE3] overflow-hidden animate-pulse" aria-hidden="true">
    <div className="aspect-[4/3] bg-[#F9E8EE]" />
    <div className="p-5 space-y-3"><div className="h-3 w-20 bg-[#F5D5DF] rounded" /><div className="h-5 w-4/5 bg-[#F9E8EE] rounded" /><div className="h-3 w-full bg-[#FBEFF3] rounded" /><div className="h-3 w-2/3 bg-[#FBEFF3] rounded" /></div>
  </div>
);

/* ══ Page ════════════════════════════════════════════════════════════════ */
export default function BeautyTips() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? ALL;
  const query = params.get('q') ?? '';
  const [draft, setDraft] = useState(query);
  const articlesRef = useRef<HTMLElement>(null);

  const tipsQ = useQuery({ queryKey: ['beauty-tips', 'active'], queryFn: () => beautyTipsApi.getActive(), staleTime: 60_000 });
  const heroQ = useQuery({ queryKey: ['hero-banners', 'public', 'tips'], queryFn: () => heroBannersApi.getPublic('tips'), staleTime: 60_000 });

  const tips = useMemo(
    () => [...(tipsQ.data ?? [])].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)),
    [tipsQ.data],
  );
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    tips.forEach((t) => { m[t.category] = (m[t.category] ?? 0) + 1; });
    return m;
  }, [tips]);
  // categories: the standard list plus any custom ones admins have used
  const categories = useMemo(
    () => [...TIP_CATEGORIES, ...Object.keys(counts).filter((c) => !(TIP_CATEGORIES as readonly string[]).includes(c))],
    [counts],
  );

  const filtering = category !== ALL || query.trim() !== '';
  const q = query.trim().toLowerCase();
  const matches = tips.filter((t) =>
    (category === ALL || t.category === category) &&
    (!q || [t.title, t.excerpt, t.category, ...t.tags].some((s) => s.toLowerCase().includes(q))),
  );
  const picks = tips.filter((t) => t.featured).slice(0, 3);
  // Unfiltered: the grid continues after Editor's Picks (no duplicates). Filtered: every match.
  const grid = filtering ? matches : tips.filter((t) => !picks.includes(t));

  const update = (next: { category?: string; q?: string }, scroll = true) => {
    const p = new URLSearchParams(params);
    const c = next.category ?? category;
    const s = next.q ?? query;
    if (c && c !== ALL) p.set('category', c); else p.delete('category');
    if (s.trim()) p.set('q', s.trim()); else p.delete('q');
    setParams(p, { replace: true });
    if (scroll) requestAnimationFrame(() => articlesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const submit = (e: FormEvent) => { e.preventDefault(); update({ q: draft }); };
  const clear = () => { setDraft(''); update({ category: ALL, q: '' }); };

  /* hero (admin-managed, with editorial defaults) */
  const hero = heroQ.data?.[0];
  const heroImg = hero ? (hero.mediaType === 'video' ? hero.posterImage || hero.desktopImage : hero.desktopImage) : '/uploads/tips/seed-hero-glow.webp';
  const label = hero?.subtitle || 'The Neru Beauty Edit';
  const heading = hero?.heading ?? 'Beauty Secrets for';
  const highlight = hero ? hero.highlightedHeading : 'Your Everyday Glow';
  const intro = hero?.description ?? 'Simple, salon-tested advice on skincare, makeup, hair and nails, so you look and feel your best between appointments.';
  const exploreLabel = hero?.showPrimaryButton ? hero.primaryButtonLabel || 'Explore Beauty Tips' : 'Explore Beauty Tips';

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="np-tips flex-grow">

        {/* ── 1. Editorial hero ─────────────────────────────────────────── */}
        <section className="relative overflow-hidden border-b border-[#F0DCE3]" aria-labelledby="tips-title">
          <div className="np-tips-hero-bg absolute inset-0" aria-hidden="true" />
          <Wrap className="relative grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-8 lg:gap-14 items-center py-8 md:py-10 lg:py-12">
            <div className="np-tips-rise order-2 md:order-1">
              <p className="np-tips-kicker flex items-center gap-3">
                <span className="h-px w-8 bg-[#C69A52]" aria-hidden="true" /> {label}
              </p>
              <h1 id="tips-title" className="np-tips-h1 mt-4">
                {heading}{highlight && <> <em className="not-italic text-[#B51B57]">{highlight}</em></>}
              </h1>
              <p className="mt-3 font-serif italic text-[18px] md:text-[20px] text-[#C69A52]">Expert advice. Timeless beauty.</p>
              {intro && <p className="mt-3 max-w-[520px] text-[15px] leading-relaxed text-[#5C4A52]">{intro}</p>}

              <form onSubmit={submit} role="search" className="mt-6 max-w-[520px]">
                <label htmlFor="tips-search" className="sr-only">Search beauty articles</label>
                <div className="flex items-center gap-2 p-1.5 bg-white rounded-full border border-[#F0DCE3] shadow-[0_12px_30px_-20px_rgba(56,33,44,0.45)] focus-within:border-[#B51B57]/50 focus-within:ring-2 focus-within:ring-[#B51B57]/15">
                  <Search size={17} className="ml-3 text-[#A08490] flex-shrink-0" aria-hidden="true" />
                  <input
                    id="tips-search" type="search" value={draft} onChange={(e) => setDraft(e.target.value)}
                    placeholder="Search skincare, bridal, lipstick…"
                    className="flex-1 min-w-0 h-10 bg-transparent text-[14px] text-[#38212C] placeholder:text-[#A08490] focus:outline-none"
                  />
                  <button type="submit" className="np-tips-btn h-10 px-4 sm:px-5 text-[13px]">
                    <span className="hidden sm:inline">{exploreLabel}</span><span className="sm:hidden">Search</span>
                  </button>
                </div>
              </form>
              {tips.length > 0 && (
                <p className="mt-4 inline-flex items-center gap-2 text-[13px] text-[#7A6670]">
                  <BookOpen size={14} className="text-[#C69A52]" aria-hidden="true" /> {tips.length} article{tips.length !== 1 ? 's' : ''} in the edit
                </p>
              )}
            </div>

            {/* arched portrait with a gold keyline — this page's signature shape */}
            <div className="order-1 md:order-2 flex justify-center md:justify-end">
              <div className="np-tips-arch relative w-[230px] sm:w-[280px] md:w-[320px] lg:w-[360px]">
                <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-t-full rounded-b-[24px] border border-[#C69A52]/70" aria-hidden="true" />
                <div className="relative aspect-[4/5] rounded-t-full rounded-b-[24px] overflow-hidden bg-[#F5D5DF]">
                  <SafeImage src={heroImg} alt={hero?.imageAlt || 'Smiling woman with glowing skin and soft makeup'} className="w-full h-full object-cover object-[center_30%]" {...({ fetchpriority: 'high' } as Record<string, string>)} />
                </div>
                <span className="hidden sm:flex absolute -left-6 bottom-10 items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-[#F0DCE3] shadow-sm text-[12px] font-medium text-[#38212C]">
                  <span className="w-2 h-2 rounded-full bg-[#C69A52]" aria-hidden="true" /> Tips from our artists
                </span>
              </div>
            </div>
          </Wrap>
        </section>

        {/* ── 2. Visual categories ──────────────────────────────────────── */}
        <nav className="py-6 md:py-7 bg-white border-b border-[#F0DCE3]" aria-label="Beauty tip categories">
          <Wrap>
            <ul className="np-noscroll flex gap-4 md:gap-5 overflow-x-auto md:justify-center -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
              {[ALL, ...categories].map((c) => {
                const on = category === c;
                const meta = TIP_CATEGORY_META[c];
                const n = c === ALL ? tips.length : counts[c] ?? 0;
                return (
                  <li key={c} className="flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => update({ category: c })}
                      aria-pressed={on}
                      className="np-tips-cat group flex flex-col items-center gap-2 w-[84px] focus-visible:outline-none"
                    >
                      <span className={`np-tips-cat-ring relative w-[68px] h-[68px] rounded-full p-[3px] transition-all duration-200 ${on ? 'bg-[conic-gradient(#B51B57,#C69A52,#B51B57)]' : 'bg-[#F0DCE3] group-hover:bg-[#E7C2D0]'}`}>
                        <span className="block w-full h-full rounded-full overflow-hidden bg-[#FFF7F8] border-2 border-white">
                          {meta ? (
                            <SafeImage src={meta.image} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                          ) : (
                            <span className="w-full h-full flex items-center justify-center text-[#B51B57]">
                              <LayoutGrid size={22} aria-hidden="true" />
                            </span>
                          )}
                        </span>
                      </span>
                      <span className={`text-[12px] leading-tight text-center ${on ? 'font-semibold text-[#B51B57]' : 'text-[#38212C]'}`}>
                        {c === ALL ? 'All Tips' : c}
                        <span className="block text-[10.5px] text-[#A08490] font-normal">{tipsQ.isLoading ? '\u00a0' : `${n} article${n !== 1 ? 's' : ''}`}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Wrap>
        </nav>

        {/* ── 3. Editor's Picks (asymmetric) ────────────────────────────── */}
        {!filtering && picks.length > 0 && (
          <section className="py-10 md:py-12" aria-labelledby="picks-title">
            <Wrap>
              <SectionTitle no="01" kicker="Curated for you" title="Editor's Picks" id="picks-title" />
              <div className={`grid gap-5 ${picks.length > 1 ? 'lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]' : ''}`}>
                <LeadStory tip={picks[0]} />
                {picks.length > 1 && (
                  <div className="grid gap-5 content-start lg:grid-rows-2 lg:content-stretch">
                    {picks.slice(1).map((t) => <SideStory key={t.tipId || t.id} tip={t} />)}
                  </div>
                )}
              </div>
            </Wrap>
          </section>
        )}

        {/* ── 4. Latest articles ────────────────────────────────────────── */}
        <section id="articles" ref={articlesRef} className={`scroll-mt-20 lg:scroll-mt-24 pb-12 md:pb-14 ${!filtering && picks.length > 0 ? 'pt-2' : 'pt-10 md:pt-12'}`} aria-labelledby="latest-title">
          <Wrap>
            <SectionTitle
              no={!filtering && picks.length > 0 ? '02' : '01'}
              kicker={filtering ? 'Search results' : 'Fresh from the edit'}
              title={filtering ? (category !== ALL ? category : 'Matching articles') : 'Latest Beauty Articles'}
              id="latest-title"
              aside={filtering && !tipsQ.isLoading ? (
                <button type="button" onClick={clear} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#F0DCE3] bg-white text-[12.5px] font-medium text-[#B51B57] hover:bg-[#FFF7F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B51B57]/30">
                  <X size={14} aria-hidden="true" /> Clear filters
                </button>
              ) : undefined}
            />

            {filtering && !tipsQ.isLoading && !tipsQ.isError && (
              <p className="-mt-3 mb-5 text-[13px] text-[#7A6670]" role="status" aria-live="polite">
                {matches.length} article{matches.length !== 1 ? 's' : ''}
                {category !== ALL ? <> in <b className="font-semibold text-[#38212C]">{category}</b></> : null}
                {query ? <> for “<b className="font-semibold text-[#38212C]">{query}</b>”</> : null}
              </p>
            )}

            {tipsQ.isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>
            ) : tipsQ.isError ? (
              <div className="max-w-md mx-auto text-center rounded-2xl border border-[#F0DCE3] bg-white px-6 py-8">
                <p className="np-tips-serif text-xl text-[#38212C]">We couldn't load the articles</p>
                <p className="mt-1 text-sm text-[#7A6670]">Please check your connection and try again.</p>
                <button type="button" onClick={() => tipsQ.refetch()} className="np-tips-btn mt-4 h-10 px-5 text-[13px] inline-flex items-center gap-2"><RefreshCw size={14} /> Try again</button>
              </div>
            ) : grid.length === 0 ? (
              <div className="max-w-md mx-auto text-center rounded-2xl border border-dashed border-[#E7C2D0] bg-white px-6 py-8">
                <Search size={26} className="mx-auto text-[#E7C2D0]" aria-hidden="true" />
                <p className="mt-2 np-tips-serif text-xl text-[#38212C]">{filtering ? 'No articles match your search' : 'More articles coming soon'}</p>
                <p className="mt-1 text-sm text-[#7A6670]">{filtering ? 'Try another word or browse a different category.' : 'Our artists are writing new tips — check back soon.'}</p>
                {filtering && <button type="button" onClick={clear} className="np-tips-btn mt-4 h-10 px-5 text-[13px]">Clear filters</button>}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
                {grid.map((t) => <ArticleCard key={t.tipId || t.id} tip={t} />)}
              </div>
            )}
          </Wrap>
        </section>

        {/* ── 5. Appointment CTA (split, blush) ─────────────────────────── */}
        <section className="pb-12 md:pb-16" aria-labelledby="tips-cta-title">
          <Wrap>
            <div className="grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-stretch rounded-[22px] overflow-hidden bg-[#F5D5DF]/55 border border-[#F0DCE3]">
              <div className="relative min-h-[220px] md:min-h-[300px]">
                <SafeImage src="/uploads/tips/seed-cta-salon.webp" alt="Makeup artist's vanity with brushes and a client in a silk saree" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[center_30%]" />
              </div>
              <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
                <p className="np-tips-kicker flex items-center gap-3"><span className="h-px w-8 bg-[#C69A52]" aria-hidden="true" /> Ready when you are</p>
                <h2 id="tips-cta-title" className="np-tips-h2 mt-3">From Beauty Tips to <em className="not-italic text-[#B51B57]">Beautiful Results</em></h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#5C4A52] max-w-[460px]">Let our professional artists bring your perfect look to life.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link to="/booking" className="np-tips-btn h-11 px-6 text-[14px] inline-flex items-center gap-2">
                    <CalendarHeart size={16} aria-hidden="true" /> Book Your Beauty Session
                  </Link>
                  <Link to="/services" className="h-11 px-5 inline-flex items-center gap-1.5 rounded-full border border-[#38212C]/15 bg-white/70 text-[14px] font-medium text-[#38212C] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B51B57]/30">
                    View Services <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </Wrap>
        </section>
      </main>
      {/* this page ends with its own booking section, so skip the footer strip */}
      <Footer hideCta />
    </div>
  );
}
