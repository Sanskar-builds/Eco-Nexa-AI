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
  Play,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { ROLE_LIST, getRoleConfig, isAdminRole } from '../lib/roles.js';
import { FormField } from '../components/ui/EmptyState.jsx';
import { Input } from '../components/ui/input.jsx';
import { GlassActionButton, GlassButton } from '../components/liquid-glass.jsx';
import { CampusIllustration } from './WelcomePage.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_DESCRIPTIONS = {
  main_admin: 'Full Campus Control',
  electricity_admin: 'Energy Management',
  water_admin: 'Water Resources',
  waste_admin: 'Waste Management',
};

export function LoginPage() {
  const { login, loginWithGoogle, demoLoginAsRole, loading, isDemoAuth } = useAuth();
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
  const selectedRoleConfig = getRoleConfig(selectedRole);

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
      return false;
    }
    if (!validateForm()) return false;

    try {
      const signedIn = await login({ email: email.trim(), password });
      if (!isAdminRole(signedIn.role)) {
        throw new Error('This account does not have administrator access. Contact your campus administrator.');
      }
      const actualRole = getRoleConfig(signedIn.role);
      pushToast('Welcome back', `Signed in as ${actualRole.label} (${signedIn.name}).`, 'success');
      navigate(actualRole.defaultRoute, { replace: true });
      return true;
    } catch (error) {
      setAuthError(error.message || 'Sign-in failed. Check your credentials and try again.');
      return false;
    }
  }

  async function handleJudgeDemo() {
    setAuthError('');
    try {
      const demoUser = await demoLoginAsRole(selectedRole);
      const demoRole = getRoleConfig(demoUser.role);
      pushToast('Judge Demo Ready', `Opened the ${demoRole.label} demo workspace.`, 'info');
      navigate(demoRole.defaultRoute, { replace: true });
    } catch (error) {
      setAuthError(error.message || 'Could not open the demo workspace.');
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
  const [tokenClient, setTokenClient] = useState(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (!googleClientId || typeof window === 'undefined') return;

    const initGis = () => {
      if (window.google?.accounts?.oauth2) {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: 'email profile openid',
          error_callback: () => {
            setGoogleModalOpen(true);
          },
          callback: async (tokenResponse) => {
            if (!tokenResponse?.access_token) return;
            setAuthError('');
            try {
              const signedIn = await loginWithGoogle({ access_token: tokenResponse.access_token });
              const actualRole = getRoleConfig(signedIn.role);
              setGoogleModalOpen(false);
              pushToast('Google Sign-In', `Matched ${actualRole.label} (${signedIn.email}).`, 'success');
              navigate(actualRole.defaultRoute, { replace: true });
            } catch (error) {
              setAuthError(error.message || 'Google account not registered in database.');
            }
          },
        });
        setTokenClient(client);
      }
    };

    if (window.google?.accounts?.oauth2) {
      initGis();
      return;
    }

    if (document.getElementById('google-gsi-script')) return;
    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGis;
    document.body.appendChild(script);
  }, [googleClientId, loginWithGoogle, navigate, pushToast]);

  function openGoogleSignIn() {
    setGoogleEmail('');
    setGoogleError('');
    setAuthError('');
    if (tokenClient) {
      tokenClient.requestAccessToken({ prompt: 'select_account' });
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
    <main className="login-luxury relative isolate flex min-h-screen w-full flex-col overflow-x-clip px-4 py-6 sm:px-8 sm:py-8">
      <div className="login-campus-art opacity-55" aria-hidden="true" />
      <CampusIllustration />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080A0A]/80 via-[#080A0A]/85 to-[#080A0A]/95"
        aria-hidden="true"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <Link to="/welcome" className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 rounded-xl">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 shadow-[0_0_28px_rgba(212,175,55,.16)]">
            <Leaf className="h-5 w-5 text-[#F2DFA8]" strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold tracking-[.22em] text-[#F2DFA8]">ECONEXA</span>
            <span className="text-[10px] uppercase tracking-[.25em] text-white/55">Campus intelligence</span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/welcome"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/25 bg-black/35 px-3.5 py-2 text-xs font-medium text-[#F2DFA8]/85 backdrop-blur-md transition-colors hover:border-[#D4AF37]/65 hover:text-[#FFF7DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Welcome</span>
          </Link>
          <Link
            to="/"
            className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3.5 py-2 text-xs font-medium text-white/65 backdrop-blur-md transition-colors hover:border-[#D4AF37]/45 hover:text-[#F2DFA8] sm:inline-flex"
          >
            <span>Campus</span>
          </Link>
        </div>
      </header>

      {/* Dedicated ADMIN PORTAL Login Page Content */}
      <section
        id="admin-portal"
        className="relative z-10 mx-auto flex w-full max-w-[600px] flex-1 flex-col justify-center py-8 sm:py-10"
      >
        {/* Elegant Gold Uppercase ADMIN PORTAL Heading */}
        <div className="mb-6 flex items-center justify-center gap-3 sm:mb-7 sm:gap-5">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D4AF37]/45 to-[#D4AF37]/80" aria-hidden="true" />
          <h1 className="login-gold-heading text-center text-2xl font-semibold uppercase tracking-[0.28em] sm:text-3xl sm:tracking-[0.34em]">
            DASHBOARD
          </h1>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D4AF37]/45 to-[#D4AF37]/80" aria-hidden="true" />
        </div>

        <div className="login-card rounded-[26px] border p-5 shadow-[0_24px_90px_rgba(0,0,0,.6),0_0_40px_rgba(212,175,55,.06)] sm:p-7 lg:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#D4AF37]/20 to-[#F2DFA8]/5 text-[#F2DFA8] shadow-[0_0_28px_rgba(212,175,55,.12)]">
              <ShieldCheck className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white sm:text-[24px]">
                {authView === 'signin' ? 'Welcome Back' : 'Admin account access'}
              </h2>
              <p className="mt-0.5 text-xs text-white/55">
                {authView === 'signin'
                  ? 'Login to your Admin Account'
                  : 'Create an account with help from your campus administrator.'}
              </p>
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
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${authView === 'signin' ? 'bg-[#D4AF37] text-[#111414] shadow-sm' : 'text-white/50 hover:text-white/80'}`}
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
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${authView === 'signup' ? 'bg-[#D4AF37] text-[#111414] shadow-sm' : 'text-white/50 hover:text-white/80'}`}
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
              <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-white/55">
                Self-service admin registration is not enabled. Contact your campus administrator to receive an account with the right workspace permissions.
              </p>
              <button type="button" onClick={() => setAuthView('signin')} className="mt-4 text-xs font-semibold text-[#F2DFA8] underline-offset-4 hover:underline">
                Return to Sign In
              </button>
            </div>
          ) : (
            <div role="tabpanel">
              <div className="mb-5 rounded-xl border border-[#D4AF37]/15 bg-black/20 px-3.5 py-3 text-[11px] leading-5 text-white/60">
                <span className="font-semibold text-[#F2DFA8]">Secure sign-in.</span> Your authenticated backend role determines your access and dashboard.
              </div>

              <fieldset className="mb-5 border-0 p-0">
                <legend id="role-selection-label" className="mb-2.5 text-[10px] font-semibold uppercase tracking-[.2em] text-white/50">
                  Choose workspace
                </legend>
                <div role="radiogroup" aria-labelledby="role-selection-label" className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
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
                        <span className={`mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-xl border ${selected ? 'border-[#D4AF37]/45 bg-[#D4AF37]/12 text-[#F2DFA8]' : 'border-white/10 bg-black/20 text-white/55'}`}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="block pr-5 text-xs font-semibold text-white sm:text-[13px]">{role.label}</span>
                        <span className="mt-1 block text-[10px] leading-4 text-white/50">{ROLE_DESCRIPTIONS[role.id]}</span>
                        {selected && (
                          <span className="absolute right-2.5 top-2.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#D4AF37] text-[#111414]" aria-hidden="true">
                            <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
                <p className="mt-2 text-[10px] leading-4 text-white/40">Workspace selection is a preference. Backend permissions always take priority.</p>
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
                      className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/5 hover:text-[#F2DFA8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/50"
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
                    className="text-[11px] font-medium text-[#F2DFA8]/85 underline-offset-4 transition-colors hover:text-[#F2DFA8] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                {resetHelpOpen && (
                  <p role="status" className="rounded-xl border border-[#D4AF37]/15 bg-[#D4AF37]/5 px-3 py-2.5 text-[11px] leading-5 text-white/60">
                    Password recovery is not configured for this backend. Please contact your campus administrator.
                  </p>
                )}

                <GlassActionButton
                  type="button"
                  disabled={loading}
                  onAction={handleSubmit}
                  pendingLabel="Signing in securely"
                  successLabel="Signed in"
                  errorLabel="Sign-in failed · Retry"
                  sweep={{ from: 'center' }}
                  icon={!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  className="mt-1 h-12 w-full justify-center rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F2DFA8] text-[13px] font-bold tracking-wide text-[#111414] shadow-[0_0_24px_rgba(212,175,55,.18)] hover:brightness-105"
                >Login</GlassActionButton>
              </form>

              <div className="mt-4">
                <div className="mb-3 flex items-center gap-3 text-[9px] uppercase tracking-[.2em] text-white/30">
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
                  {loading ? 'Connecting Google…' : 'Continue with Google'}
                  <span className="ml-auto rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[8px] uppercase tracking-wider text-emerald-200">Ready</span>
                </GlassButton>
                <p className="mt-2 text-center text-[10px] text-white/45">
                  Fetches your Google email &amp; opens your matching campus section
                </p>
              </div>

              <div className="mt-4 rounded-2xl border border-[#D4AF37]/14 bg-[#D4AF37]/[.035] p-3.5">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#F2DFA8]/85">For judges · Demo preview</span>
                  <span className="rounded-full border border-[#D4AF37]/20 px-2 py-0.5 text-[9px] text-white/50">{selectedRoleConfig.label}</span>
                </div>
                <p className="mb-3 text-[10px] leading-4 text-white/45">Opens this sample workspace without using backend credentials.</p>
                <GlassButton
                  type="button"
                  disabled={loading}
                  onClick={handleJudgeDemo}
                  icon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  iconPosition="start"
                  className="h-10 w-full justify-center text-xs font-semibold"
                >
                  {loading ? 'Opening demo…' : `Explore ${selectedRoleConfig.shortLabel} Demo`}
                </GlassButton>
              </div>

              <div className="mt-5 flex items-center justify-center gap-2 border-t border-white/[.07] pt-4 text-[10px] text-white/40">
                <LockKeyhole className="h-3.5 w-3.5 text-[#D4AF37]/75" aria-hidden="true" />
                <span>Protected by Eco-Nexa AI access control</span>
              </div>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-[11px] tracking-[.14em] text-white/40">
          Building a Greener Tomorrow.
        </p>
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
