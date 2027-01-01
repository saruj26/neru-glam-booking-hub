import type { ReactNode } from 'react';
import { Gem, Heart, ShieldCheck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import authBg from '@/assets/auth-bg.webp';

/* Shared layout for the Login and Register pages: full-bleed portrait background
   (the model sits in the centre), brand intro on the left and the
   glass form card on the right. Styles are scoped under .np-auth in index.css. */

const LotusIcon = () => (
  <svg viewBox="0 0 40 26" width="26" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 23C15 19 14 12 20 3c6 9 5 16 0 20Z" />
    <path d="M20 23c-4-1-9-5-10-12 5 0 9 4 10 12Z" /><path d="M20 23c4-1 9-5 10-12-5 0-9 4-10 12Z" />
    <path d="M20 23c-6 1-12-1-16-6 5-2 11 0 16 6Z" /><path d="M20 23c6 1 12-1 16-6-5-2-11 0-16 6Z" />
  </svg>
);

const features = [
  { icon: <LotusIcon />,                                      label: ['Premium', 'Services'] },
  { icon: <ShieldCheck size={22} strokeWidth={1.7} aria-hidden="true" />, label: ['Safe &', 'Secure'] },
  { icon: <Heart size={22} strokeWidth={1.7} aria-hidden="true" />,       label: ['Personalised', 'Care'] },
];

export function AuthLotus() {
  return (
    <div className="np-auth-lotus" aria-hidden="true">
      <span />
      <svg viewBox="0 0 40 24" width="34" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M20 22C15 18 14 11 20 3c6 8 5 15 0 19Z" />
        <path d="M20 22c-4-1-9-5-10-12 5 0 9 4 10 12Z" />
        <path d="M20 22c4-1 9-5 10-12-5 0-9 4-10 12Z" />
        <path d="M20 22c-6 1-12-1-16-6 5-2 11 0 16 6Z" />
        <path d="M20 22c6 1 12-1 16-6-5-2-11 0-16 6Z" />
      </svg>
      <span />
    </div>
  );
}

const AuthShell = ({ children, lead, wide = false }: { children: ReactNode; lead: string; wide?: boolean }) => (
  <div className="flex flex-col min-h-screen">
    <Header />

    <main className="np-auth flex-grow">
      <section className={`np-auth-hero${wide ? ' is-wide' : ''}`} style={{ ['--np-auth-bg' as string]: `url(${authBg})` }}>
        <div className="np-auth-photo" role="img" aria-label="Smiling bride in a maroon silk saree with jasmine flowers" />

        <div className="np-auth-grid">
          {/* Brand intro: left of the model */}
          <div className="np-auth-intro">
            <span className="np-auth-pill"><Gem size={14} aria-hidden="true" /> Bridal &amp; Occasion Makeup</span>
            <h2 className="np-auth-h1">
              Enhancing Beauty,<br />
              <span>Creating Confidence</span>
            </h2>
            <svg className="np-auth-swash" viewBox="0 0 300 14" aria-hidden="true">
              <path d="M2 11C80 2 190 1 298 6" fill="none" stroke="url(#npAuthGold)" strokeWidth="2.4" strokeLinecap="round" />
              <defs>
                <linearGradient id="npAuthGold" x1="0" x2="1">
                  <stop offset="0" stopColor="#C69A52" stopOpacity=".3" /><stop offset=".35" stopColor="#C69A52" /><stop offset="1" stopColor="#C69A52" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
            <p className="np-auth-lead">{lead}</p>
            <ul className="np-auth-feats">
              {features.map(({ icon, label }) => (
                <li key={label[0]}>
                  <span className="np-auth-feat-ic">{icon}</span>
                  <span className="np-auth-feat-tx">{label[0]}<br />{label[1]}</span>
                </li>
              ))}
            </ul>
            <div className="np-auth-script" aria-hidden="true">
              <span>Because you deserve</span>
              <span className="np-auth-script-2">the best…
                <svg viewBox="0 0 40 36" width="38" height="34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M20 32C8 22 3 16 5 9c2-6 10-7 15 0 5-7 13-6 15 0 2 7-3 13-15 23Z" />
                </svg>
              </span>
              <svg className="np-auth-script-line" viewBox="0 0 220 24" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                <path d="M2 20C70 12 150 8 218 2" />
              </svg>
            </div>
          </div>

          <div className="np-auth-card">{children}</div>
        </div>

        <svg className="np-auth-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 52C240 20 480 8 760 30s520 40 680 4V90H0Z" fill="#FFF7F8" />
          <path d="M0 52C240 20 480 8 760 30s520 40 680 4" fill="none" stroke="#C69A52" strokeOpacity=".75" strokeWidth="2" />
        </svg>
      </section>
    </main>

    <Footer hideCta />
  </div>
);

export default AuthShell;
