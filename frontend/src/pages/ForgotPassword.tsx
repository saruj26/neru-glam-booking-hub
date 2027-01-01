import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Heart, KeyRound, Lock, LockKeyhole, Mail, RotateCcw, ShieldCheck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { toast } from '@/components/ui/use-toast';
import { authApi } from '@/lib/apiService';
import brideImg from '@/assets/fp-bride.webp';
import lilyTr from '@/assets/fp-lily-tr.webp';
import lilyBl from '@/assets/fp-lily-bl.webp';

/* Forgot password — bridal portrait in a gold arch beside a rounded "vanity" card, on a blush
   backdrop with lilies and petals. Independent of the Login/Register layout.
   Steps: email → 4-digit code → new password → done. Styles are scoped under .np-fp2 in index.css. */

type Step = 'email' | 'code' | 'password' | 'done';
const ORDER: Step[] = ['email', 'code', 'password', 'done'];
const CODE_LEN = 4;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function strengthOf(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return { s, label: ['Too short', 'Weak', 'Fair', 'Good', 'Strong'][s], color: ['#E5C7D3', '#F87171', '#F59E0B', '#60A5FA', '#10B981'][s] };
}

const Spinner = () => (
  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
  </svg>
);

const MEDAL = { email: LockKeyhole, code: ShieldCheck, password: KeyRound, done: Check };

const Petal = ({ className }: { className: string }) => (
  <svg className={`np-fp2-petal ${className}`} viewBox="0 0 40 24"><path d="M2 14C8 2 26-2 38 8c-8 12-26 18-36 6z" /></svg>
);
const Lotus = () => (
  <div className="np-fp2-lotus" aria-hidden="true">
    <i />
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
      <path d="M16 3c3 3 3 9 0 14-3-5-3-11 0-14z" /><path d="M16 17c-2-5-6-8-11-8 0 5 4 8 11 8z" /><path d="M16 17c2-5 6-8 11-8 0 5-4 8-11 8z" />
      <path d="M16 17c-4-2-9-2-14 0M16 17c4-2 9-2 14 0" />
    </svg>
    <i />
  </div>
);

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [pwd, setPwd] = useState('');
  const [pwd2, setPwd2] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);

  /* One ticking clock drives both the resend lock and the code-expiry countdown. */
  useEffect(() => {
    if (resendIn <= 0 && expiresIn <= 0) return;
    const t = setTimeout(() => {
      setResendIn(n => Math.max(0, n - 1));
      setExpiresIn(n => Math.max(0, n - 1));
    }, 1000);
    return () => clearTimeout(t);
  }, [resendIn, expiresIn]);

  /* Bring the panel back into view whenever the step changes (the next step can be shorter). */
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, [step]);

  const go = (s: Step) => {
    setDir(ORDER.indexOf(s) >= ORDER.indexOf(step) ? 'fwd' : 'back');
    setError('');
    setStep(s);
  };
  const fail = (m: string) => { setError(m); setShake(n => n + 1); };

  async function sendCode(isResend = false) {
    const e = email.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) { fail('Please enter a valid email address.'); return; }
    setLoading(true); setError('');
    try {
      const r = await authApi.forgotPassword(e);
      setEmail(e);
      setResendIn(r.resendAfterSeconds || 60);
      setExpiresIn((r.expiresInMinutes || 10) * 60);
      setCode('');
      if (isResend) toast({ title: 'New code sent', description: 'Use the newest code. Earlier codes no longer work.' });
      else go('code');
    } catch (err) {
      fail(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  async function verify(value = code) {
    if (value.length !== CODE_LEN) { fail(`Please enter all ${CODE_LEN} digits.`); return; }
    setLoading(true); setError('');
    try {
      const r = await authApi.verifyResetCode(email, value);
      setToken(r.resetToken);
      go('password');
    } catch (err) {
      fail(errMsg(err));
      setCode('');
    } finally {
      setLoading(false);
    }
  }

  async function savePassword() {
    if (pwd.length < 6) { fail('Password must be at least 6 characters.'); return; }
    if (pwd !== pwd2) { fail("Passwords don't match."); return; }
    setLoading(true); setError('');
    try {
      await authApi.resetPassword(email, token, pwd);
      setPwd(''); setPwd2(''); setToken('');
      go('done');
    } catch (err) {
      fail(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  const Medal = MEDAL[step];
  const stepNo = Math.min(ORDER.indexOf(step), 2);
  const st = strengthOf(pwd);
  const rules = [
    { ok: pwd.length >= 6, text: 'At least 6 characters' },
    { ok: /[0-9]/.test(pwd) && /[A-Za-z]/.test(pwd), text: 'Letters and numbers' },
    { ok: pwd.length > 0 && pwd === pwd2, text: 'Passwords match' },
  ];

  const backToLogin = (
    <>
      <div className="np-fp2-or" aria-hidden="true"><i /><span>or</span><i /></div>
      <Link to="/login" className="np-fp2-ghost"><ArrowLeft size={18} aria-hidden="true" /> Back to Login</Link>
    </>
  );

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="np-fp2 flex-grow">
        {/* Backdrop: blush glows, thin gold arcs, drifting petals, lily in the corner */}
        <div className="np-fp2-bg" aria-hidden="true">
          <span className="np-fp2-glow g1" /><span className="np-fp2-glow g2" />
          <svg className="np-fp2-arc a1" viewBox="0 0 200 200"><circle cx="100" cy="100" r="98" /><circle cx="100" cy="100" r="80" /></svg>
          <svg className="np-fp2-arc a2" viewBox="0 0 200 200"><circle cx="100" cy="100" r="98" /><circle cx="100" cy="100" r="84" /></svg>
          <Petal className="p1" /><Petal className="p2" /><Petal className="p3" /><Petal className="p4" /><Petal className="p5" />
          <img className="np-fp2-lily-tr" src={lilyTr} alt="" />
        </div>

        <section className="np-fp2-stage">
          {/* Bridal portrait in a double gold arch, with a caption ribbon and lilies */}
          <aside className="np-fp2-visual" aria-hidden="true">
            <div className="np-fp2-photo"><img src={brideImg} alt="" loading="eager" /></div>
            <div className="np-fp2-ribbon">
              <b>Reset Your Password</b>
              <span>Get back into your account easily</span>
              <em><i /><Heart size={16} strokeWidth={1.8} /><i /></em>
            </div>
            <img className="np-fp2-lily-bl" src={lilyBl} alt="" />
          </aside>

          <div className="np-fp2-card">
            <div className="np-fp2-medal" key={`m-${step}`} aria-hidden="true"><Medal size={30} strokeWidth={1.8} /></div>

            {step !== 'done' && step !== 'email' && (
              <div className="np-fp2-progress" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={stepNo + 1} aria-label={`Step ${stepNo + 1} of 3`}>
                {['Email', 'Verify', 'Reset'].map((l, i) => (
                  <div key={l} className={i < stepNo ? 'is-done' : i === stepNo ? 'is-on' : ''}><i /><span>{l}</span></div>
                ))}
              </div>
            )}

            <div className={`np-fp2-step ${dir}`} key={step}>
              {/* ─ 1. Email ─ */}
              {step === 'email' && (
                <>
                  <h1 className="np-fp2-h1">Forgot Your <em>Password?</em></h1>
                  <span className="np-fp2-bar" aria-hidden="true" />
                  <p className="np-fp2-lead">Enter your email address and we'll send you a <b>4-digit verification code</b> to reset your password.</p>
                  <Lotus />
                  <form onSubmit={e => { e.preventDefault(); sendCode(); }} noValidate>
                    <label htmlFor="fp-email" className="np-fp2-label">Email address</label>
                    <div className={`np-fp2-field${error ? ' has-error' : ''}`} key={`e-${shake}`}>
                      <Mail size={20} aria-hidden="true" />
                      <input id="fp-email" type="email" inputMode="email" autoComplete="email" autoFocus placeholder="you@example.com"
                        value={email} onChange={e => { setEmail(e.target.value); if (error) setError(''); }}
                        aria-invalid={!!error} aria-describedby={error ? 'fp-err' : undefined} />
                    </div>
                    {error && <p id="fp-err" role="alert" className="np-fp2-error">{error}</p>}
                    <button type="submit" className="np-fp2-btn" disabled={loading}>
                      {loading ? <><Spinner /> Sending…</> : <>Send Reset Code <ArrowRight size={18} /></>}
                    </button>
                  </form>
                  {backToLogin}
                </>
              )}

              {/* ─ 2. 4-digit code ─ */}
              {step === 'code' && (
                <>
                  <h1 className="np-fp2-h1">Enter Your <em>Code</em></h1>
                  <span className="np-fp2-bar" aria-hidden="true" />
                  <p className="np-fp2-lead">If an account exists for <b className="np-fp2-email">{email}</b> we've sent a 4-digit code to it. Check your spam folder too.</p>
                  <form onSubmit={e => { e.preventDefault(); verify(); }} noValidate>
                    <div className={`np-fp2-otpwrap${error ? ' has-error' : ''}`} key={`o-${shake}`}>
                      <InputOTP maxLength={CODE_LEN} pattern={REGEXP_ONLY_DIGITS} value={code} autoFocus
                        inputMode="numeric" autoComplete="one-time-code" aria-label="4-digit verification code"
                        onChange={v => { setCode(v); if (error) setError(''); }}
                        onComplete={(v: string) => verify(v)}
                        containerClassName="justify-center">
                        <InputOTPGroup className="np-fp2-otp">
                          {Array.from({ length: CODE_LEN }, (_, i) => <InputOTPSlot key={i} index={i} className="np-fp2-slot" />)}
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                    {error && <p role="alert" className="np-fp2-error text-center">{error}</p>}
                    <p className={`np-fp2-timer${expiresIn === 0 ? ' is-out' : ''}`} aria-live="polite">
                      {expiresIn > 0 ? <>Code expires in <b>{mmss(expiresIn)}</b></> : 'This code has expired. Request a new one.'}
                    </p>
                    <button type="submit" className="np-fp2-btn" disabled={loading || code.length !== CODE_LEN}>
                      {loading ? <><Spinner /> Verifying…</> : <>Verify Code <ShieldCheck size={18} /></>}
                    </button>
                    <div className="np-fp2-row">
                      <button type="button" className="np-fp2-text" onClick={() => { setCode(''); go('email'); }}><ArrowLeft size={14} /> Change email</button>
                      {resendIn > 0
                        ? <span className="np-fp2-muted">Resend in {resendIn}s</span>
                        : <button type="button" className="np-fp2-text" onClick={() => sendCode(true)} disabled={loading}><RotateCcw size={14} /> Resend code</button>}
                    </div>
                  </form>
                  {backToLogin}
                </>
              )}

              {/* ─ 3. New password ─ */}
              {step === 'password' && (
                <>
                  <h1 className="np-fp2-h1">Create a New <em>Password</em></h1>
                  <span className="np-fp2-bar" aria-hidden="true" />
                  <p className="np-fp2-lead">Choose a password you haven't used before.</p>
                  <form onSubmit={e => { e.preventDefault(); savePassword(); }} noValidate>
                    <label htmlFor="fp-pwd" className="np-fp2-label">New password</label>
                    <div className="np-fp2-field">
                      <Lock size={20} aria-hidden="true" />
                      <input id="fp-pwd" type={show ? 'text' : 'password'} autoComplete="new-password" autoFocus placeholder="New password"
                        value={pwd} onChange={e => { setPwd(e.target.value); if (error) setError(''); }} />
                      <button type="button" className="np-fp2-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide passwords' : 'Show passwords'}>
                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    <div className="np-fp2-meter" aria-hidden={!pwd}>
                      <div><i style={{ width: `${pwd ? Math.max(st.s, 0.5) * 25 : 0}%`, background: st.color }} /></div>
                      <span style={{ color: pwd ? st.color : undefined }}>{pwd ? st.label : ' '}</span>
                    </div>
                    <label htmlFor="fp-pwd2" className="np-fp2-label">Confirm password</label>
                    <div className={`np-fp2-field${error ? ' has-error' : ''}`} key={`p-${shake}`}>
                      <Lock size={20} aria-hidden="true" />
                      <input id="fp-pwd2" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Confirm new password"
                        value={pwd2} onChange={e => { setPwd2(e.target.value); if (error) setError(''); }} />
                    </div>
                    <ul className="np-fp2-rules">
                      {rules.map(r => <li key={r.text} className={r.ok ? 'is-ok' : ''}><Check size={12} strokeWidth={3} aria-hidden="true" />{r.text}</li>)}
                    </ul>
                    {error && <p role="alert" className="np-fp2-error">{error}</p>}
                    <button type="submit" className="np-fp2-btn" disabled={loading}>
                      {loading ? <><Spinner /> Saving…</> : <>Reset Password <KeyRound size={18} /></>}
                    </button>
                  </form>
                </>
              )}

              {/* ─ 4. Done ─ */}
              {step === 'done' && (
                <div className="text-center">
                  <h1 className="np-fp2-h1">Password <em>Updated</em></h1>
                  <span className="np-fp2-bar" aria-hidden="true" />
                  <p className="np-fp2-lead">Your password has been changed. We've also sent a confirmation to your email.</p>
                  <Lotus />
                  <button type="button" className="np-fp2-btn" onClick={() => navigate(`/login?email=${encodeURIComponent(email)}`)}>
                    Continue to Login <ArrowRight size={18} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer hideCta />
    </div>
  );
};

export default ForgotPassword;
