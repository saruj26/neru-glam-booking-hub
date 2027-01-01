import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { loadBookingDraft, saveBookingDraft } from '@/lib/bookingDraft';
import { ApiError } from '@/lib/api';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { authApi } from '@/lib/apiService';
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";
import AuthShell, { AuthLotus } from '@/components/auth/AuthShell';
import { Eye, EyeOff, Mail, Lock, User, Phone, ShieldCheck, Calendar, ArrowRight, Check } from 'lucide-react';

/* ─── Schema — UNCHANGED (+ optional address) ────────────────────── */
const formSchema = z.object({
  name:            z.string().min(2,  { message: "Name must be at least 2 characters." }),
  email:           z.string().email({ message: "Please enter a valid email address." }),
  phone:           z.string().min(10, { message: "Phone number must be at least 10 digits." }),
  address:         z.string().optional(),
  password:        z.string().min(6,  { message: "Password must be at least 6 characters." }),
  confirmPassword: z.string().min(6,  { message: "Please confirm your password." }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

/* ─── Password strength ──────────────────────────────────────────── */
function getStrength(pwd: string) {
  if (!pwd) return { score: 0, label: '', color: '', bars: [false, false, false, false] as boolean[] };
  let s = 0;
  if (pwd.length >= 8)          s++;
  if (/[A-Z]/.test(pwd))        s++;
  if (/[0-9]/.test(pwd))        s++;
  if (/[^A-Za-z0-9]/.test(pwd)) s++;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', '#F87171', '#FDBA74', '#60A5FA', '#34D399'];
  return {
    score: s,
    label: labels[s],
    color: colors[s],
    bars: [s >= 1, s >= 2, s >= 3, s >= 4] as boolean[],
  };
}

const Register = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  /* Arrived from the booking page: prefill name/email/phone and return to Confirm after sign-up. */
  const [bookingDraft] = useState(() => (params.get('from') === 'booking' ? loadBookingDraft() : null));
  const [showPwd,     setShowPwd]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [agreed,      setAgreed]      = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: bookingDraft?.name ?? '', email: bookingDraft?.email ?? '', phone: bookingDraft?.phone ?? '',
      address: '', password: '', confirmPassword: '',
    },
  });

  const watchedPwd = form.watch('password');
  const strength   = getStrength(watchedPwd);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    try {
      const data = await authApi.register(
        values.name, values.email, values.password,
        values.phone, values.address ?? '',
      );
      localStorage.setItem('neru-customer-auth', JSON.stringify(data));
      if (bookingDraft) {
        saveBookingDraft({ ...bookingDraft, name: values.name, email: data.email || values.email, phone: values.phone });
        toast({ title: `Welcome to Neru Beauty, ${data.name}!`, description: 'Account created! Taking you back to confirm your appointment…' });
        navigate('/booking');
        return;
      }
      toast({ title: `Welcome to Neru Beauty, ${data.name}!`, description: 'Account created! Redirecting to your dashboard…' });
      navigate('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      if (bookingDraft && err instanceof ApiError && err.status === 409) {
        // The email already has an account: log in instead, keeping the booking.
        saveBookingDraft({ ...bookingDraft, email: values.email, reason: 'login' });
        toast({ title: 'Please log in', description: 'An account already exists with this email address. Please log in to continue your appointment booking.' });
        navigate('/login?from=booking');
        return;
      }
      toast({ title: 'Registration failed', description: message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell wide lead="Your beauty journey starts here. Create an account to book appointments, unlock exclusive offers, and get personalised beauty tips.">
      <div className="text-center">
        <span className="np-auth-secure"><ShieldCheck size={14} aria-hidden="true" /> Create Your Account</span>
        <h1 className="np-auth-title">Register</h1>
        <p className="np-auth-sub">Join Neru Beauty and book your next look in minutes</p>
        <AuthLotus />
      </div>

      {bookingDraft && (
        <div role="status" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-pink-200 bg-pink-50/90 px-4 py-3 text-sm text-pink-900">
          <Calendar size={16} className="mt-0.5 flex-shrink-0 text-pink-600" />
          <span>Please create an account to continue and confirm your appointment booking.<span className="block text-xs text-pink-700 mt-0.5">Your appointment ({bookingDraft.serviceType}, {bookingDraft.date} at {bookingDraft.time}) is saved.</span></span>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="np-auth-regform" noValidate>
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem className="np-auth-field">
              <label htmlFor="reg-name" className="np-auth-label--plain">Full Name <span className="np-auth-req" aria-hidden="true">*</span></label>
              <FormControl>
                <div className="relative">
                  <User size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
                  <Input id="reg-name" autoComplete="name" aria-required="true" placeholder="Enter your full name" {...field} className="pl-12" />
                </div>
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )} />
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem className="np-auth-field">
              <label htmlFor="reg-phone" className="np-auth-label--plain">Phone Number <span className="np-auth-req" aria-hidden="true">*</span></label>
              <FormControl>
                <div className="relative">
                  <Phone size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
                  <Input id="reg-phone" type="tel" autoComplete="tel" aria-required="true" placeholder="+94 77 123 4567" {...field} className="pl-12" />
                </div>
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem className="np-auth-field">
              <label htmlFor="reg-email" className="np-auth-label--plain">Email Address <span className="np-auth-req" aria-hidden="true">*</span></label>
              <FormControl>
                <div className="relative">
                  <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
                  <Input id="reg-email" type="email" autoComplete="email" aria-required="true" placeholder="your@email.com" {...field} className="pl-12" />
                </div>
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )} />
          <FormField control={form.control} name="password" render={({ field }) => (
            <FormItem className="np-auth-field">
              <label htmlFor="reg-password" className="np-auth-label--plain">Password <span className="np-auth-req" aria-hidden="true">*</span></label>
              <FormControl>
                <div className="relative">
                  <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
                  <Input id="reg-password" type={showPwd ? 'text' : 'password'} autoComplete="new-password" aria-required="true" placeholder="Create a password" {...field} className="pl-12 pr-12" />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} aria-label={showPwd ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-gray-600 hover:text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400">
                    {showPwd ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>
              </FormControl>
              {watchedPwd && (
                <div className="mt-1 flex items-center gap-2" aria-live="polite">
                  <div className="flex flex-1 gap-1">
                    {strength.bars.map((filled, i) => (
                      <div key={i} className="flex-1 h-1 rounded-full transition-colors" style={{ backgroundColor: filled ? strength.color : '#F0D3DF' }} />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: strength.color || '#9CA3AF' }}>{strength.label}</span>
                </div>
              )}
              <FormMessage className="text-xs" />
            </FormItem>
          )} />
          <FormField control={form.control} name="confirmPassword" render={({ field }) => (
            <FormItem className="np-auth-field">
              <label htmlFor="reg-confirmPassword" className="np-auth-label--plain">Confirm Password <span className="np-auth-req" aria-hidden="true">*</span></label>
              <FormControl>
                <div className="relative">
                  <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
                  <Input id="reg-confirmPassword" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" aria-required="true" placeholder="Confirm your password" {...field} className="pl-12 pr-12" />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-gray-600 hover:text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400">
                    {showConfirm ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )} />

          <button type="button" role="checkbox" aria-checked={agreed} onClick={() => setAgreed(!agreed)} className="flex items-center gap-2.5 text-left text-sm text-gray-700 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400">
            <span className={`w-[18px] h-[18px] rounded-[5px] flex-shrink-0 flex items-center justify-center border transition-colors ${agreed ? 'bg-[#E91E63] border-[#E91E63]' : 'border-gray-300 bg-white'}`}>
              {agreed && <Check size={12} className="text-white" />}
            </span>
            <span>I agree to the <strong className="font-bold text-[#C2185B]">Terms of Service</strong> and <strong className="font-bold text-[#C2185B]">Privacy Policy</strong></span>
          </button>

          <button type="submit" disabled={loading} className="np-auth-submit">
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Creating account…
              </>
            ) : (
              <>Create Account <ArrowRight size={17} /></>
            )}
          </button>
        </form>
      </Form>

      <p className="mt-3.5 text-center text-sm text-gray-700">
        Already have an account?{' '}
        <Link to={bookingDraft ? '/login?from=booking' : '/login'} className="font-bold text-[#C2185B] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400 rounded">Login</Link>
      </p>
    </AuthShell>
  );
};

export default Register;
