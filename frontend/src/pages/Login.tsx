import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { loadBookingDraft, saveBookingDraft } from '@/lib/bookingDraft';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { authApi } from '@/lib/apiService';
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";
import AuthShell, { AuthLotus } from '@/components/auth/AuthShell';
import { Eye, EyeOff, Mail, Lock, ShieldCheck, Calendar, ArrowRight, Check } from 'lucide-react';

/* ─── Schema — UNCHANGED ─────────────────────────────────────────── */
const formSchema = z.object({
  email:    z.string().email({ message: "Please enter a valid email address." }),
  password: z.string().min(6,  { message: "Password must be at least 6 characters." }),
});

const Login = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  /* Arrived from the booking page: prefill the email and return to Confirm after login. */
  const [bookingDraft] = useState(() => (params.get('from') === 'booking' ? loadBookingDraft() : null));
  const [showPwd,  setShowPwd]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [remember, setRemember] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: bookingDraft?.email ?? params.get('email') ?? '', password: '' },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    try {
      const data = await authApi.login(values.email, values.password);
      localStorage.setItem('neru-customer-auth', JSON.stringify(data));
      if (bookingDraft) {
        // Keep the booking email in step with the account the customer actually signed in to.
        if (data.email && data.email.toLowerCase() !== bookingDraft.email.toLowerCase())
          saveBookingDraft({ ...bookingDraft, email: data.email });
        toast({ title: `Welcome back, ${data.name}!`, description: 'Taking you back to confirm your appointment…' });
        navigate('/booking');
        return;
      }
      toast({ title: `Welcome back, ${data.name}!`, description: 'Redirecting to your dashboard…' });
      navigate('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      toast({ title: 'Login failed', description: message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell lead="Your beauty journey continues here. Sign in to access your appointments, exclusive offers, and personalised beauty tips.">
      <div className="text-center">
        <span className="np-auth-secure"><ShieldCheck size={14} aria-hidden="true" /> SSL Secured Login</span>
        <h1 className="np-auth-title">Welcome Back</h1>
        <p className="np-auth-sub">Sign in to your Neru Beauty account</p>
        <AuthLotus />
      </div>

      {bookingDraft && (
        <div role="status" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-pink-200 bg-pink-50/90 px-4 py-3 text-sm text-pink-900">
          <Calendar size={16} className="mt-0.5 flex-shrink-0 text-pink-600" />
          <span>{bookingDraft.reason === 'login' ? 'An account already exists with this email address. Please log in to continue your appointment booking.' : 'Log in to continue and confirm your appointment booking.'}<span className="block text-xs text-pink-700 mt-0.5">Your appointment ({bookingDraft.serviceType}, {bookingDraft.date} at {bookingDraft.time}) is saved.</span></span>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem>
              <label htmlFor="login-email" className="np-auth-label">Email Address</label>
              <FormControl>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
                  <Input id="login-email" type="email" autoComplete="email" placeholder="your@email.com" {...field} className="pl-12" />
                </div>
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )} />

          <FormField control={form.control} name="password" render={({ field }) => (
            <FormItem>
              <label htmlFor="login-password" className="np-auth-label">Password</label>
              <FormControl>
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
                  <Input id="login-password" type={showPwd ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" {...field} className="pl-12 pr-12" />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-gray-500 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400"
                  >
                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </FormControl>
              <FormMessage className="text-xs" />
            </FormItem>
          )} />

          <div className="flex items-center justify-between gap-3 pt-0.5">
            <button type="button" role="checkbox" aria-checked={remember} onClick={() => setRemember(!remember)} className="flex items-center gap-2 text-sm text-gray-700 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400">
              <span className={`w-[18px] h-[18px] rounded-[5px] flex items-center justify-center border transition-colors ${remember ? 'bg-[#E91E63] border-[#E91E63]' : 'border-gray-300 bg-white'}`}>
                {remember && <Check size={12} className="text-white" />}
              </span>
              Remember me
            </button>
            <Link to="/forgot-password" className="text-sm font-bold text-[#C2185B] hover:underline">Forgot password?</Link>
          </div>

          <button type="submit" disabled={loading} className="np-auth-submit">
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Signing in…
              </>
            ) : (
              <>Sign In <ArrowRight size={17} /></>
            )}
          </button>
        </form>
      </Form>

      <p className="np-auth-divider my-4">New to Neru Beauty?</p>
      <Link to={bookingDraft ? '/register?from=booking' : '/register'} className="np-auth-alt">Create a Free Account</Link>
    </AuthShell>
  );
};

export default Login;
