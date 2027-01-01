import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail, MailCheck, ShieldCheck } from 'lucide-react';
import AuthShell, { AuthLotus } from '@/components/auth/AuthShell';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { toast } from '@/components/ui/use-toast';
import { authApi } from '@/lib/apiService';

/* Forgot password: 1) email → 2) 6-digit code from the email → 3) new password → 4) done.
   The server never reveals whether an email has an account. */

type Step = 'email' | 'code' | 'password' | 'done';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');

function strengthOf(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return { s, label: ['', 'Weak', 'Fair', 'Good', 'Strong'][s], color: ['', '#F87171', '#FDBA74', '#60A5FA', '#34D399'][s] };
}

const Spinner = () => (
  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
  </svg>
);

const HEAD: Record<Step, { badge: string; title: string; sub: string }> = {
  email:    { badge: 'Account Recovery', title: 'Forgot Password?', sub: "Enter your account email and we'll send you a 6-digit code." },
  code:     { badge: 'Check Your Email', title: 'Enter the Code',   sub: 'We sent a 6-digit code to your email.' },
  password: { badge: 'Almost Done',      title: 'New Password',     sub: 'Choose a new password for your account.' },
  done:     { badge: 'All Set',          title: 'Password Reset',   sub: 'Your password has been changed successfully.' },
};

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [pwd, setPwd] = useState('');
  const [pwd2, setPwd2] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [expiresMin, setExpiresMin] = useState(10);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(n => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const go = (s: Step) => { setError(''); setStep(s); };

  async function sendCode(isResend = false) {
    const e = email.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) { setError('Please enter a valid email address.'); return; }
    setLoading(true); setError('');
    try {
      const r = await authApi.forgotPassword(e);
      setEmail(e);
      setResendIn(r.resendAfterSeconds || 60);
      setExpiresMin(r.expiresInMinutes || 10);
      setCode('');
      if (isResend) toast({ title: 'Code sent again', description: 'Use the newest code — earlier codes no longer work.' });
      go('code');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  async function verify(value = code) {
    if (value.length !== 6) { setError('Please enter all 6 digits.'); return; }
    setLoading(true); setError('');
    try {
      const r = await authApi.verifyResetCode(email, value);
      setToken(r.resetToken);
      go('password');
    } catch (err) {
      setError(errMsg(err));
      setCode('');
    } finally {
      setLoading(false);
    }
  }

  async function savePassword() {
    if (pwd.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (pwd !== pwd2) { setError("Passwords don't match."); return; }
    setLoading(true); setError('');
    try {
      await authApi.resetPassword(email, token, pwd);
      setPwd(''); setPwd2(''); setToken('');
      go('done');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  const head = HEAD[step];
  const st = strengthOf(pwd);
  const eyeBtn = 'absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-gray-600 hover:text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400';

  return (
    <AuthShell lead="Locked out? No worries. Reset your password in three quick steps and get back to booking your beauty appointments.">
      <div className="text-center">
        <span className="np-auth-secure">
          {step === 'done' ? <CheckCircle2 size={14} aria-hidden="true" /> : <ShieldCheck size={14} aria-hidden="true" />} {head.badge}
        </span>
        <h1 className="np-auth-title">{head.title}</h1>
        <p className="np-auth-sub">{head.sub}</p>
        <AuthLotus />
      </div>

      {/* Step indicator */}
      {step !== 'done' && (
        <ol className="np-fp-steps" aria-label="Progress">
          {(['email', 'code', 'password'] as Step[]).map((s, i) => {
            const idx = ['email', 'code', 'password'].indexOf(step);
            return (
              <li key={s} className={i < idx ? 'is-done' : i === idx ? 'is-on' : ''} aria-current={i === idx ? 'step' : undefined}>
                <span>{i < idx ? '✓' : i + 1}</span>{['Email', 'Code', 'Password'][i]}
              </li>
            );
          })}
        </ol>
      )}

      {error && (
        <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>
      )}

      {/* 1 ─ Email */}
      {step === 'email' && (
        <form onSubmit={e => { e.preventDefault(); sendCode(); }} className="np-auth-regform" noValidate>
          <div className="np-auth-field">
            <label htmlFor="fp-email" className="np-auth-label--plain">Email Address <span className="np-auth-req" aria-hidden="true">*</span></label>
            <div className="relative">
              <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
              <Input id="fp-email" type="email" autoComplete="email" autoFocus placeholder="your@email.com" value={email}
                onChange={e => setEmail(e.target.value)} className="pl-12" aria-invalid={!!error} />
            </div>
          </div>
          <button type="submit" disabled={loading} className="np-auth-submit">
            {loading ? <><Spinner /> Sending code…</> : <>Send Code <ArrowRight size={17} /></>}
          </button>
        </form>
      )}

      {/* 2 ─ Code */}
      {step === 'code' && (
        <form onSubmit={e => { e.preventDefault(); verify(); }} className="np-auth-regform" noValidate>
          <div className="np-fp-sentto">
            <MailCheck size={18} aria-hidden="true" />
            <span>If <b>{email}</b> has an account, a code is on its way. It expires in {expiresMin} minutes. Check your spam folder too.</span>
          </div>
          <div className="np-auth-field items-center">
            <label htmlFor="fp-code" className="np-auth-label--plain self-start">6-digit code <span className="np-auth-req" aria-hidden="true">*</span></label>
            <InputOTP id="fp-code" maxLength={6} pattern={REGEXP_ONLY_DIGITS} value={code} autoFocus
              inputMode="numeric" autoComplete="one-time-code" aria-label="6-digit code"
              onChange={v => { setCode(v); if (error) setError(''); }}
              onComplete={(v: string) => verify(v)}
              containerClassName="np-fp-otp justify-center">
              <InputOTPGroup className="gap-2 sm:gap-2.5">
                {[0, 1, 2, 3, 4, 5].map(i => <InputOTPSlot key={i} index={i} className="np-fp-slot" />)}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <button type="submit" disabled={loading || code.length !== 6} className="np-auth-submit">
            {loading ? <><Spinner /> Checking…</> : <>Verify Code <ArrowRight size={17} /></>}
          </button>
          <div className="flex items-center justify-between gap-3 text-sm">
            <button type="button" onClick={() => { setCode(''); go('email'); }} className="np-fp-link inline-flex items-center gap-1">
              <ArrowLeft size={14} /> Change email
            </button>
            {resendIn > 0
              ? <span className="text-gray-500" aria-live="polite">Resend code in {resendIn}s</span>
              : <button type="button" onClick={() => sendCode(true)} disabled={loading} className="np-fp-link">Resend code</button>}
          </div>
        </form>
      )}

      {/* 3 ─ New password */}
      {step === 'password' && (
        <form onSubmit={e => { e.preventDefault(); savePassword(); }} className="np-auth-regform" noValidate>
          <div className="np-auth-field">
            <label htmlFor="fp-pwd" className="np-auth-label--plain">New Password <span className="np-auth-req" aria-hidden="true">*</span></label>
            <div className="relative">
              <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
              <Input id="fp-pwd" type={showPwd ? 'text' : 'password'} autoComplete="new-password" autoFocus placeholder="Create a new password"
                value={pwd} onChange={e => setPwd(e.target.value)} className="pl-12 pr-12" />
              <button type="button" onClick={() => setShowPwd(!showPwd)} aria-label={showPwd ? 'Hide password' : 'Show password'} className={eyeBtn}>
                {showPwd ? <Eye size={18} /> : <EyeOff size={18} />}
              </button>
            </div>
            {pwd && (
              <div className="flex items-center gap-2" aria-live="polite">
                <div className="flex flex-1 gap-1">
                  {[1, 2, 3, 4].map(n => <div key={n} className="flex-1 h-1 rounded-full" style={{ backgroundColor: st.s >= n ? st.color : '#F0D3DF' }} />)}
                </div>
                <span className="text-[11px] font-semibold leading-none" style={{ color: st.color || '#9CA3AF' }}>{st.label}</span>
              </div>
            )}
          </div>
          <div className="np-auth-field">
            <label htmlFor="fp-pwd2" className="np-auth-label--plain">Confirm Password <span className="np-auth-req" aria-hidden="true">*</span></label>
            <div className="relative">
              <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
              <Input id="fp-pwd2" type={showPwd2 ? 'text' : 'password'} autoComplete="new-password" placeholder="Confirm your new password"
                value={pwd2} onChange={e => setPwd2(e.target.value)} className="pl-12 pr-12" />
              <button type="button" onClick={() => setShowPwd2(!showPwd2)} aria-label={showPwd2 ? 'Hide confirm password' : 'Show confirm password'} className={eyeBtn}>
                {showPwd2 ? <Eye size={18} /> : <EyeOff size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="np-auth-submit">
            {loading ? <><Spinner /> Saving…</> : <>Reset Password <KeyRound size={17} /></>}
          </button>
        </form>
      )}

      {/* 4 ─ Done */}
      {step === 'done' && (
        <div className="text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
            <CheckCircle2 size={32} aria-hidden="true" />
          </div>
          <p className="mb-4 text-sm text-gray-700">You can now log in with your new password. We've also sent a confirmation email.</p>
          <button type="button" onClick={() => navigate(`/login?email=${encodeURIComponent(email)}`)} className="np-auth-submit">
            Go to Login <ArrowRight size={17} />
          </button>
        </div>
      )}

      {step !== 'done' && (
        <p className="mt-3.5 text-center text-sm text-gray-700">
          Remembered it?{' '}
          <Link to="/login" className="font-bold text-[#C2185B] hover:underline rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400">Back to Login</Link>
        </p>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
