import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Leaf,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { ROLE_LIST, getRoleConfig, isAdminRole } from '../lib/roles.js';
import { FormField } from '../components/ui/EmptyState.jsx';
import { Input } from '../components/ui/input.jsx';
import { ShimmerButton } from '../components/effects/ShimmerButton.jsx';
import { GlassButton } from '../components/liquid-glass.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_DESCRIPTIONS = {
  main_admin: 'Full Campus Control',
  electricity_admin: 'Energy Management',
  water_admin: 'Water Resources',
  waste_admin: 'Waste Management',
};

function CampusIllustration() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1100 900" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="campus-sky" x1="550" y1="210" x2="550" y2="850" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D4AF37" stopOpacity=".09" />
          <stop offset=".55" stopColor="#D4AF37" stopOpacity=".025" />
          <stop offset="1" stopColor="#080A0A" stopOpacity=".7" />
        </linearGradient>
        <linearGradient id="campus-glass" x1="500" y1="240" x2="800" y2="680" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2DFA8" stopOpacity=".28" />
          <stop offset="1" stopColor="#D4AF37" stopOpacity=".035" />
        </linearGradient>
        <linearGradient id="campus-walk" x1="560" y1="600" x2="570" y2="900" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2DFA8" stopOpacity=".2" />
          <stop offset="1" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>
        <filter id="campus-glow" x="300" y="140" width="650" height="550" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="38" />
        </filter>
      </defs>
      <rect width="1100" height="900" fill="url(#campus-sky)" />
      <ellipse cx="620" cy="434" rx="235" ry="135" fill="#D4AF37" fillOpacity=".11" filter="url(#campus-glow)" />
      <path d="M0 610C179 577 312 590 465 608c177 22 375 25 635-31v323H0V610Z" fill="#0A0D0C" fillOpacity=".8" />
      <path d="m400 630 166-184 164 184 92 270H306l94-270Z" fill="#111615" stroke="#D4AF37" strokeOpacity=".28" />
      <path d="m397 631 169-188 167 188" stroke="#F2DFA8" strokeOpacity=".32" strokeWidth="2" />
      <path d="M467 609V488h199v121" fill="url(#campus-glass)" stroke="#D4AF37" strokeOpacity=".3" />
      <path d="M566 488v122m-99-61h199" stroke="#F2DFA8" strokeOpacity=".24" />
      <path d="M326 631h480v30H326z" fill="#D4AF37" fillOpacity=".07" />
      <path d="M352 670h428v155H352z" fill="#0B0F0E" stroke="#D4AF37" strokeOpacity=".23" />
      <path d="M374 692h52v77h-52zm82 0h52v77h-52zm82 0h52v77h-52zm82 0h52v77h-52zm82 0h52v77h-52z" fill="#F2DFA8" fillOpacity=".13" stroke="#D4AF37" strokeOpacity=".18" />
      <path d="M522 825v-77h88v77" fill="#D4AF37" fillOpacity=".08" stroke="#D4AF37" strokeOpacity=".26" />
      <path d="m352 551 67-24 40 20m173-41 78-27 99 27" stroke="#D4AF37" strokeOpacity=".2" strokeWidth="2" />
      <path d="m450 877 116-195 116 195" fill="url(#campus-walk)" />
      <g stroke="#D4AF37" strokeOpacity=".2">
        <path d="M205 835V653m0 42-34-24m34 53 34-28m654 139V623m0 44-31-20m31 57 33-24" strokeWidth="3" />
        <path d="M143 836v-90m0 22-24-17m24 39 27-17m705 63v-95m0 24-24-18m24 41 26-18" strokeWidth="2" />
      </g>
      <g fill="#F2DFA8">
        <circle cx="181" cy="294" r="1.8" fillOpacity=".6" /><circle cx="323" cy="192" r="1.4" fillOpacity=".8" />
        <circle cx="769" cy="243" r="1.6" fillOpacity=".55" /><circle cx="904" cy="384" r="1.4" fillOpacity=".75" />
        <circle cx="269" cy="465" r="1.2" fillOpacity=".55" /><circle cx="832" cy="123" r="1.8" fillOpacity=".7" />
        <circle cx="671" cy="340" r="1.1" fillOpacity=".7" /><circle cx="112" cy="398" r="1.2" fillOpacity=".5" />
      </g>
      <path d="M84 782c170-80 355-104 561-73 149 22 264 10 379-29" stroke="#D4AF37" strokeOpacity=".1" />
    </svg>
  );
}

export function LoginPage() {
  const { login, loginWithGoogle, loading, isDemoAuth } = useAuth();
  const { pushToast } = useCampus();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(ROLE_LIST[0].id);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [resetHelpOpen, setResetHelpOpen] = useState(false);
  const [authView, setAuthView] = useState('signin');

  function validateForm() {
    const errors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) errors.email = 'Enter your email address.';
    else if (!EMAIL_RE.test(trimmedEmail)) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';
    else if (password.length < 6) errors.password = 'Password must be at least 6 characters.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setAuthError('');
    if (isDemoAuth) {
      setAuthError('Admin sign-in requires the backend authentication mode. Set VITE_AUTH_MODE=api and reload the app.');
      return;
    }
    if (!validateForm()) return;

    try {
      const signedIn = await login({ email: email.trim(), password });
      if (!isAdminRole(signedIn.role)) {
        throw new Error('This account does not have administrator access. Contact your campus administrator.');
      }
      const actualRole = getRoleConfig(signedIn.role);
      pushToast('Welcome back', `Signed in as ${actualRole.label} (${signedIn.name}).`, 'success');
      navigate(actualRole.defaultRoute, { replace: true });
    } catch (error) {
      setAuthError(error.message || 'Sign-in failed. Check your credentials and try again.');
    }
  }

  function selectRole(roleId) {
    setSelectedRole(roleId);
    setAuthError('');
  }

  function handleAuthTabKey(event) {
    const nextView = event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? 'signup'
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? 'signin'
        : null;
    if (!nextView) return;
    event.preventDefault();
    setAuthView(nextView);
    event.currentTarget.parentElement?.querySelector(`[data-auth-tab="${nextView}"]`)?.focus();
  }

  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleError, setGoogleError] = useState('');
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (!googleClientId || typeof window === 'undefined') return;
    if (document.getElementById('google-gsi-script')) return;
    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      window.google?.accounts?.id?.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response?.credential) return;
          setAuthError('');
          try {
            const signedIn = await loginWithGoogle({ credential: response.credential });
            const actualRole = getRoleConfig(signedIn.role);
            setGoogleModalOpen(false);
            pushToast('Google Sign-In', `Matched ${actualRole.label} (${signedIn.email}).`, 'success');
            navigate(actualRole.defaultRoute, { replace: true });
          } catch (error) {
            setAuthError(error.message || 'Google account not registered in database.');
          }
        },
      });
    };
    document.body.appendChild(script);
  }, [googleClientId, loginWithGoogle, navigate, pushToast]);

  function openGoogleSignIn() {
    setGoogleEmail('');
    setGoogleError('');
    if (googleClientId && window.google?.accounts?.id) {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          setGoogleModalOpen(true);
        }
      });
      return;
    }
    setGoogleModalOpen(true);
  }

  async function handleGoogleSubmit(chosenEmail) {
    const targetEmail = (chosenEmail ?? googleEmail).trim();
    if (!targetEmail) {
      setGoogleError('Please enter your registered Google email.');
      return;
    }
    setGoogleError('');
    try {
      const signedIn = await loginWithGoogle({ email: targetEmail });
      const actualRole = getRoleConfig(signedIn.role);
      setGoogleModalOpen(false);
      pushToast('Google Sign-In', `Matched ${actualRole.label} (${signedIn.name}).`, 'success');
      navigate(actualRole.defaultRoute, { replace: true });
    } catch (error) {
      setGoogleError(error.message || 'No matching section found for this email.');
    }
  }

  return (
    <main className="login-luxury min-h-screen grid grid-cols-1 lg:grid-cols-[1.04fr_.96fr]">
      <section className="relative isolate flex min-h-[260px] flex-col justify-between overflow-hidden border-b border-[#D4AF37]/15 px-6 py-7 sm:min-h-[320px] sm:px-10 lg:min-h-screen lg:border-b-0 lg:border-r lg:px-12 xl:px-16 xl:py-10">
        <div className="login-campus-art" aria-hidden="true" />
        <CampusIllustration />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#080A0A]/30 via-transparent to-[#080A0A]/70" aria-hidden="true" />

        <header className="relative z-10 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 shadow-[0_0_34px_rgba(212,175,55,.12)]">
            <Leaf className="h-5 w-5 text-[#F2DFA8]" strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold tracking-[.22em] text-[#F2DFA8]">ECONEXA</span>
            <span className="text-[10px] uppercase tracking-[.25em] text-white/50">Campus intelligence</span>
          </span>
        </header>

        <div className="relative z-10 max-w-xl py-10 lg:py-16">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/25 bg-black/20 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[.2em] text-[#F2DFA8]/80 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,.6)]" />
            Intelligent campus operations
          </span>
          <h1 className="text-4xl font-semibold tracking-[-.04em] text-white sm:text-5xl xl:text-6xl">
            EcoCampus <span className="font-light text-[#D4AF37]">AI</span>
          </h1>
          <p className="mt-4 text-lg font-light tracking-wide text-[#F2DFA8] sm:text-xl">
            Smart Campus. Sustainable Future.
          </p>
          <p className="mt-5 max-w-md text-sm leading-7 text-white/60">
            A considered view of campus energy, water and waste — helping every team make the next decision count.
          </p>
          <div className="mt-8 hidden items-center gap-5 border-t border-white/10 pt-6 sm:flex">
            <div className="flex -space-x-2">
              {ROLE_LIST.map((role) => {
                const Icon = role.icon;
                return (
                  <span key={role.id} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#111414]/90 text-[#F2DFA8]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                );
              })}
            </div>
            <p className="text-xs leading-5 text-white/45">One coordinated system.<br />Four dedicated admin workspaces.</p>
          </div>
        </div>

        <p className="relative z-10 mt-auto border-t border-white/10 pt-5 text-[11px] tracking-[.12em] text-white/45">
          Building a Greener Tomorrow.
        </p>
      </section>

      <section className="flex min-h-[calc(100vh-260px)] items-center justify-center px-4 py-8 sm:px-8 lg:min-h-screen lg:px-10 xl:px-16">
        <div className="w-full max-w-[560px]">
          <Link to="/" className="mb-5 inline-flex items-center gap-2 text-xs font-medium text-white/45 transition-colors hover:text-[#F2DFA8]">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to campus
          </Link>

          <div className="login-card rounded-[26px] border p-5 shadow-[0_24px_90px_rgba(0,0,0,.5)] sm:p-7 lg:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#D4AF37]/20 to-[#F2DFA8]/5 text-[#F2DFA8] shadow-[0_0_28px_rgba(212,175,55,.1)]">
                <ShieldCheck className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#D4AF37]">Admin portal</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{authView === 'signin' ? 'Welcome Back' : 'Admin account access'}</h2>
                <p className="mt-1 text-xs text-white/50">{authView === 'signin' ? 'Login to your Admin Account' : 'Create an account with help from your campus administrator.'}</p>
              </div>
            </div>

            <div role="tablist" aria-label="Account access" className="mb-5 grid grid-cols-2 rounded-xl border border-[#D4AF37]/15 bg-black/25 p-1">
              <button
                type="button"
                role="tab"
                data-auth-tab="signin"
                tabIndex={authView === 'signin' ? 0 : -1}
                aria-selected={authView === 'signin'}
                onKeyDown={handleAuthTabKey}
                onClick={() => setAuthView('signin')}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${authView === 'signin' ? 'bg-[#D4AF37] text-[#111414] shadow-sm' : 'text-white/45 hover:text-white/75'}`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                data-auth-tab="signup"
                tabIndex={authView === 'signup' ? 0 : -1}
                aria-selected={authView === 'signup'}
                onKeyDown={handleAuthTabKey}
                onClick={() => setAuthView('signup')}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${authView === 'signup' ? 'bg-[#D4AF37] text-[#111414] shadow-sm' : 'text-white/45 hover:text-white/75'}`}
              >
                Sign Up
              </button>
            </div>

            {authView === 'signup' ? (
              <div role="tabpanel" className="rounded-2xl border border-[#D4AF37]/18 bg-black/20 px-4 py-5 text-center">
                <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D4AF37]/25 bg-[#D4AF37]/8 text-[#F2DFA8]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-semibold text-white">Admin accounts are provisioned by your campus</h3>
                <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-white/50">
                  Self-service admin registration is not enabled. Contact your campus administrator to receive an account with the right workspace permissions.
                </p>
                <button type="button" onClick={() => setAuthView('signin')} className="mt-4 text-xs font-semibold text-[#F2DFA8] underline-offset-4 hover:underline">
                  Return to Sign In
                </button>
              </div>
            ) : (
              <div role="tabpanel">
            <div className="mb-5 rounded-xl border border-[#D4AF37]/15 bg-black/20 px-3.5 py-3 text-[11px] leading-5 text-white/55">
              <span className="font-semibold text-[#F2DFA8]">Secure sign-in.</span> Your authenticated backend role determines your access and dashboard.
            </div>

            <fieldset className="mb-5 border-0 p-0">
              <legend id="role-selection-label" className="mb-2.5 text-[10px] font-semibold uppercase tracking-[.2em] text-white/45">Choose workspace</legend>
              <div role="radiogroup" aria-labelledby="role-selection-label" className="grid grid-cols-2 gap-2.5">
                {ROLE_LIST.map((role) => {
                  const Icon = role.icon;
                  const selected = selectedRole === role.id;
                  return (
                    <label key={role.id} className="login-role-card relative cursor-pointer rounded-2xl p-3 text-left sm:min-h-[102px] sm:p-3.5">
                      <input
                        className="sr-only"
                        type="radio"
                        name="admin-workspace"
                        value={role.id}
                        checked={selected}
                        onChange={() => selectRole(role.id)}
                      />
                      <span className={`mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-xl border ${selected ? 'border-[#D4AF37]/45 bg-[#D4AF37]/12 text-[#F2DFA8]' : 'border-white/10 bg-black/20 text-white/50'}`}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="block pr-5 text-xs font-semibold text-white sm:text-[13px]">{role.label}</span>
                      <span className="mt-1 block text-[10px] leading-4 text-white/45">{ROLE_DESCRIPTIONS[role.id]}</span>
                      {selected && (
                        <span className="absolute right-2.5 top-2.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#D4AF37] text-[#111414]" aria-hidden="true">
                          <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
              <p className="mt-2 text-[10px] leading-4 text-white/35">Workspace selection is a preference. Backend permissions always take priority.</p>
            </fieldset>

            {authError && (
              <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-300/20 bg-rose-400/5 px-3.5 py-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormField label="Email Address" htmlFor="login-email" required>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  placeholder="name@ecocampus.edu"
                  value={email}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    if (authError) setAuthError('');
                  }}
                  className={`h-11 rounded-xl px-3.5 ${fieldErrors.email ? 'border-rose-300/60 focus-visible:ring-rose-300/20' : ''}`}
                />
                {fieldErrors.email && <p id="login-email-error" role="alert" className="mt-1.5 text-[11px] text-rose-200">{fieldErrors.email}</p>}
              </FormField>

              <FormField label="Password" htmlFor="login-password" required>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      if (authError) setAuthError('');
                    }}
                    className={`h-11 rounded-xl px-3.5 pr-12 ${fieldErrors.password ? 'border-rose-300/60 focus-visible:ring-rose-300/20' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/5 hover:text-[#F2DFA8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/50"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
                {fieldErrors.password && <p id="login-password-error" role="alert" className="mt-1.5 text-[11px] text-rose-200">{fieldErrors.password}</p>}
              </FormField>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setResetHelpOpen((open) => !open)}
                  aria-expanded={resetHelpOpen}
                  className="text-[11px] font-medium text-[#F2DFA8]/80 underline-offset-4 transition-colors hover:text-[#F2DFA8] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              {resetHelpOpen && (
                <p role="status" className="rounded-xl border border-[#D4AF37]/15 bg-[#D4AF37]/5 px-3 py-2.5 text-[11px] leading-5 text-white/55">
                  Password recovery is not configured for this backend. Please contact your campus administrator.
                </p>
              )}

              <ShimmerButton variant="forest" type="submit" disabled={loading} className="mt-1 h-12 w-full justify-center rounded-xl text-[13px] font-bold tracking-wide">
                {loading ? 'Signing in securely…' : 'Login'}
                {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </ShimmerButton>
            </form>

            <div className="mt-4">
              <div className="mb-3 flex items-center gap-3 text-[9px] uppercase tracking-[.2em] text-white/25">
                <span className="h-px flex-1 bg-white/[.07]" />
                Or continue with
                <span className="h-px flex-1 bg-white/[.07]" />
              </div>
              <GlassButton
                type="button"
                onClick={openGoogleSignIn}
                disabled={loading}
                className="h-11 w-full justify-center text-xs hover:border-emerald-400/40"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-white/10 text-[11px] font-bold text-white" aria-hidden="true">G</span>
                Continue with Google
                <span className="ml-auto rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[8px] uppercase tracking-wider text-emerald-200">Ready</span>
              </GlassButton>
              <p className="mt-2 text-center text-[10px] text-white/45">
                Enter your email to auto-match your assigned campus section
              </p>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 border-t border-white/[.07] pt-4 text-[10px] text-white/35">
              <LockKeyhole className="h-3.5 w-3.5 text-[#D4AF37]/70" aria-hidden="true" />
              <span>Protected by EcoCampus access control</span>
            </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {googleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setGoogleModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0F241B] p-6 text-white shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-extrabold text-[#1B4332]">G</span>
                <div>
                  <h3 className="text-sm font-bold text-white">Sign in with Google Email</h3>
                  <p className="text-[11px] text-white/55">Checks database &amp; opens your matching section</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGoogleModalOpen(false)}
                className="rounded-lg px-2 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleGoogleSubmit();
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-[11px] font-semibold text-white/75 mb-1.5">
                  Your Registered Google Email
                </label>
                <input
                  type="email"
                  autoFocus
                  required
                  value={googleEmail}
                  onChange={(e) => {
                    setGoogleEmail(e.target.value);
                    setGoogleError('');
                  }}
                  placeholder="e.g. electricity.admin@econexa.edu"
                  className="w-full rounded-xl border border-white/15 bg-white/[.07] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:border-emerald-400/60 focus:outline-none"
                />
              </div>

              {googleError && (
                <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  {googleError}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white transition-colors disabled:opacity-50"
              >
                {loading ? 'Checking database…' : 'Verify & Login'}
              </button>
            </form>

            <div className="border-t border-white/10 pt-3">
              <p className="text-[10px] uppercase tracking-wider text-white/45 mb-2">
                Registered Section Accounts (Quick Select)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {[
                  { email: 'main.admin@econexa.edu', label: 'Main Admin (/)' },
                  { email: 'electricity.admin@econexa.edu', label: 'Electricity (/electricity)' },
                  { email: 'water.admin@econexa.edu', label: 'Water (/water)' },
                  { email: 'waste.admin@econexa.edu', label: 'Waste (/waste)' },
                ].map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => handleGoogleSubmit(acc.email)}
                    className="rounded-lg border border-white/10 bg-white/[.04] hover:bg-emerald-500/15 hover:border-emerald-400/30 px-2.5 py-1.5 text-left transition-colors"
                  >
                    <p className="text-[11px] font-semibold text-white truncate">{acc.label}</p>
                    <p className="text-[10px] text-white/50 truncate">{acc.email}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
