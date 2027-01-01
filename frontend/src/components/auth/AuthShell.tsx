import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Brush, CalendarCheck, Gem, Heart } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import authBg from '@/assets/auth-bg.webp';

/* Shared layout for the Login and Register pages: full-bleed portrait background
   (the model sits on the left), brand intro in the open pink space and the
   glass form card on the right. Styles are scoped under .np-auth in index.css. */

const features = [
  { icon: Brush,         label: ['Certified', 'Artists'] },
  { icon: Gem,           label: ['Premium', 'Products'] },
  { icon: Heart,         label: ['Personalised', 'Looks'] },
  { icon: CalendarCheck, label: ['Easy Online', 'Booking'] },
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

const AuthShell = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col min-h-screen">
    <Header />

    <main className="np-auth flex-grow">
      <section className="np-auth-hero" style={{ ['--np-auth-bg' as string]: `url(${authBg})` }}>
        <div className="np-auth-photo" role="img" aria-label="Smiling bride in a maroon silk saree with jasmine flowers" />

        <div className="np-auth-grid">
          {/* Brand intro: sits in the open pink space between the model and the card */}
          <div className="np-auth-intro">
            <span className="np-auth-pill"><Gem size={14} aria-hidden="true" /> Bridal &amp; Occasion Makeup</span>
            <h2 className="np-auth-h1">
              Your Beauty,<br />
              <span>Elevated<i>.</i></span>
            </h2>
            <svg className="np-auth-swash" viewBox="0 0 300 14" aria-hidden="true">
              <path d="M2 11C80 2 190 1 298 6" fill="none" stroke="url(#npAuthGold)" strokeWidth="2.4" strokeLinecap="round" />
              <defs>
                <linearGradient id="npAuthGold" x1="0" x2="1">
                  <stop offset="0" stopColor="#C69A52" /><stop offset="1" stopColor="#C69A52" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
            <p className="np-auth-lead">
              Premium makeup artistry for weddings, receptions, birthdays and every milestone in between.
            </p>
            <div className="np-auth-ctas">
              <Link to="/booking" className="np-auth-btn np-auth-btn--primary">Book Appointment <ArrowRight size={16} /></Link>
              <Link to="/services" className="np-auth-btn np-auth-btn--ghost">View Services</Link>
            </div>
            <ul className="np-auth-feats">
              {features.map(({ icon: Icon, label }) => (
                <li key={label[0]}>
                  <span className="np-auth-feat-ic"><Icon size={20} strokeWidth={1.6} aria-hidden="true" /></span>
                  <span className="np-auth-feat-tx">{label[0]}<br />{label[1]}</span>
                </li>
              ))}
            </ul>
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
