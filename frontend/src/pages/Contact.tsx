import { useId, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SafeImage from '@/components/services/SafeImage';
import { ApiError, mediaUrl } from '@/lib/api';
import { heroBannersApi } from '@/lib/heroBanners';
import { siteSettingsApi, contactMessagesApi, paymentApi, CONTACT_SUBJECTS, type SiteSettings } from '@/lib/apiService';
import {
  Phone, Mail, MapPin, MessageCircle, Clock, Zap, CalendarCheck, HeartHandshake, ArrowRight,
  Instagram, Facebook, Youtube, ChevronDown, CircleHelp, Send, CheckCircle2, AlertCircle, Navigation, Loader2,
} from 'lucide-react';

/* ─── helpers ──────────────────────────────────────────────────────────── */
const digits = (s: string) => s.replace(/\D/g, '');
const telHref = (p: string) => `tel:${p.trim().startsWith('+') ? '+' : ''}${digits(p)}`;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const to12h = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** WhatsApp chat link: the configured number first, else the WhatsApp Business profile link. */
const whatsappHref = (s?: SiteSettings) =>
  s?.whatsappNumber ? `https://wa.me/${digits(s.whatsappNumber)}` : s?.whatsapp || '';

const directionsHref = (s?: SiteSettings) =>
  s?.mapsLink || (s?.address ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.address)}` : '');

/* ─── form ─────────────────────────────────────────────────────────────── */
const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(80, 'Please keep your name under 80 characters.'),
  email: z.string().trim().min(1, 'Please enter your email address.').email('Please enter a valid email address.'),
  phone: z.string().trim().optional().refine(
    v => !v || (/^\+?[0-9\s\-().]{7,22}$/.test(v) && digits(v).length >= 7 && digits(v).length <= 15),
    'Please enter a valid phone number (7–15 digits).'),
  subject: z.string().refine(v => (CONTACT_SUBJECTS as readonly string[]).includes(v), 'Please choose a subject.'),
  message: z.string().trim().min(10, 'Please write at least 10 characters.').max(2000, 'Please keep your message under 2000 characters.'),
  ideas: z.string().trim().max(1500, 'Please keep this under 1500 characters.').optional(),
  website: z.string().optional(), // honeypot
});
type FormValues = z.infer<typeof schema>;
const EMPTY: FormValues = { name: '', email: '', phone: '', subject: '', message: '', ideas: '', website: '' };

/* ─── FAQ (existing content preserved; deposit % comes from payment settings) ── */
const faqs = (deposit: number | null) => [
  { q: 'How far in advance should I book?', a: 'We recommend booking at least 2–4 weeks in advance for regular services. For bridal packages, please book 3–6 months ahead to secure your preferred date.' },
  {
    q: 'Do I need to pay a deposit to confirm?',
    a: deposit != null
      ? `Yes, a ${deposit}% advance payment is required to confirm your appointment. The remaining balance is due on the day of your session.`
      : 'Yes, an advance payment is required to confirm your appointment. The remaining balance is due on the day of your session.',
  },
  { q: 'Can I request a specific makeup artist?', a: 'Absolutely! During booking, you can request your preferred artist subject to availability. We always try to accommodate your preference.' },
  { q: 'What if I need to cancel or reschedule?', a: 'You may reschedule up to 48 hours before your appointment at no charge. Late cancellations may forfeit the deposit.' },
  { q: 'Do you offer a trial session for brides?', a: "Yes, all premium bridal packages include a complimentary trial session. It's a great way to finalise your wedding-day look before the big day." },
  { q: 'Are your products safe for sensitive skin?', a: 'All products we use are dermatologist-tested and hypoallergenic. Please inform us of any known allergies before your appointment.' },
];

function FaqItem({ q, a, open, onToggle }: { q: string; a: string; open: boolean; onToggle: () => void }) {
  const id = useId();
  return (
    <div className={`np-c-faq-item ${open ? 'is-open' : ''}`}>
      <h3>
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={id}
          className="w-full flex items-center gap-4 px-4 sm:px-6 py-4 text-left">
          <CircleHelp size={26} strokeWidth={1.8} className="flex-shrink-0 text-[#D81B60]" aria-hidden />
          <span className="flex-1 text-[15px] sm:text-[16px] font-semibold text-[#292126]">{q}</span>
          <ChevronDown size={20} className={`flex-shrink-0 text-[#C2185B] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>
      </h3>
      <div id={id} role="region" hidden={!open}>
        <p className="pl-[58px] sm:pl-[66px] pr-5 sm:pr-12 pb-4 -mt-1 text-[14.5px] leading-relaxed text-[#4F474C]">{a}</p>
      </div>
    </div>
  );
}

/** TikTok has no Lucide icon; simple glyph in the same style. */
function TikTokIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  );
}

type Card = { key: string; icon: ComponentType<{ size?: number }>; tone?: string; title: string; value: string; note: string; href: string; cta: string; external?: boolean };

/* ─── page ─────────────────────────────────────────────────────────────── */
export default function Contact() {
  const settingsQ = useQuery({ queryKey: ['site-settings'], queryFn: () => siteSettingsApi.get(), staleTime: 60_000 });
  const heroQ = useQuery({ queryKey: ['hero-banners', 'public', 'contact'], queryFn: () => heroBannersApi.getPublic('contact'), staleTime: 60_000 });
  const payQ = useQuery({ queryKey: ['payment-config'], queryFn: () => paymentApi.getConfig(), staleTime: 300_000, retry: false });
  const s = settingsQ.data;

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [sent, setSent] = useState<{ name: string; duplicate: boolean } | null>(null);
  const [formError, setFormError] = useState('');

  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: EMPTY, mode: 'onTouched' });

  const onSubmit = async (v: FormValues) => {
    setFormError('');
    try {
      const res = await contactMessagesApi.send({
        name: v.name, email: v.email, phone: v.phone || '', subject: v.subject,
        message: v.message, ideas: v.ideas || '', website: v.website || '',
      });
      setSent({ name: v.name.split(' ')[0], duplicate: !!res.duplicate });
      reset(EMPTY);
    } catch (e) {
      if (e instanceof ApiError) {
        const fieldErrors = (e.data as { errors?: Record<string, string> } | undefined)?.errors;
        if (e.status === 400 && fieldErrors && typeof fieldErrors === 'object') {
          Object.entries(fieldErrors).forEach(([k, msg]) => setError(k as keyof FormValues, { type: 'server', message: msg }));
          setFormError('Please check the highlighted fields.');
          return;
        }
        setFormError(e.message);
        return;
      }
      setFormError("We couldn't reach our server. Please check your connection and try again, or contact us directly.");
    }
  };

  /* hero (admin-managed placement "contact", with defaults from the brief) */
  const hero = heroQ.data?.[0];
  const heroImg = hero ? (hero.mediaType === 'video' ? hero.posterImage || hero.desktopImage : hero.desktopImage) : null;
  const heroSrc = heroImg || '/uploads/contact/seed-contact-hero-wide.webp';
  const heading = hero?.heading ?? "We'd Love to";
  const highlight = hero ? hero.highlightedHeading : 'Hear from You';
  const intro = hero?.description ?? 'Have a question, planning your special occasion, or looking for expert beauty advice? We are here to make your beauty journey effortless.';

  /* quick contact cards — only what the salon has configured */
  const wa = whatsappHref(s);
  const dir = directionsHref(s);
  const cards: Card[] = [
    s?.phone && { key: 'call', icon: Phone, title: 'Call Us', value: s.phone, note: 'Speak with our team', href: telHref(s.phone), cta: 'Call Now' },
    wa && { key: 'wa', icon: MessageCircle, tone: 'green', title: 'WhatsApp', value: s?.whatsappNumber || 'WhatsApp Business', note: 'Chat with our team', href: wa, cta: 'Start Chat', external: true },
    s?.email && { key: 'mail', icon: Mail, title: 'Email', value: s.email, note: 'We reply as soon as we can', href: `mailto:${s.email}`, cta: 'Send Email' },
    s?.address && { key: 'visit', icon: MapPin, tone: 'gold', title: 'Visit Us', value: '', note: s.address, href: dir, cta: 'Get Directions', external: true },
  ].filter(Boolean) as Card[];
  const cardCols = ['', 'xl:grid-cols-1 max-w-xl', 'xl:grid-cols-2 max-w-4xl', 'xl:grid-cols-3', 'xl:grid-cols-4'][cards.length];

  const hours = s?.openingHours?.length === 7 ? s.openingHours : null;
  const todayIdx = (new Date().getDay() + 6) % 7;

  const socials = [
    { key: 'instagram', label: 'Instagram', icon: Instagram, href: s?.instagram },
    { key: 'facebook', label: 'Facebook', icon: Facebook, href: s?.facebook },
    { key: 'tiktok', label: 'TikTok', icon: TikTokIcon, href: s?.tiktok },
    { key: 'youtube', label: 'YouTube', icon: Youtube, href: s?.youtube },
  ].filter(x => !!x.href);
  const socialWa = s?.whatsapp || wa;

  const salon = s?.salonName?.trim() || 'Neru Beauty';
  const faqList = faqs(payQ.data?.advancePercent ?? null);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="np-contact flex-grow overflow-x-hidden">

        {/* 1 ── Hero: copy on blush pink, salon photo bleeding in from the right ── */}
        <section className="np-c-hero2 relative isolate">
          <div className="np-c-hero2-media" aria-hidden={false}>
            <SafeImage src={heroSrc} alt={hero?.imageAlt || 'Salon vanity with a lit gold mirror, makeup brushes, skincare, candle and pink lilies'}
              className="w-full h-full object-cover object-[60%_center]" />
          </div>
          <svg className="np-c-leaf" viewBox="0 0 120 260" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
            <path d="M8 250C40 190 60 120 52 10" />
            <path d="M50 40c-22-4-36 6-44 22 18 4 34-4 44-22z" /><path d="M54 80c20-10 38-6 50 8-18 10-36 6-50-8z" />
            <path d="M48 118c-24-2-38 10-44 28 20 2 36-8 44-28z" /><path d="M46 160c22-8 40-2 50 14-20 8-38 2-50-14z" />
            <path d="M36 196c-22 0-34 14-38 30 20 0 34-10 38-30z" />
          </svg>
          <div className="np-c-wrap relative z-10">
            <div className={`np-c-fade max-w-[560px] pt-10 md:pt-14 ${cards.length ? 'pb-10 md:pb-28 lg:pb-28' : 'pb-12 md:pb-16'}`}>
              <p className="np-c-pill"><span>{hero?.subtitle || 'Get in Touch'}</span></p>
              <h1 className="np-c-h1 mt-4">
                {heading}
                {highlight && <><br /><span className="text-[#D81B60]">{highlight}</span></>}
              </h1>
              <p className="mt-4 max-w-[520px] text-[15px] md:text-base leading-relaxed text-[#625B60]">{intro}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#contact-form" className="np-c-btn-primary !rounded-full !px-6"
                  onClick={e => { e.preventDefault(); document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); document.getElementById('c-name')?.focus({ preventScroll: true }); }}>
                  <Send size={16} /> Send Us a Message
                </a>
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="np-c-btn-wa">
                    <MessageCircle size={17} className="text-[#25D366]" /> Chat on WhatsApp
                  </a>
                )}
              </div>
              <ul className="mt-6 flex flex-wrap items-center gap-y-3">
                {[
                  { icon: Zap, label: 'Quick Response' },
                  { icon: CalendarCheck, label: 'Easy Booking' },
                  { icon: HeartHandshake, label: 'Personalised Support' },
                ].map(({ icon: Icon, label }, i) => (
                  <li key={label} className={`flex items-center gap-2 text-[14px] font-semibold text-[#292126] pr-5 mr-5 ${i < 2 ? 'sm:border-r border-[#E9C9D5]' : ''}`}>
                    <Icon size={22} strokeWidth={1.8} className="text-[#D81B60]" aria-hidden />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 2 ── Quick contact cards: compact horizontal cards over the hero's lower edge ── */}
        {cards.length > 0 && (
          <section className="np-c-wrap relative z-20 mt-6 md:-mt-16 lg:-mt-16 pb-2" aria-label="Contact options">
            <div className={`grid grid-cols-1 md:grid-cols-2 ${cardCols} gap-4 mx-auto`}>
              {cards.map(c => (
                <div key={c.key} className="np-c-qwrap"><div className="np-c-card np-c-qcard np-c-lift h-full">
                  <span className={`np-c-icon !w-[52px] !h-[52px] !rounded-2xl ${c.tone ?? ''}`}><c.icon size={24} /></span>
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-bold text-[#292126] leading-tight">{c.title}</h2>
                    <p className={`mt-0.5 leading-snug ${c.value ? 'text-[13px] text-[#8C8288]' : 'text-[13.5px] text-[#292126]'}`}>{c.note}</p>
                    {c.value && <p className="mt-1 text-[16px] font-bold text-[#D81B60] leading-tight break-words">{c.value}</p>}
                  </div>
                  <a href={c.href} className={`np-c-qcta ${c.tone ?? ''}`}
                    {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                    {c.cta} <ArrowRight size={14} />
                  </a>
                </div></div>
              ))}
            </div>
          </section>
        )}

        {/* 3 ── Form + studio info ───────────────────────────────────── */}
        <section className="np-c-wrap py-10 md:py-14">
          <div className="grid lg:grid-cols-[3fr_2fr] gap-6 items-start">
            {/* form */}
            <div id="contact-form" className="np-c-card p-5 sm:p-7 scroll-mt-24">
              <p className="np-c-eyebrow">Write to us</p>
              <h2 className="np-c-h2 mt-1">Send Us a Message</h2>
              <p className="mt-1 text-sm text-[#625B60]">Fields marked * are required.</p>

              {sent ? (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center" role="status" aria-live="polite">
                  <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
                  <h3 className="mt-3 text-lg font-semibold text-[#292126]">Thank you, {sent.name}!</h3>
                  <p className="mt-1 text-sm text-[#625B60]">
                    {sent.duplicate ? 'We already have this message — no need to send it again.' : 'Your message has been sent to our team. We will get back to you soon.'}
                  </p>
                  <button type="button" onClick={() => setSent(null)} className="np-c-btn-ghost mt-5">Send another message</button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 grid sm:grid-cols-2 gap-4">
                  {/* honeypot — hidden from people and screen readers */}
                  <div className="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
                    <label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label>
                  </div>

                  <Field id="c-name" label="Full Name" required error={errors.name?.message}>
                    <input id="c-name" className="np-c-input h-11" autoComplete="name" placeholder="Your full name"
                      aria-invalid={!!errors.name} aria-describedby={errors.name ? 'c-name-err' : undefined} {...register('name')} />
                  </Field>
                  <Field id="c-email" label="Email Address" required error={errors.email?.message}>
                    <input id="c-email" type="email" className="np-c-input h-11" autoComplete="email" placeholder="you@example.com"
                      aria-invalid={!!errors.email} aria-describedby={errors.email ? 'c-email-err' : undefined} {...register('email')} />
                  </Field>
                  <Field id="c-phone" label="Phone Number" error={errors.phone?.message}>
                    <input id="c-phone" type="tel" className="np-c-input h-11" autoComplete="tel" placeholder="+94 …"
                      aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'c-phone-err' : undefined} {...register('phone')} />
                  </Field>
                  <Field id="c-subject" label="Subject" required error={errors.subject?.message}>
                    <select id="c-subject" className="np-c-input h-11 pr-9" defaultValue=""
                      aria-invalid={!!errors.subject} aria-describedby={errors.subject ? 'c-subject-err' : undefined} {...register('subject')}>
                      <option value="" disabled>Choose a subject</option>
                      {CONTACT_SUBJECTS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </Field>
                  <Field id="c-message" label="Your Message" required error={errors.message?.message} wide>
                    <textarea id="c-message" rows={5} className="np-c-input resize-y min-h-[120px]" placeholder="How can we help you?"
                      aria-invalid={!!errors.message} aria-describedby={errors.message ? 'c-message-err' : undefined} {...register('message')} />
                  </Field>
                  <Field id="c-ideas" label="Share Your Ideas or Special Requests" error={errors.ideas?.message} wide>
                    <textarea id="c-ideas" rows={3} className="np-c-input resize-y" placeholder="Dream look, event date, skin concerns, inspiration…"
                      aria-invalid={!!errors.ideas} aria-describedby={errors.ideas ? 'c-ideas-err' : undefined} {...register('ideas')} />
                  </Field>

                  {formError && (
                    <p role="alert" className="sm:col-span-2 flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
                      <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {formError}
                    </p>
                  )}
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                    <button type="submit" disabled={isSubmitting} className="np-c-btn-primary w-full sm:w-auto">
                      {isSubmitting ? <><Loader2 size={16} className="animate-spin" /> Sending…</> : <>Send Message <Send size={15} /></>}
                    </button>
                    <p className="text-xs text-[#8C8288]">We only use your details to reply to you.</p>
                  </div>
                </form>
              )}
            </div>

            {/* studio info */}
            <aside className="space-y-5" aria-label="Studio information">
              {hours && (
                <div className="np-c-card p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="np-c-icon gold"><Clock size={18} /></span>
                    <h2 className="text-[17px] font-semibold np-c-serif">Opening Hours</h2>
                  </div>
                  <ul className="np-c-hours mt-4 space-y-0.5 text-sm">
                    {hours.map((h, i) => (
                      <li key={h.day} className={`flex justify-between gap-3 px-3 py-2 rounded-lg ${i === todayIdx ? 'today' : 'text-[#625B60]'}`}>
                        <span>{DAYS[i]}{i === todayIdx && <span className="sr-only"> (today)</span>}</span>
                        <span className="text-right">{h.closed ? 'Closed' : `${to12h(h.open)} – ${to12h(h.close)}`}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {s?.address ? (
                <div className="np-c-card overflow-hidden">
                  <iframe title={`Map showing ${salon}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                    src={`https://www.google.com/maps?q=${encodeURIComponent(s.address)}&output=embed`}
                    className="w-full h-56 border-0 block" />
                  <div className="p-5">
                    <div className="flex items-start gap-3">
                      <span className="np-c-icon"><MapPin size={18} /></span>
                      <div>
                        <h2 className="text-[15px] font-semibold">Visit {salon}</h2>
                        <p className="text-sm text-[#625B60] mt-0.5 whitespace-pre-line">{s.address}</p>
                      </div>
                    </div>
                    <a href={dir} target="_blank" rel="noopener noreferrer" className="np-c-btn-ghost mt-4 w-full">
                      <Navigation size={15} /> Get Directions
                    </a>
                  </div>
                </div>
              ) : null}

              <div className="np-c-card p-5 sm:p-6" style={{ background: 'linear-gradient(160deg,#FFFFFF 0%,#FCE8EF 100%)' }}>
                <h2 className="text-[17px] font-semibold np-c-serif">Prefer to book directly?</h2>
                <p className="mt-1 text-sm text-[#625B60]">Choose your service, date and time online in a few minutes.</p>
                <Link to="/booking" className="np-c-btn-primary mt-4 w-full">Book Appointment <ArrowRight size={15} /></Link>
              </div>
            </aside>
          </div>
        </section>

        {/* 4 ── Social banner ────────────────────────────────────────── */}
        {(socials.length > 0 || socialWa) && (
          <section className="np-c-wrap pb-10 md:pb-12">
            <div className="np-c-social">
              <img src={mediaUrl('/uploads/contact/seed-contact-lily.webp')} alt="" aria-hidden loading="lazy" className="np-c-social-lily" />
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-0">
                <div className="lg:pr-10 lg:mr-10 lg:border-r lg:border-[#D9B98A]/70">
                  <p className="np-c-eyebrow">Follow along</p>
                  <h2 className="np-c-h2 mt-1">Connect <span className="text-[#D81B60]">With Us</span></h2>
                  <p className="mt-1.5 text-sm md:text-[15px] text-[#4F474C]">Beauty inspiration, new looks and studio updates.</p>
                </div>
                <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                  {socials.length > 0 && (
                    <ul className="flex flex-wrap gap-3 sm:gap-4">
                      {socials.map(({ key, label, icon: Icon, href }) => (
                        <li key={key}>
                          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${salon} on ${label} (opens in a new tab)`} className="np-c-social-btn">
                            <Icon size={24} />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  {socialWa && (
                    <a href={socialWa} target="_blank" rel="noopener noreferrer" className="np-c-btn-wa !h-12 !px-6 !border-[#D81B60]/60 lg:ml-6">
                      <MessageCircle size={20} className="text-[#25D366]" /> Chat on WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5 ── FAQ ──────────────────────────────────────────────────── */}
        <section className="np-c-wrap pb-10 md:pb-14">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-8 lg:gap-12">
            <div className="flex flex-col">
              <span className="self-start rounded-full bg-[#FCE4EC] px-4 py-1.5 text-[13px] font-bold tracking-[0.12em] text-[#C2185B]">FAQ</span>
              <h2 className="np-c-h2 mt-5 !text-[clamp(28px,1.6vw+18px,42px)] !leading-[1.1]">
                Everything You<br /><span className="text-[#D81B60]">Need to Know</span>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#4F474C] max-w-sm">
                Quick answers about bookings, deposits and your beauty experience. Can't find yours? Send us a message.
              </p>
              <div className="np-c-faq-art hidden lg:block mt-auto pt-8">
                <img src={mediaUrl('/uploads/contact/seed-contact-faq.webp')} alt="" aria-hidden loading="lazy" className="w-full max-w-[420px]" />
              </div>
            </div>
            <div className="space-y-3.5">
              {faqList.map((f, i) => (
                <FaqItem key={f.q} q={f.q} a={f.a} open={openFaq === i} onToggle={() => setOpenFaq(openFaq === i ? null : i)} />
              ))}
            </div>
          </div>
        </section>

        {/* 6 ── Studio intro ─────────────────────────────────────────── */}
        <section className="np-c-wrap pb-10 md:pb-14">
          <div className="np-c-card px-6 py-7 md:px-10 flex flex-col md:flex-row md:items-center gap-5 md:gap-10">
            <div className="flex-1">
              <p className="np-c-eyebrow">Our Studio</p>
              <h2 className="np-c-h2 mt-1">About {salon}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#625B60] max-w-3xl">
                {s?.description || 'Bridal, reception, party and special-occasion makeup, hair styling and beauty care — created around you.'}
              </p>
            </div>
            <Link to="/about" className="np-c-btn-ghost flex-shrink-0">Learn More About Us <ArrowRight size={15} /></Link>
          </div>
        </section>

        {/* 7 ── CTA ──────────────────────────────────────────────────── */}
        <section className="np-c-wrap pb-12 md:pb-16">
          <div className="grid md:grid-cols-[1.2fr_1fr] overflow-hidden rounded-[24px] border border-[#F0DDE4]" style={{ background: 'linear-gradient(120deg,#FCE8EF 0%,#FFF4EE 100%)' }}>
            <div className="p-7 md:p-10 flex flex-col justify-center">
              <p className="np-c-eyebrow">Book your visit</p>
              <h2 className="np-c-h2 mt-1">Your Beauty Journey Starts Here</h2>
              <p className="mt-2 text-sm text-[#625B60] max-w-md">Reserve your appointment online, or chat with us to plan your perfect look.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/booking" className="np-c-btn-primary">Book Appointment <ArrowRight size={15} /></Link>
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="np-c-btn-ghost">
                    <MessageCircle size={15} /> Chat on WhatsApp
                  </a>
                )}
              </div>
            </div>
            <div className="hidden md:block min-h-[220px]">
              <SafeImage src="/uploads/contact/seed-contact-cta.webp" alt="Flowers, skincare jar and candle on a spa tray" loading="lazy"
                className="w-full h-full object-cover" />
            </div>
          </div>
        </section>
      </main>
      <Footer hideCta />
    </div>
  );
}

function Field({ id, label, required, error, wide, children }: {
  id: string; label: string; required?: boolean; error?: string; wide?: boolean; children: React.ReactNode;
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <label htmlFor={id} className="np-c-label">
        {label} {required ? <span className="text-[#C2185B]" aria-hidden>*</span> : <span className="opt">(optional)</span>}
      </label>
      {children}
      {error && <p id={`${id}-err`} className="np-c-err">{error}</p>}
    </div>
  );
}
