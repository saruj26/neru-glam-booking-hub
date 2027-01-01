import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format, addDays, startOfDay, parseISO, isValid } from 'date-fns';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  CalendarDays, CreditCard, Banknote, Tag, CheckCircle, CheckCircle2, Clock, ArrowRight, ArrowLeft, Zap,
  Flower2, Gem, Award, Sparkles, CalendarCheck, Headphones, MessageCircle, ShieldCheck, RotateCcw, Check,
  AlertCircle, Loader2, User, Mail, Phone, FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SafeImage from '@/components/services/SafeImage';
import { api, ApiError } from '@/lib/api';
import {
  getServicePrice, calculatePricing, fmt,
  type PricingBreakdown, type Offer,
} from '@/lib/paymentUtils';
import { paymentApi, offersApi, bookingsApi, serviceCategoriesApi, siteSettingsApi, authApi } from '@/lib/apiService';
import { saveBookingDraft, loadBookingDraft, clearBookingDraft, currentCustomer } from '@/lib/bookingDraft';
import { servicesApi, type SalonService } from '@/lib/services';

/* ─── Schema (existing rules preserved) ─────────────────────────────────── */
const formSchema = z.object({
  name:             z.string().min(2,  { message: 'Name must be at least 2 characters.' }),
  email:            z.string().email({ message: 'Please enter a valid email address.' }),
  phone:            z.string().min(10, { message: 'Phone number must be at least 10 digits.' }),
  serviceCategory:  z.string({ required_error: 'Please select a service category.' }).min(1, 'Please select a service category.'),
  serviceType:      z.string({ required_error: 'Please select a service type.' }).min(1, 'Please select a service type.'),
  date:             z.date({ required_error: 'Please select a date.' }),
  time:             z.string({ required_error: 'Please select a time.' }).min(1, 'Please select a time.'),
  specialRequests:  z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;

/* ─── Fallback service lists (used only if the services API is unavailable) ── */
const serviceOptions: Record<string, string[]> = {
  birthday:  ['Basic Birthday Glam', 'Premium Birthday Glam', 'Themed Birthday Makeup'],
  puberty:   ['Traditional Ceremony Look', 'Modern Ceremony Look', 'Premium Ceremony Package'],
  reception: ['Minimal Reception Glam', 'Classic Reception Look', 'Full Glamour Reception'],
  wedding:   ['Minimal Bridal Look', 'Traditional Bridal Makeup', 'Luxury Bridal Package'],
  other:     ['Festive Makeup', 'Modeling/Photoshoot Makeup', 'Office/Interview Looks'],
};

const categoryLabels: Record<string, string> = {
  birthday: 'Birthday Makeup', puberty: 'Puberty Ceremony',
  reception: 'Reception Makeup', wedding: 'Wedding Makeup', other: 'Other Services',
};

const STEPS = [
  { key: 1, title: 'Service', sub: 'Choose service' },
  { key: 2, title: 'Date & Time', sub: 'Pick a slot' },
  { key: 3, title: 'Your Details', sub: 'Contact information' },
  { key: 4, title: 'Confirm', sub: 'Review & book' },
] as const;
const STEP_FIELDS: Record<number, (keyof FormValues)[]> = {
  1: ['serviceCategory', 'serviceType'],
  2: ['date', 'time'],
  3: ['name', 'email', 'phone', 'specialRequests'],
};

type Slot = { time: string; available: boolean; reason: string | null };
type Availability = { date: string; closed: boolean; minLeadHours: number; slots: Slot[] };

const digits = (s: string) => s.replace(/\D/g, '');
const fmtDuration = (m?: number | null) => (m ? (m >= 60 ? `${Math.floor(m / 60)} hr${m >= 120 ? 's' : ''}${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`) : null);
const readCustomer = (): { name?: string; email?: string; phone?: string } => {
  try { return JSON.parse(localStorage.getItem('neru-customer-auth') || '{}'); } catch { return {}; }
};

/* ─── Confirmation Modal (shown only after the backend saves the booking) ── */
function ConfirmationModal({ bookingId, paymentMethod, pricing, onClose }:
  { bookingId: string; paymentMethod: 'online' | 'cash'; pricing: PricingBreakdown; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="bk-done">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-sm w-full p-8 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-emerald-500">
          <CheckCircle size={32} className="text-white" />
        </div>
        <h2 id="bk-done" className="text-2xl font-bold text-[#2D2025] mb-2" style={{ fontFamily: "'Playfair Display',serif" }}>
          Booking Confirmed!
        </h2>
        <p className="text-[#66616A] text-sm mb-4">Your beauty appointment has been successfully booked.</p>
        <div className="bg-[#FFF5F8] rounded-2xl p-4 mb-5 text-left space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-[#66616A]">Booking ID</span><span className="font-bold text-[#D4145A] font-mono">{bookingId}</span></div>
          <div className="flex justify-between"><span className="text-[#66616A]">Total Amount</span><span className="font-bold">{fmt(pricing.finalPrice)}</span></div>
          {paymentMethod === 'online' && pricing.advancePercent > 0 && (
            <>
              <div className="flex justify-between"><span className="text-[#66616A]">Paid Now</span><span className="font-bold text-[#D4145A]">{fmt(pricing.advanceAmount)}</span></div>
              <div className="flex justify-between"><span className="text-[#66616A]">Pay After Service</span><span className="font-bold text-emerald-600">{fmt(pricing.remainingAmount)}</span></div>
            </>
          )}
          {paymentMethod === 'cash' && (
            <div className="flex justify-between"><span className="text-[#66616A]">Payment</span><span className="font-bold text-emerald-600">Cash on Appointment Day</span></div>
          )}
        </div>
        <p className="text-xs text-[#8A838C] mb-5">A confirmation will be sent to your email. Our team will contact you within 24 hours.</p>
        <button onClick={onClose} autoFocus className="np-bk-primary w-full">Done <ArrowRight size={14} /></button>
      </div>
    </div>
  );
}

/* ─── Main Booking Page ──────────────────────────────────────────────────── */
const Booking = () => {
  const navigate = useNavigate();
  const [searchParams]  = useSearchParams();
  const [step, setStep] = useState(1);
  const [maxStep, setMaxStep] = useState(1);
  const [serviceCategory, setServiceCategory] = useState<string | null>(null);
  const [serviceType,     setServiceType]     = useState<string | null>(null);
  const [paymentMethod,   setPaymentMethod]   = useState<'online' | 'cash'>('online');
  const [pricing,         setPricing]         = useState<PricingBreakdown | null>(null);
  const [activeoffer,     setActiveOffer]     = useState<Offer | null>(null);
  const [payConfig,       setPayConfig]       = useState({ advancePercent: 10, onlineEnabled: true, cashEnabled: true });
  const [confirmedId,     setConfirmedId]     = useState<string | null>(null);
  const [submitting,      setSubmitting]      = useState(false);
  const [submitError,     setSubmitError]     = useState<{ message: string; slot?: boolean; useEmail?: string } | null>(null);
  const [notice,          setNotice]          = useState<string | null>(null);
  const restoredRef = useRef(false);
  const [agreed,          setAgreed]          = useState(false);
  const [agreeError,      setAgreeError]      = useState(false);
  const [preSelectedName,  setPreSelectedName]  = useState<string | null>(null);
  const [preSelectedPrice, setPreSelectedPrice] = useState<number | null>(null);
  const [catalog, setCatalog] = useState<SalonService[]>([]);
  const [labels, setLabels]   = useState<Record<string, string>>(categoryLabels);
  const [thumbs, setThumbs]   = useState<Record<string, string>>({});
  const cardRef = useRef<HTMLDivElement>(null);

  const settingsQ = useQuery({ queryKey: ['site-settings'], queryFn: () => siteSettingsApi.get(), staleTime: 60_000 });
  const s = settingsQ.data;
  const wa = s?.whatsappNumber ? `https://wa.me/${digits(s.whatsappNumber)}` : s?.whatsapp || '';

  /* Load payment config, catalogue and categories from the backend */
  useEffect(() => {
    paymentApi.getConfig().then(setPayConfig).catch(() => {});
    servicesApi.list().then(setCatalog).catch(() => {});
    serviceCategoriesApi.getActive()
      .then(cats => {
        setLabels(prev => ({ ...prev, ...Object.fromEntries(cats.map(c => [c.slug, c.name])) }));
        setThumbs(Object.fromEntries(cats.map(c => [c.slug, c.thumbnail])));
      })
      .catch(() => {});
  }, []);

  const optionsFor = (cat: string): string[] => {
    const fromApi = catalog.filter(sv => sv.category === cat).map(sv => sv.title);
    return fromApi.length ? fromApi : (serviceOptions[cat] ?? []);
  };

  /* Category cards: categories that actually have services (photo = first service's photo). */
  const categoryCards = useMemo(() => {
    const cats = catalog.length
      ? [...new Set(catalog.map(sv => sv.category))]
      : Object.keys(serviceOptions);
    return cats.map(slug => ({
      slug,
      label: labels[slug] ?? slug,
      image: catalog.find(sv => sv.category === slug && sv.image)?.image || thumbs[slug] || '',
      count: optionsFor(slug).length,
    }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, labels, thumbs]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', email: '', phone: '+94 ', specialRequests: '', serviceCategory: '', serviceType: '', time: '' },
    mode: 'onTouched',
  });
  const values = form.watch();

  /* Logged-in customers: fill in their details */
  useEffect(() => {
    if (loadBookingDraft()) return;
    const c = readCustomer();
    if (c.name) form.setValue('name', c.name);
    if (c.email) form.setValue('email', c.email);
    if (c.phone) form.setValue('phone', c.phone);
  }, [form]);

  /* Returning from Login/Register: restore the saved booking and go straight to Confirm.
     Otherwise pre-fill from URL params (?category=wedding&serviceType=...&price=12000). */
  useEffect(() => {
    const draft = loadBookingDraft();
    if (draft) {
      const d = parseISO(draft.date);
      form.reset({
        name: draft.name, email: draft.email, phone: draft.phone,
        serviceCategory: draft.serviceCategory, serviceType: draft.serviceType,
        date: isValid(d) ? d : undefined, time: draft.time, specialRequests: draft.specialRequests,
      });
      setServiceCategory(draft.serviceCategory);
      setServiceType(draft.serviceType);
      setPreSelectedName(draft.preSelectedName);
      setPreSelectedPrice(draft.preSelectedPrice);
      setPaymentMethod(draft.paymentMethod);
      setAgreed(draft.agreed);
      restoredRef.current = true;
      const me = currentCustomer();
      setNotice(me ? `Welcome${me.name ? `, ${me.name.split(' ')[0]}` : ''}! Your appointment details are saved — please review and confirm.` : 'Your appointment details are saved — please review and confirm.');
      setStep(4); setMaxStep(4);
      return;
    }
    const cat   = searchParams.get('category');
    const type  = searchParams.get('serviceType');
    const price = searchParams.get('price');
    if (cat && type) {
      setServiceCategory(cat);
      setServiceType(type);
      setPreSelectedName(type);
      form.setValue('serviceCategory', cat);
      form.setValue('serviceType', type);
    }
    if (price) {
      const parsed = parseInt(price, 10);
      if (!isNaN(parsed) && parsed > 0) setPreSelectedPrice(parsed);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Recalculate pricing when category or type changes (existing logic) */
  useEffect(() => {
    if (!serviceCategory || !serviceType) { setPricing(null); setActiveOffer(null); return; }
    const fromCatalog = catalog.find(sv => sv.category === serviceCategory && sv.title === serviceType)?.price ?? null;
    const price = preSelectedPrice ?? fromCatalog ?? getServicePrice(serviceCategory, serviceType);
    offersApi.getForCategory(serviceCategory)
      .then(offers => {
        const today = new Date().toISOString().split('T')[0];
        const active = offers.filter(o => o.active && o.startDate <= today && o.endDate >= today);
        const best = active.length
          ? active.reduce((b, c) => {
              const score = (o: Offer) => o.discountType === 'percentage' ? o.discountValue * 100 : o.discountValue;
              return score(c) > score(b) ? c : b;
            })
          : null;
        setActiveOffer(best);
        setPricing(calculatePricing(price, best, payConfig.advancePercent));
      })
      .catch(() => {
        setActiveOffer(null);
        setPricing(calculatePricing(price, null, payConfig.advancePercent));
      });
  }, [serviceCategory, serviceType, payConfig.advancePercent, preSelectedPrice, catalog]);

  /* Default payment method to first available */
  useEffect(() => {
    if (!payConfig.onlineEnabled && payConfig.cashEnabled) setPaymentMethod('cash');
    else if (payConfig.onlineEnabled && !restoredRef.current) setPaymentMethod('online');
    else if (!payConfig.cashEnabled && payConfig.onlineEnabled) setPaymentMethod('online');
  }, [payConfig]);

  /* Availability for the chosen date (backend applies 48h lead time, opening hours and taken slots) */
  const dateStr = values.date ? format(values.date, 'yyyy-MM-dd') : '';
  const availQ = useQuery({
    queryKey: ['availability', dateStr],
    queryFn: () => api.get<Availability>(`/api/bookings/availability?date=${dateStr}`),
    enabled: !!dateStr,
    staleTime: 15_000,
  });
  useEffect(() => {
    const t = form.getValues('time');
    if (t && availQ.data && !availQ.data.slots.some(sl => sl.time === t && sl.available)) form.setValue('time', '');
  }, [availQ.data, form]);

  /* On the Confirm step, re-check that the chosen slot is still free (e.g. after returning from Login). */
  useEffect(() => {
    if (step !== 4 || !availQ.data) return;
    const ok = availQ.data.slots.some(sl => sl.time === form.getValues('time') && sl.available);
    if (!ok) {
      form.setValue('time', '');
      setNotice('Sorry — your selected time is no longer available. Please choose another time.');
      setStep(2);
    }
  }, [step, availQ.data, form]);

  const hours = s?.openingHours?.length === 7 ? s.openingHours : null;
  const earliestDay = startOfDay(addDays(new Date(), 2));
  const isDayDisabled = (d: Date) => d < earliestDay || d > addDays(new Date(), 365) || (!!hours && hours[(d.getDay() + 6) % 7].closed);

  const selectedService = catalog.find(sv => sv.category === serviceCategory && sv.title === serviceType);
  const duration = fmtDuration(selectedService?.durationMinutes);
  const serviceImage = selectedService?.image || categoryCards.find(c => c.slug === serviceCategory)?.image || '';

  const scrollToCard = () => requestAnimationFrame(() => {
    const top = (cardRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 88;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  });

  const goTo = (n: number) => { setStep(n); setMaxStep(m => Math.max(m, n)); setSubmitError(null); if (n !== 2) setNotice(null); scrollToCard(); };
  const next = async () => {
    const ok = await form.trigger(STEP_FIELDS[step]);
    if (!ok) return;
    if (step === 1 && !pricing) return;
    goTo(step + 1);
  };

  const chooseCategory = (slug: string) => {
    if (slug === form.getValues('serviceCategory')) return;
    form.setValue('serviceCategory', slug, { shouldValidate: true });
    setServiceCategory(slug);
    setPreSelectedName(null); setPreSelectedPrice(null);
    const opts = optionsFor(slug);
    const first = opts.length === 1 ? opts[0] : '';
    form.setValue('serviceType', first, { shouldValidate: !!first });
    setServiceType(first || null);
    setMaxStep(1);
  };

  /* Guests: decide Login vs Register from the booking email, keep the booking, and send them there. */
  async function sendGuestToAuth(v: FormValues) {
    let exists: boolean;
    try {
      exists = (await authApi.checkEmail(v.email.trim())).exists;
    } catch (err) {
      setSubmitError({ message: err instanceof Error ? err.message : 'Something went wrong. Please try again.' });
      return;
    }
    const reason = exists ? 'login' : 'register';
    saveBookingDraft({
      name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(),
      serviceCategory: v.serviceCategory, serviceType: v.serviceType,
      date: format(v.date, 'yyyy-MM-dd'), time: v.time, specialRequests: v.specialRequests ?? '',
      paymentMethod, agreed, preSelectedName, preSelectedPrice, reason,
    });
    toast({
      title: exists ? 'Please log in' : 'Create your account',
      description: exists
        ? 'An account already exists with this email address. Please log in to continue your appointment booking.'
        : 'Please create an account to continue and confirm your appointment booking.',
    });
    navigate(exists ? '/login?from=booking' : '/register?from=booking');
  }

  async function onSubmit(v: FormValues) {
    if (!pricing || submitting) return;
    if (!agreed) { setAgreeError(true); return; }
    setSubmitting(true);
    setSubmitError(null);

    const me = currentCustomer();
    if (!me) {
      try { await sendGuestToAuth(v); } finally { setSubmitting(false); }
      return;
    }
    if ((me.email ?? '').trim().toLowerCase() !== v.email.trim().toLowerCase()) {
      setSubmitError({ message: `You're signed in as ${me.email}. Bookings must use your account email.`, useEmail: me.email });
      setSubmitting(false);
      return;
    }
    try {
      const isCash = paymentMethod === 'cash';
      const isFullOnline = paymentMethod === 'online' && pricing.advancePercent === 100;
      const status = isCash || pricing.advancePercent === 0 ? 'confirmed' : 'partially_paid';

      const booking = await bookingsApi.create({
        bookingId: '',
        customer: { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim() },
        service: { name: v.serviceType, category: v.serviceCategory, type: v.serviceType },
        date: format(v.date, 'yyyy-MM-dd'),
        time: v.time,
        specialRequests: v.specialRequests ?? '',
        pricing,
        payment: {
          method: paymentMethod,
          status: isFullOnline ? 'confirmed' : status,
          paidAmount: isCash ? 0 : pricing.advanceAmount,
          remainingAmount: isCash ? pricing.finalPrice : pricing.remainingAmount,
          transactionId: paymentMethod === 'online' ? `TXN-${Date.now()}` : undefined,
        },
        status: isCash ? 'confirmed' : status,
      });

      clearBookingDraft();
      setConfirmedId(booking.bookingId || booking.id || '');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Booking failed. Please try again.';
      const code = err instanceof ApiError ? (err.data as { code?: string } | undefined)?.code : undefined;
      if (err instanceof ApiError && err.status === 401) {
        // Session expired: treat as a guest again (keeps the booking and goes to Login).
        localStorage.removeItem('neru-customer-auth');
        await sendGuestToAuth(v);
        return;
      }
      if (code === 'email_mismatch') {
        setSubmitError({ message: msg, useEmail: currentCustomer()?.email });
        return;
      }
      if (code === 'price_changed') {
        const p = (err as ApiError).data as { pricing?: PricingBreakdown & { offer?: Offer | null } };
        if (p.pricing) setPricing({ ...p.pricing, offer: p.pricing.offer ?? null });
        servicesApi.list().then(setCatalog).catch(() => {});
        setSubmitError({ message: msg });
        return;
      }
      const slot = err instanceof ApiError && (err.status === 409 || /slot|hours|advance|closed/i.test(msg));
      setSubmitError({ message: msg, slot });
      availQ.refetch();
      toast({ title: 'Booking not completed', description: msg, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  }

  const e = form.formState.errors;
  const inputCls = (bad?: unknown) => cn('np-bk-input', bad ? 'is-bad' : '');

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="np-contact np-bk flex-grow overflow-x-hidden">
        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="np-c-hero2 np-bk-hero relative isolate">
          <div className="np-c-hero2-media">
            <SafeImage src="/uploads/booking/seed-booking-hero.webp" alt="Makeup artist applying blush to a bride with flowers in her hair"
              className="w-full h-full object-cover object-[62%_28%]" />
          </div>
          <svg className="np-bk-flora" viewBox="0 0 140 240" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden>
            <path d="M20 236C46 180 70 120 64 8" />
            <path d="M62 36c-20-8-38-2-48 14 20 6 36 0 48-14z" /><path d="M66 64c18-14 38-14 52-2-16 14-36 14-52 2z" />
            <path d="M60 98c-24-4-40 6-48 24 22 4 38-6 48-24z" /><path d="M58 136c22-10 42-6 54 10-20 10-40 6-54-10z" />
            <path d="M48 172c-22-2-36 10-42 28 22 2 36-8 42-28z" />
          </svg>
          <div className="np-c-wrap relative z-10">
            <div className="np-c-fade max-w-[560px] pt-8 md:pt-10 pb-8 md:pb-20">
              <p className="np-c-eyebrow">Book Appointment</p>
              <h1 className="np-c-h1 mt-3">Reserve Your<br /><span className="text-[#D4145A]">Beauty Session</span></h1>
              <p className="mt-4 max-w-[470px] text-[15px] md:text-base leading-relaxed text-[#66616A]">
                Choose your service, pick a convenient time, and let our experts take care of the rest.
              </p>
            </div>
          </div>
        </section>

        {/* ── Wizard + sidebar ─────────────────────────────────────────── */}
        <section className="np-c-wrap relative z-20 mt-4 md:-mt-16 pb-10">
          <div className="grid lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] gap-6 items-start">
            <div ref={cardRef} className="np-c-card np-bk-card p-4 sm:p-6 scroll-mt-24">
              {/* Stepper */}
              <ol className="np-bk-steps" aria-label="Booking steps">
                {STEPS.map(st => {
                  const done = st.key < step;
                  const active = st.key === step;
                  const reachable = st.key <= maxStep && !submitting;
                  return (
                    <li key={st.key} className={cn('np-bk-step', active && 'is-active', done && 'is-done')}>
                      <button type="button" disabled={!reachable || active} onClick={() => goTo(st.key)}
                        aria-current={active ? 'step' : undefined}
                        aria-label={`Step ${st.key}: ${st.title}${done ? ' (completed)' : ''}`}>
                        <span className="np-bk-step-num">{done ? <Check size={15} strokeWidth={3} /> : st.key}</span>
                        <span className="np-bk-step-txt">
                          <span className="block font-semibold text-[14px] leading-tight">{st.title}</span>
                          <span className="block text-[11.5px] opacity-80">{st.sub}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              {notice && (
                <div role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-[#F3D2DE] bg-[#FFF5F8] px-4 py-3 text-sm text-[#83143D]">
                  <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0 text-[#D4145A]" /> <span className="flex-1">{notice}</span>
                  <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="text-[#83143D]/60 hover:text-[#83143D]">×</button>
                </div>
              )}

              <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="mt-5 pt-5 border-t border-[#EEDDE4]">
                {/* ── STEP 1 ── */}
                {step === 1 && (
                  <div className="np-c-fade">
                    <h2 className="np-bk-h2"><Flower2 size={22} className="text-[#D4145A]" /> Select Your Service</h2>
                    <div role="radiogroup" aria-label="Service category" className="mt-4 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                      {categoryCards.map(c => {
                        const on = values.serviceCategory === c.slug;
                        return (
                          <button key={c.slug} type="button" role="radio" aria-checked={on} onClick={() => chooseCategory(c.slug)}
                            className={cn('np-bk-svc', on && 'is-on')}>
                            <SafeImage src={c.image} alt="" className="w-full aspect-[16/9] object-cover object-[center_25%] rounded-xl" />
                            <span className="flex items-center gap-2 px-1 pt-2">
                              <span className="np-bk-radio">{on && <Check size={11} strokeWidth={3.5} />}</span>
                              <span className="text-[13.5px] font-semibold text-[#2D2025] text-left leading-tight">{c.label}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5 grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="np-c-label" id="lbl-cat">Service Category <span className="text-[#D4145A]">*</span></label>
                        {/* Radix fires onValueChange when the value is set programmatically — only real changes count. */}
                        <Select value={values.serviceCategory ?? ''} onValueChange={v => { if (v) chooseCategory(v); }}>
                          <SelectTrigger aria-labelledby="lbl-cat" className={inputCls(e.serviceCategory)}><SelectValue placeholder="Select category" /></SelectTrigger>
                          <SelectContent>
                            {Object.entries(labels).filter(([slug]) => optionsFor(slug).length > 0).map(([val, lbl]) => (
                              <SelectItem key={val} value={val}>{lbl}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {e.serviceCategory && <p className="np-c-err">{e.serviceCategory.message}</p>}
                      </div>
                      <div>
                        <label className="np-c-label" id="lbl-type">Service Type <span className="text-[#D4145A]">*</span></label>
                        {(() => {
                          const baseOpts = serviceCategory ? optionsFor(serviceCategory) : [];
                          const opts = preSelectedName && !baseOpts.includes(preSelectedName) ? [preSelectedName, ...baseOpts] : baseOpts;
                          return (
                            <Select value={values.serviceType ?? ''} disabled={!serviceCategory}
                              onValueChange={v => { if (!v || v === form.getValues('serviceType')) return; form.setValue('serviceType', v, { shouldValidate: true }); setServiceType(v); if (v !== preSelectedName) setPreSelectedPrice(null); }}>
                              <SelectTrigger aria-labelledby="lbl-type" className={inputCls(e.serviceType)}>
                                <SelectValue placeholder={serviceCategory ? 'Select type' : 'First select a category'} />
                              </SelectTrigger>
                              <SelectContent>
                                {opts.map(opt => {
                                  const p = catalog.find(sv => sv.category === serviceCategory && sv.title === opt)?.price;
                                  return <SelectItem key={opt} value={opt}>{opt}{p ? ` — ${fmt(p)}` : ''}</SelectItem>;
                                })}
                              </SelectContent>
                            </Select>
                          );
                        })()}
                        {e.serviceType && <p className="np-c-err">{e.serviceType.message}</p>}
                      </div>
                    </div>

                    {pricing && serviceType && (
                      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#F3D2DE] bg-[#FFF5F8] px-4 py-3 text-sm">
                        <span className="font-semibold text-[#2D2025]">{serviceType}</span>
                        <span className="flex items-center gap-1.5 text-[#66616A]"><Tag size={14} className="text-[#D4145A]" />
                          {pricing.discountAmount > 0 && <span className="line-through text-xs">{fmt(pricing.originalPrice)}</span>}
                          <b className="text-[#D4145A]">{fmt(pricing.finalPrice)}</b></span>
                        {duration && <span className="flex items-center gap-1.5 text-[#66616A]"><Clock size={14} className="text-[#D4145A]" />{duration}</span>}
                        {activeoffer && <span className="flex items-center gap-1 rounded-full bg-[#FFE7D6] px-2.5 py-0.5 text-xs font-bold text-[#B4480F]"><Zap size={12} />{activeoffer.name} · {pricing.discountLabel}</span>}
                      </div>
                    )}

                    <div className="mt-6 flex justify-center">
                      <button type="button" onClick={next} className="np-bk-primary w-full sm:w-auto sm:min-w-[320px]">
                        Continue to Date &amp; Time <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                )}

                {/* ── STEP 2 ── */}
                {step === 2 && (
                  <div className="np-c-fade">
                    <h2 className="np-bk-h2"><CalendarDays size={22} className="text-[#D4145A]" /> Choose Date &amp; Time</h2>
                    <p className="mt-1 text-[13.5px] text-[#66616A]">Appointments need at least 48 hours' notice.{hours ? ' Closed days are greyed out.' : ''}</p>
                    <div className="mt-4 grid md:grid-cols-[auto_minmax(0,1fr)] gap-5 items-start">
                      <div className="np-bk-cal rounded-2xl border border-[#EEDDE4] bg-white p-1 justify-self-center md:justify-self-start">
                        <Calendar mode="single" selected={values.date}
                          onSelect={d => { if (d) form.setValue('date', d, { shouldValidate: true }); }}
                          disabled={isDayDisabled} defaultMonth={values.date ?? earliestDay} fromDate={earliestDay} className="p-2" />
                      </div>
                      <div>
                        <p className="np-c-label flex items-center gap-1.5"><Clock size={14} className="text-[#D4145A]" />
                          {values.date ? `Available times · ${format(values.date, 'EEE, d MMM yyyy')}` : 'Available times'}</p>
                        {!values.date ? (
                          <div className="rounded-2xl border border-dashed border-[#EEDDE4] bg-[#FFFAF7] p-6 text-center text-sm text-[#8A838C]">Pick a date to see available times.</div>
                        ) : availQ.isLoading ? (
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2" aria-busy="true">
                            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-10 rounded-xl bg-[#FBEFF3] animate-pulse" />)}
                          </div>
                        ) : availQ.isError ? (
                          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle size={16} /> Couldn't load available times.
                            <button type="button" className="underline font-semibold" onClick={() => availQ.refetch()}>Try again</button>
                          </div>
                        ) : availQ.data?.closed || !availQ.data?.slots.some(sl => sl.available) ? (
                          <div className="rounded-2xl bg-[#FFF5F8] border border-[#F3D2DE] p-5 text-center text-sm text-[#66616A]">
                            {availQ.data?.closed ? 'The salon is closed on this day.' : 'No times left on this day.'} Please choose another date.
                          </div>
                        ) : (
                          <div role="radiogroup" aria-label="Time slot" className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                            {availQ.data.slots.map(sl => {
                              const on = values.time === sl.time;
                              return (
                                <button key={sl.time} type="button" role="radio" aria-checked={on} disabled={!sl.available}
                                  onClick={() => form.setValue('time', sl.time, { shouldValidate: true })}
                                  title={sl.available ? undefined : sl.reason === 'booked' ? 'Already booked' : 'Not available'}
                                  className={cn('np-bk-slot', on && 'is-on')}>
                                  {sl.time}
                                  {!sl.available && <span className="block text-[10px] font-medium">{sl.reason === 'booked' ? 'Booked' : 'Unavailable'}</span>}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {(e.date || e.time) && <p className="np-c-err">{e.date?.message || e.time?.message}</p>}
                        <div className="mt-3 flex flex-wrap gap-4 text-[11.5px] text-[#8A838C]">
                          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-white border border-[#EEDDE4]" /> Available</span>
                          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-[#D4145A]" /> Selected</span>
                          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-[#F3F0F1]" /> Unavailable</span>
                        </div>
                      </div>
                    </div>
                    <StepNav onBack={() => goTo(1)} onNext={next} nextLabel="Continue to Your Details" />
                  </div>
                )}

                {/* ── STEP 3 ── */}
                {step === 3 && (
                  <div className="np-c-fade">
                    <h2 className="np-bk-h2"><User size={22} className="text-[#D4145A]" /> Your Details</h2>
                    {readCustomer().email && <p className="mt-1 text-[13px] text-[#66616A]">We've filled this in from your account. You can change anything for this booking.</p>}
                    <div className="mt-4 grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="bk-name" className="np-c-label">Full Name <span className="text-[#D4145A]">*</span></label>
                        <input id="bk-name" autoComplete="name" placeholder="Your full name" className={inputCls(e.name)}
                          aria-invalid={!!e.name} {...form.register('name')} />
                        {e.name && <p className="np-c-err">{e.name.message}</p>}
                      </div>
                      <div>
                        <label htmlFor="bk-email" className="np-c-label">Email Address <span className="text-[#D4145A]">*</span></label>
                        <input id="bk-email" type="email" autoComplete="email" placeholder="you@example.com" className={inputCls(e.email)}
                          aria-invalid={!!e.email} {...form.register('email')} />
                        {e.email && <p className="np-c-err">{e.email.message}</p>}
                      </div>
                      <div className="sm:col-span-2 sm:max-w-[calc(50%-8px)]">
                        <label htmlFor="bk-phone" className="np-c-label">Phone Number <span className="text-[#D4145A]">*</span></label>
                        <input id="bk-phone" type="tel" autoComplete="tel" placeholder="+94 77 123 4567" className={inputCls(e.phone)}
                          aria-invalid={!!e.phone} {...form.register('phone')} />
                        {e.phone ? <p className="np-c-err">{e.phone.message}</p> : <p className="mt-1 text-[11.5px] text-[#8A838C]">Sri Lanka (+94) by default — change it if you're abroad.</p>}
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="bk-notes" className="np-c-label">Special Requests <span className="opt">(optional)</span></label>
                        <textarea id="bk-notes" rows={3} placeholder="Any special requirements, skin sensitivities, or notes for our artists…"
                          className="np-bk-input !h-auto py-3 resize-y" {...form.register('specialRequests')} />
                      </div>
                    </div>
                    <StepNav onBack={() => goTo(2)} onNext={next} nextLabel="Review Appointment" />
                  </div>
                )}

                {/* ── STEP 4 ── */}
                {step === 4 && !pricing && (
                  <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#66616A]" aria-busy="true">
                    <Loader2 size={18} className="animate-spin text-[#D4145A]" /> Checking the latest price and availability…
                  </div>
                )}
                {step === 4 && pricing && (
                  <div className="np-c-fade">
                    <h2 className="np-bk-h2"><CheckCircle2 size={22} className="text-[#D4145A]" /> Review &amp; Confirm</h2>
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                      <ReviewBlock title="Appointment" onEdit={() => goTo(1)} rows={[
                        ['Category', labels[values.serviceCategory] ?? values.serviceCategory],
                        ['Service', values.serviceType],
                        ['Date', values.date ? format(values.date, 'EEEE, d MMMM yyyy') : '—'],
                        ['Time', values.time],
                        ...(duration ? [['Duration', duration] as [string, string]] : []),
                      ]} />
                      <ReviewBlock title="Your details" onEdit={() => goTo(3)} rows={[
                        ['Name', values.name], ['Email', values.email], ['Phone', values.phone],
                        ['Requests', values.specialRequests?.trim() || 'None'],
                      ]} />
                    </div>

                    <div className="mt-4 rounded-2xl border border-[#EEDDE4] overflow-hidden">
                      {activeoffer && (
                        <div className="flex items-center gap-2 bg-[#FFF1E8] px-4 py-2.5 text-[13px] text-[#9A3E0B]">
                          <Zap size={14} /> <b>{activeoffer.name}</b> applied{activeoffer.code ? ` · code ${activeoffer.code}` : ''}
                        </div>
                      )}
                      <dl className="p-4 space-y-2 text-sm">
                        <Row k="Original price" v={fmt(pricing.originalPrice)} />
                        {pricing.discountAmount > 0 && <Row k={`Discount (${pricing.discountLabel})`} v={`− ${fmt(pricing.discountAmount)}`} green />}
                        <div className="flex justify-between items-center pt-2 border-t border-[#F3E6EB]">
                          <dt className="font-bold text-[#2D2025]">Final total</dt>
                          <dd className="text-xl font-extrabold text-[#D4145A]">{fmt(pricing.finalPrice)}</dd>
                        </div>
                        {paymentMethod === 'online' && pricing.advancePercent > 0 && (
                          <>
                            <Row k={`Advance payment (${pricing.advancePercent}%)`} v={fmt(pricing.advanceAmount)} pink />
                            <Row k="Remaining balance (after service)" v={fmt(pricing.remainingAmount)} />
                          </>
                        )}
                        {paymentMethod === 'cash' && <Row k="Pay on appointment day (cash)" v={fmt(pricing.finalPrice)} />}
                      </dl>
                    </div>

                    <p className="np-c-label mt-5">Payment method</p>
                    <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Payment method">
                      {payConfig.onlineEnabled && (
                        <PayOption on={paymentMethod === 'online'} onClick={() => setPaymentMethod('online')} icon={CreditCard}
                          title="Online Payment" sub={pricing.advancePercent > 0 ? `Pay ${fmt(pricing.advanceAmount)} now to confirm` : 'No advance required'} />
                      )}
                      {payConfig.cashEnabled && (
                        <PayOption on={paymentMethod === 'cash'} onClick={() => setPaymentMethod('cash')} icon={Banknote} green
                          title="Cash / Pay After Service" sub="Pay the full amount on the day" />
                      )}
                    </div>

                    <label className={cn('mt-5 flex items-start gap-3 rounded-xl p-3 cursor-pointer', agreeError && !agreed ? 'bg-red-50 ring-1 ring-red-200' : 'bg-[#FFFAF7]')}>
                      <input type="checkbox" checked={agreed} onChange={ev => { setAgreed(ev.target.checked); setAgreeError(false); }}
                        className="mt-0.5 h-4 w-4 accent-[#D4145A]" aria-describedby="bk-policies" />
                      <span className="text-[13.5px] text-[#4E4850]">
                        I agree to the <a href="#bk-policies" className="font-semibold text-[#D4145A] underline-offset-2 hover:underline">booking and cancellation policies</a>.
                      </span>
                    </label>
                    {agreeError && !agreed && <p className="np-c-err">Please accept the policies to confirm your booking.</p>}

                    {submitError && (
                      <div role="alert" className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                        <AlertCircle size={16} /> <span className="flex-1">{submitError.message}</span>
                        {submitError.slot && <button type="button" onClick={() => goTo(2)} className="font-semibold underline">Choose another time</button>}
                        {submitError.useEmail && (
                          <button type="button" className="font-semibold underline"
                            onClick={() => { form.setValue('email', submitError.useEmail!, { shouldValidate: true }); setSubmitError(null); }}>
                            Use {submitError.useEmail}
                          </button>
                        )}
                      </div>
                    )}

                    {!currentCustomer() && (
                      <p className="mt-4 text-[12.5px] text-[#66616A]">You'll log in or create a free account in the next step — your appointment details are kept.</p>
                    )}
                    <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-between">
                      <button type="button" onClick={() => goTo(3)} className="np-bk-ghost" disabled={submitting}><ArrowLeft size={16} /> Back</button>
                      <button type="submit" disabled={submitting} className="np-bk-primary sm:min-w-[300px]">
                        {submitting ? <><Loader2 size={16} className="animate-spin" /> Processing…</> : !currentCustomer() ? (
                          <>Continue to Confirm <ArrowRight size={16} /></>
                        ) : (
                          <>Confirm Booking{paymentMethod === 'online' && pricing.advancePercent > 0 ? ` & Pay ${fmt(pricing.advanceAmount)}` : ''} <ArrowRight size={16} /></>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>

            {/* ── Sidebar ── */}
            <aside className="space-y-5 lg:sticky lg:top-24" aria-label="Appointment summary">
              <div className="np-c-card np-bk-side p-5 sm:p-6 relative overflow-hidden">
                <CalendarCheck className="absolute right-4 top-4 text-[#F3CFDC]" size={78} strokeWidth={1} aria-hidden />
                <h2 className="np-bk-h2 relative"><CalendarDays size={22} className="text-[#D4145A]" /> Your Appointment</h2>
                {!serviceType ? (
                  <ul className="mt-4 space-y-2.5 relative">
                    {['Select your beauty service', 'Choose a convenient date & time', 'Provide your contact details', 'Confirm and book your appointment'].map(t => (
                      <li key={t} className="flex items-center gap-2.5 text-[14px] text-[#4E4850]"><Check size={16} className="text-[#C5A059]" strokeWidth={2.5} />{t}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-4 relative">
                    <div className="flex gap-3 items-center">
                      <SafeImage src={serviceImage} alt="" className="w-16 h-16 rounded-xl object-cover object-[center_25%] flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#2D2025] leading-tight">{serviceType}</p>
                        <p className="text-xs text-[#8A838C]">{labels[serviceCategory ?? ''] ?? serviceCategory}</p>
                      </div>
                    </div>
                    <dl className="mt-4 space-y-2 text-[13.5px]">
                      <Row k="Date" v={values.date ? format(values.date, 'EEE, d MMM yyyy') : 'Not chosen yet'} muted={!values.date} />
                      <Row k="Time" v={values.time || 'Not chosen yet'} muted={!values.time} />
                      {duration && <Row k="Duration" v={duration} />}
                      {pricing && (
                        <>
                          <div className="h-px bg-[#F3E6EB] my-1" />
                          <Row k="Price" v={fmt(pricing.originalPrice)} />
                          {pricing.discountAmount > 0 && <Row k="Discount" v={`− ${fmt(pricing.discountAmount)}`} green />}
                          <div className="flex justify-between"><dt className="font-bold">Total</dt><dd className="font-extrabold text-[#D4145A]">{fmt(pricing.finalPrice)}</dd></div>
                          {paymentMethod === 'online' && pricing.advancePercent > 0 ? (
                            <>
                              <Row k={`Advance (${pricing.advancePercent}%)`} v={fmt(pricing.advanceAmount)} pink />
                              <Row k="Remaining" v={fmt(pricing.remainingAmount)} />
                            </>
                          ) : <Row k="Payment" v="Cash on the day" />}
                        </>
                      )}
                    </dl>
                  </div>
                )}
              </div>

              <div className="np-c-card np-bk-side p-5 sm:p-6">
                <h2 className="np-bk-h2"><Gem size={22} className="text-[#D4145A]" /> Why Book With Us?</h2>
                <ul className="mt-4 grid grid-cols-3 text-center">
                  {[{ icon: Award, t: 'Professional Artists' }, { icon: Sparkles, t: 'Premium Products' }, { icon: CalendarCheck, t: 'Personalised Experience' }].map(({ icon: Icon, t }, i) => (
                    <li key={t} className={cn('px-2 flex flex-col items-center gap-2', i > 0 && 'border-l border-[#EBD3DC]')}>
                      <Icon size={30} strokeWidth={1.5} className="text-[#D4145A]" />
                      <span className="text-[13px] font-semibold leading-tight text-[#2D2025]">{t}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="np-c-card p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <Headphones size={26} className="text-[#D4145A] flex-shrink-0" />
                  <div>
                    <h2 className="np-bk-h2 !text-[19px]">Need Help?</h2>
                    <p className="text-[13.5px] text-[#66616A]">Have a question about a service or booking?</p>
                  </div>
                </div>
                {wa ? (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="np-bk-wa mt-4"><MessageCircle size={18} className="text-[#25D366]" /> Chat on WhatsApp</a>
                ) : (
                  <Link to="/contact" className="np-bk-wa mt-4">Contact Us <ArrowRight size={15} /></Link>
                )}
              </div>
            </aside>
          </div>
        </section>

        {/* ── Policies ─────────────────────────────────────────────────── */}
        <section id="bk-policies" className="np-c-wrap pb-14 scroll-mt-24">
          <div className="grid md:grid-cols-2 gap-5">
            {[
              { icon: ShieldCheck, title: 'Booking Policy', items: [
                'One booking per customer per day.',
                `${payConfig.advancePercent}% advance payment required to confirm booking.`,
                'Appointments must be made at least 48 hours in advance.',
                'Confirmation will be sent via email and phone.',
              ] },
              { icon: RotateCcw, title: 'Cancellation Policy', items: [
                'Free cancellation up to 24 hours before the appointment.',
                'Cancellations within 24 hours forfeit the advance payment.',
                'One free rescheduling with 24-hour notice.',
                'No-shows result in forfeiture of the advance payment.',
              ] },
            ].map(({ icon: Icon, title, items }) => (
              <div key={title} className="rounded-[20px] border border-[#F3D2DE] bg-[#FCEEF3] p-5 sm:p-6">
                <h3 className="flex items-center gap-2.5 text-[18px] font-semibold text-[#83143D]" style={{ fontFamily: "'Playfair Display',serif" }}>
                  <span className="np-c-icon !w-10 !h-10 !bg-white"><Icon size={18} /></span>{title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {items.map(item => (
                    <li key={item} className="flex items-start gap-2.5 text-[14px] text-[#4E4850]">
                      <CheckCircle size={15} className="text-[#C5A059] mt-0.5 flex-shrink-0" />{item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer hideCta />

      {confirmedId && pricing && (
        <ConfirmationModal bookingId={confirmedId} paymentMethod={paymentMethod} pricing={pricing}
          onClose={() => { setConfirmedId(null); navigate('/dashboard'); }} />
      )}
    </div>
  );
};

/* ─── small pieces ───────────────────────────────────────────────────────── */
function StepNav({ onBack, onNext, nextLabel }: { onBack: () => void; onNext: () => void; nextLabel: string }) {
  return (
    <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-between">
      <button type="button" onClick={onBack} className="np-bk-ghost"><ArrowLeft size={16} /> Back</button>
      <button type="button" onClick={onNext} className="np-bk-primary sm:min-w-[280px]">{nextLabel} <ArrowRight size={16} /></button>
    </div>
  );
}

function Row({ k, v, green, pink, muted }: { k: string; v: string; green?: boolean; pink?: boolean; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-[#66616A]">{k}</dt>
      <dd className={cn('text-right font-semibold', green && 'text-emerald-600', pink && 'text-[#D4145A]', muted ? 'text-[#A8A1A6] font-normal' : !green && !pink && 'text-[#2D2025]')}>{v}</dd>
    </div>
  );
}

function ReviewBlock({ title, rows, onEdit }: { title: string; rows: [string, string][]; onEdit: () => void }) {
  const icons: Record<string, typeof User> = { Name: User, Email: Mail, Phone: Phone, Requests: FileText };
  return (
    <div className="rounded-2xl border border-[#EEDDE4] bg-[#FFFAF7] p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-semibold text-[#2D2025]">{title}</h3>
        <button type="button" onClick={onEdit} className="text-xs font-semibold text-[#D4145A] hover:underline">Edit</button>
      </div>
      <dl className="mt-2 space-y-1.5 text-[13.5px]">
        {rows.map(([k, v]) => {
          const Icon = icons[k];
          return (
            <div key={k} className="flex gap-3">
              <dt className="w-[78px] flex-shrink-0 text-[#8A838C] flex items-center gap-1">{Icon && <Icon size={12} />}{k}</dt>
              <dd className="font-medium text-[#2D2025] break-words min-w-0">{v}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

function PayOption({ on, onClick, icon: Icon, title, sub, green }:
  { on: boolean; onClick: () => void; icon: typeof CreditCard; title: string; sub: string; green?: boolean }) {
  const c = green ? '#059669' : '#D4145A';
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick}
      className="flex items-center gap-3 p-3.5 rounded-xl border-2 text-left transition-colors"
      style={on ? { borderColor: c, background: green ? '#F0FDF4' : '#FFF5F8' } : { borderColor: '#EEDDE4', background: '#fff' }}>
      <span className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: on ? (green ? '#DCFCE7' : '#FCE8EF') : '#F7F4F5' }}>
        <Icon size={16} style={{ color: on ? c : '#9CA3AF' }} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-sm" style={{ color: on ? c : '#374151' }}>{title}</span>
        <span className="block text-xs text-[#8A838C] mt-0.5">{sub}</span>
      </span>
      <span className="w-4 h-4 rounded-full border-2 flex items-center justify-center" style={{ borderColor: on ? c : '#D1D5DB' }}>
        {on && <span className="w-2 h-2 rounded-full" style={{ background: c }} />}
      </span>
    </button>
  );
}

export default Booking;
