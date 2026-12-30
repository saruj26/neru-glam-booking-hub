import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SafeImage from '@/components/services/SafeImage';
import { siteSettingsApi } from '@/lib/apiService';
import { values, story, team, timeline, awards } from '@/lib/aboutContent';
import { Heart, Sparkles, Award, Star, ArrowRight, MessageCircle } from 'lucide-react';

const ICONS = { mission: Heart, vision: Sparkles, philosophy: Award } as const;

/** About Neru Beauty. Factual sections appear only once verified in lib/aboutContent.ts. */
export default function About() {
  const settingsQ = useQuery({ queryKey: ['site-settings'], queryFn: () => siteSettingsApi.get(), staleTime: 60_000 });
  const s = settingsQ.data;
  const name = s?.salonName?.trim() || 'Neru Beauty';
  const team_ = team.filter(t => t.verified && t.image);
  const timeline_ = timeline.filter(t => t.verified);
  const awards_ = awards.filter(a => a.verified);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="np-contact flex-grow">
        <section className="np-c-wrap pt-10 pb-8 md:pt-14 md:pb-10">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8 items-center">
            <div>
              <p className="np-c-eyebrow">About Us</p>
              <h1 className="np-c-h1 mt-2">Artistry, Warmth &amp; <span className="text-[#C2185B]">Your Kind of Beautiful</span></h1>
              {(s?.description || story.verified) && (
                <p className="mt-4 text-[15px] leading-relaxed text-[#625B60] max-w-xl">
                  {s?.description || story.paragraphs[0]}
                </p>
              )}
              {story.verified && story.paragraphs.slice(1).map(p => (
                <p key={p} className="mt-3 text-[15px] leading-relaxed text-[#625B60] max-w-xl">{p}</p>
              ))}
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/booking" className="np-c-btn-primary">Book Appointment <ArrowRight size={15} /></Link>
                <Link to="/contact" className="np-c-btn-ghost"><MessageCircle size={15} /> Contact Us</Link>
              </div>
            </div>
            <div className="np-c-arch hidden sm:block">
              <SafeImage src="/uploads/contact/seed-contact-cta.webp" alt={`Beauty products at ${name}`} className="w-full h-full object-cover" />
            </div>
          </div>
          {story.verified && (
            <div className="mt-8 grid grid-cols-3 gap-3 max-w-md">
              {story.stats.map(st => (
                <div key={st.label} className="np-c-card text-center py-4">
                  <p className="text-2xl font-bold text-[#C2185B]">{st.value}</p>
                  <p className="text-xs text-[#625B60]">{st.label}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="np-c-band py-10 md:py-12">
          <div className="np-c-wrap">
            <p className="np-c-eyebrow text-center">Who We Are</p>
            <h2 className="np-c-h2 text-center mt-1">Our Mission, Vision &amp; Philosophy</h2>
            <div className="mt-7 grid md:grid-cols-3 gap-4">
              {values.map(v => {
                const Icon = ICONS[v.key];
                return (
                  <div key={v.key} className="np-c-card p-6">
                    <span className="np-c-icon"><Icon size={18} /></span>
                    <h3 className="mt-4 font-semibold text-[17px] text-[#292126] np-c-serif">{v.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#625B60]">{v.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {team_.length > 0 && (
          <section className="np-c-wrap py-10 md:py-12">
            <h2 className="np-c-h2 text-center">The Artists Behind Your Look</h2>
            <div className="mt-7 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {team_.map(t => (
                <div key={t.name} className="np-c-card overflow-hidden">
                  <SafeImage src={t.image} alt={`${t.name}, ${t.role}`} className="w-full aspect-[4/3] object-cover" loading="lazy" />
                  <div className="p-5">
                    <h3 className="font-semibold text-[#292126]">{t.name}</h3>
                    <p className="text-sm text-[#C2185B]">{t.role}</p>
                    <p className="text-xs text-[#625B60] mt-1">{t.specialty} · {t.exp}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {timeline_.length > 0 && (
          <section className="np-c-wrap py-10 md:py-12 max-w-3xl">
            <h2 className="np-c-h2 text-center">Our Journey</h2>
            <ol className="mt-7 space-y-4 border-l-2 border-[#F0DDE4] pl-6">
              {timeline_.map(t => (
                <li key={t.year}>
                  <p className="text-xs font-bold text-[#C2185B]">{t.year}</p>
                  <h3 className="font-semibold text-[#292126]">{t.title}</h3>
                  <p className="text-sm text-[#625B60]">{t.desc}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {awards_.length > 0 && (
          <section className="np-c-wrap py-10 md:py-12">
            <h2 className="np-c-h2 text-center">Recognition</h2>
            <div className="mt-7 grid grid-cols-2 md:grid-cols-4 gap-4">
              {awards_.map(a => (
                <div key={a.label} className="np-c-card p-5 text-center">
                  <Star size={18} className="mx-auto text-[#C9A46A]" />
                  <p className="mt-2 text-sm font-semibold text-[#292126]">{a.label}</p>
                  <p className="text-xs text-[#625B60]">{a.sub}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
