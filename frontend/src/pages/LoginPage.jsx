import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  LockKeyhole,
  Moon,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useCurtainReveal } from '../context/CurtainRevealContext.jsx';
import { ROLE_LIST, getRoleConfig, isAdminRole } from '../lib/roles.js';
import { FormField } from '../components/ui/EmptyState.jsx';
import { Input } from '../components/ui/input.jsx';
import { GlassActionButton, GlassButton } from '../components/liquid-glass.jsx';
import { RoleSelectionGrid } from '../components/login/RoleSelectionGrid.jsx';
import { CampusIllustration } from './WelcomePage.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login, loginWithGoogle, demoLoginAsRole, loading, isDemoAuth } = useAuth();
  const { pushToast } = useCampus();
  const { theme, applyTheme } = useTheme();
  const { enterWithCurtain } = useCurtainReveal();
  const reducedMotion = useReducedMotion();
  const navigate = useNavigate();

  const noir = theme !== 'pulse';

  const [selectedRole, setSelectedRole] = useState(ROLE_LIST[0].id);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [resetHelpOpen, setResetHelpOpen] = useState(false);
  const [authView, setAuthView] = useState('signin');
  const selectedRoleConfig = getRoleConfig(selectedRole);
  const SelectedRoleIcon = selectedRoleConfig.icon;

  // Theme accent helpers
  const accent = noir ? '#D4AF37' : '#00E5FF';
  const accentSoft = noir ? '#F2DFA8' : '#9EF4FF';
  const accentEnd = noir ? '#F2DFA8' : '#00B8D4';
  const baseBg = noir ? '#070808' : '#05090D';
  const cardBg = noir ? 'rgba(13, 15, 15, 0.82)' : 'rgba(9, 20, 29, 0.82)';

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
    event?.preventDefault?.();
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
      enterWithCurtain(
        () => navigate(actualRole.defaultRoute, { replace: true }),
        { label: actualRole.label, subtitle: `Welcome, ${signedIn.name} · Entering dashboard…` }
      );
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
      enterWithCurtain(
        () => navigate(demoRole.defaultRoute, { replace: true }),
        { label: demoRole.label, subtitle: 'Opening workspace…' }
      );
    } catch (error) {
      setAuthError(error.message || 'Could not open the demo workspace.');
    }
  }

  function selectRole(roleId) {
    setSelectedRole(roleId);
    setAuthError('');
  }

  function handleAuthTabKey(event) {
    const nextView =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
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
              enterWithCurtain(
                () => navigate(actualRole.defaultRoute, { replace: true }),
                { label: actualRole.label, subtitle: 'Verified via Google · Entering dashboard…' }
              );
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
      enterWithCurtain(
        () => navigate(actualRole.defaultRoute, { replace: true }),
        { label: actualRole.label, subtitle: 'Verified via Google · Entering dashboard…' }
      );
    } catch (error) {
      setGoogleError(error.message || 'No matching section found for this email.');
    }
  }

  return (
    <main
      className="relative isolate flex min-h-screen w-full flex-col overflow-x-clip px-4 py-6 sm:px-8 sm:py-8 transition-colors duration-500 bg-transparent"
    >
      {/* Subtle translucent readability veil letting global AeroShards glow through */}
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
        style={{
          background: 'linear-gradient(to bottom, rgba(7,5,12,0.12), rgba(7,5,12,0.34))',
        }}
      />

      {/* Minimal Top Bar */}
      <header
        className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 overflow-hidden rounded-2xl px-4 py-3 sm:px-5"
        style={{
          background: noir
            ? 'linear-gradient(110deg, rgba(105, 82, 35, 0.22), rgba(190, 151, 65, 0.13), rgba(70, 53, 30, 0.20))'
            : 'linear-gradient(110deg, rgba(0, 96, 118, 0.24), rgba(0, 229, 255, 0.11), rgba(8, 36, 52, 0.22))',
          borderTop: noir
            ? '1px solid rgba(242, 223, 168, 0.10)'
            : '1px solid rgba(158, 244, 255, 0.12)',
          borderBottom: noir
            ? '1px solid rgba(218, 183, 105, 0.25)'
            : '1px solid rgba(0, 229, 255, 0.25)',
          borderLeft: noir
            ? '1px solid rgba(218, 183, 105, 0.12)'
            : '1px solid rgba(0, 229, 255, 0.12)',
          borderRight: noir
            ? '1px solid rgba(218, 183, 105, 0.12)'
            : '1px solid rgba(0, 229, 255, 0.12)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: noir
            ? '0 8px 28px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(242, 223, 168, 0.12)'
            : '0 8px 28px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(158, 244, 255, 0.14)',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px"
          style={{
            background: noir
              ? 'linear-gradient(90deg, transparent, rgba(242, 223, 168, 0.38), rgba(212, 175, 55, 0.24), transparent)'
              : 'linear-gradient(90deg, transparent, rgba(158, 244, 255, 0.38), rgba(0, 229, 255, 0.24), transparent)',
          }}
        />
        <Link
          to="/welcome"
          className="relative z-10 flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2"
          style={{ outlineColor: accent }}
        >
          <span
            className="flex h-10 w-10 items-center justify-center rounded-2xl border backdrop-blur-md"
            style={{
              borderColor: `${accent}66`,
              backgroundColor: `${accent}1A`,
              boxShadow: `0 0 28px ${accent}28`,
            }}
          >
            <Leaf className="h-5 w-5" style={{ color: accentSoft }} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-bold tracking-[0.2em]" style={{ color: accentSoft }}>
              ECO-NEXA AI
            </span>
            <span className="text-[10px] uppercase tracking-[0.24em] text-white/55">
              Campus intelligence
            </span>
          </span>
        </Link>

        <div className="relative z-10 flex items-center gap-2 sm:gap-2.5">
          {/* Quick Theme Switcher (Noir / Pulse) */}
          <button
            type="button"
            onClick={() => applyTheme(noir ? 'pulse' : 'noir')}
            aria-label={`Switch to ${noir ? 'Pulse Mode' : 'Noir Mode'}`}
            title={`Switch to ${noir ? 'Pulse Mode (Cyan)' : 'Noir Mode (Gold)'}`}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-all cursor-pointer hover:brightness-110"
            style={{
              borderColor: `${accent}50`,
              backgroundColor: `${accent}14`,
              color: accentSoft,
            }}
          >
            {noir ? (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{noir ? 'Noir Mode' : 'Pulse Mode'}</span>
          </button>

          <Link
            to="/welcome"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md transition-colors hover:border-white/35 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Welcome</span>
          </Link>
        </div>
      </header>

      {/* Main 2-Column 3D Login Dashboard */}
      <section
        id="login-dashboard"
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-7 sm:py-10"
      >
        {/* Heading Divider */}
        <div className="mb-7 flex flex-col items-center text-center gap-2">
          <div className="flex w-full max-w-xl items-center justify-center gap-4">
            <span
              className="h-px flex-1"
              style={{ background: `linear-gradient(90deg, transparent, ${accent}88)` }}
              aria-hidden="true"
            />
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em]"
              style={{
                borderColor: `${accent}45`,
                backgroundColor: `${accent}12`,
                color: accentSoft,
              }}
            >
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Secure Access
            </span>
            <span
              className="h-px flex-1"
              style={{ background: `linear-gradient(270deg, transparent, ${accent}88)` }}
              aria-hidden="true"
            />
          </div>
          <h1
            className="text-2xl font-extrabold tracking-tight sm:text-4xl"
            style={{
              backgroundImage: `linear-gradient(135deg, #FFFFFF 0%, ${accentSoft} 55%, ${accent} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Login Dashboard
          </h1>
          <p className="max-w-xl text-xs text-white/55 sm:text-sm">
            Choose your administrative workspace and authenticate securely with your campus credentials.
          </p>
        </div>

        {/* 2-Column Grid: 3D Role Cards (Left) + Common Glassmorphic Login Form (Right) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: 4 Interactive 3D Role Selection Cards */}
          <div className="lg:col-span-6 space-y-4">
            <RoleSelectionGrid
              selectedRole={selectedRole}
              onSelectRole={selectRole}
              noir={noir}
            />

            {/* Selected Workspace Summary Strip */}
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedRole}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="rounded-2xl border p-4 backdrop-blur-xl flex items-center justify-between gap-3"
                style={{
                  borderColor: `${accent}30`,
                  backgroundColor: cardBg,
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl border shrink-0"
                    style={{
                      borderColor: `${accent}50`,
                      backgroundColor: `${accent}18`,
                      color: accentSoft,
                    }}
                  >
                    <SelectedRoleIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
                      Active Preference
                    </p>
                    <p className="text-sm font-bold text-white truncate">
                      {selectedRoleConfig.label}
                    </p>
                  </div>
                </div>
                <span
                  className="rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shrink-0"
                  style={{
                    borderColor: `${accent}40`,
                    backgroundColor: `${accent}14`,
                    color: accentSoft,
                  }}
                >
                  {selectedRoleConfig.defaultRoute === '/'
                    ? 'All Routes'
                    : selectedRoleConfig.defaultRoute}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Column: One Common 3D Glassmorphic Login Panel */}
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, rotateX: 2 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            style={{
              backgroundColor: cardBg,
              borderColor: `${accent}38`,
              boxShadow: `0 28px 80px rgba(0,0,0,0.62), 0 0 42px ${accent}14, inset 0 1px 0 rgba(255,255,255,0.12)`,
              perspective: 1000,
              transformStyle: 'preserve-3d',
            }}
            className="lg:col-span-6 relative overflow-hidden rounded-[26px] border p-5 backdrop-blur-2xl sm:p-7"
          >
            {/* Top metallic reflection hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px"
              style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
            />

            {/* Header inside Login Form synced spatially to active role */}
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border"
                  style={{
                    borderColor: `${accent}55`,
                    background: `linear-gradient(135deg, ${accent}28, ${accent}08)`,
                    color: accentSoft,
                    boxShadow: `0 0 24px ${accent}20`,
                  }}
                >
                  <ShieldCheck className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl truncate">
                    {authView === 'signin' ? 'Welcome Back' : 'Admin Account Access'}
                  </h2>
                  <p className="text-[11.5px] text-white/55 truncate">
                    {authView === 'signin'
                      ? `Sign in for ${selectedRoleConfig.label}`
                      : 'Provisioned by your campus administrator'}
                  </p>
                </div>
              </div>
            </div>

            {/* Sign In / Sign Up Tabs */}
            <div
              role="tablist"
              aria-label="Account access"
              className="mb-5 grid grid-cols-2 rounded-xl border bg-black/30 p-1"
              style={{ borderColor: `${accent}24` }}
            >
              <button
                type="button"
                role="tab"
                data-auth-tab="signin"
                tabIndex={authView === 'signin' ? 0 : -1}
                aria-selected={authView === 'signin'}
                onKeyDown={handleAuthTabKey}
                onClick={() => setAuthView('signin')}
                style={
                  authView === 'signin'
                    ? { backgroundColor: accent, color: noir ? '#111414' : '#05090D' }
                    : undefined
                }
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                  authView === 'signin' ? 'shadow-sm' : 'text-white/50 hover:text-white/85'
                }`}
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
                style={
                  authView === 'signup'
                    ? { backgroundColor: accent, color: noir ? '#111414' : '#05090D' }
                    : undefined
                }
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                  authView === 'signup' ? 'shadow-sm' : 'text-white/50 hover:text-white/85'
                }`}
              >
                Sign Up
              </button>
            </div>

            <AnimatePresence mode="wait">
              {authView === 'signup' ? (
                <motion.div
                  key="signup-panel"
                  role="tabpanel"
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl border bg-black/25 px-4 py-6 text-center"
                  style={{ borderColor: `${accent}26` }}
                >
                  <span
                    className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border"
                    style={{
                      borderColor: `${accent}40`,
                      backgroundColor: `${accent}14`,
                      color: accentSoft,
                    }}
                  >
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-sm font-semibold text-white">
                    Admin accounts are provisioned by your campus
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-white/55">
                    Self-service admin registration is not enabled. Contact your campus administrator to receive an account with the right workspace permissions.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthView('signin')}
                    className="mt-4 text-xs font-semibold underline-offset-4 hover:underline cursor-pointer"
                    style={{ color: accentSoft }}
                  >
                    Return to Sign In
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="signin-panel"
                  role="tabpanel"
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  {authError && (
                    <div
                      role="alert"
                      className="mb-4 flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-200"
                    >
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
                      {fieldErrors.email && (
                        <p id="login-email-error" role="alert" className="mt-1.5 text-[11px] text-rose-200">
                          {fieldErrors.email}
                        </p>
                      )}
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
                          className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/55 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p id="login-password-error" role="alert" className="mt-1.5 text-[11px] text-rose-200">
                          {fieldErrors.password}
                        </p>
                      )}
                    </FormField>

                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setResetHelpOpen((open) => !open)}
                        aria-expanded={resetHelpOpen}
                        className="text-[11px] font-medium underline-offset-4 transition-colors hover:underline cursor-pointer"
                        style={{ color: accentSoft }}
                      >
                        Forgot password?
                      </button>
                    </div>

                    {resetHelpOpen && (
                      <p
                        role="status"
                        className="rounded-xl border px-3 py-2.5 text-[11px] leading-5 text-white/65"
                        style={{
                          borderColor: `${accent}26`,
                          backgroundColor: `${accent}0D`,
                        }}
                      >
                        Password recovery is managed by your campus administrator. Contact support if you need a reset link.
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
                      style={{
                        background: `linear-gradient(135deg, ${accent}, ${accentEnd})`,
                        color: noir ? '#111414' : '#05090D',
                        boxShadow: `0 10px 28px ${accent}38`,
                      }}
                      className="mt-1 h-12 w-full justify-center rounded-xl border-transparent text-[13px] font-extrabold tracking-wide hover:brightness-105"
                    >
                      Login
                    </GlassActionButton>
                  </form>

                  {/* Google Sign-In */}
                  <div className="mt-4">
                    <div className="mb-3 flex items-center gap-3 text-[9px] uppercase tracking-[0.2em] text-white/35">
                      <span className="h-px flex-1 bg-white/10" />
                      Or continue with
                      <span className="h-px flex-1 bg-white/10" />
                    </div>
                    <GlassButton
                      type="button"
                      onClick={openGoogleSignIn}
                      disabled={loading}
                      className="h-11 w-full justify-center text-xs hover:border-emerald-400/40"
                    >
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-white/10 text-[11px] font-bold text-white"
                        aria-hidden="true"
                      >
                        G
                      </span>
                      {loading ? 'Connecting Google…' : 'Continue with Google'}
                      <span className="ml-auto rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[8px] uppercase tracking-wider text-emerald-200">
                        Ready
                      </span>
                    </GlassButton>
                  </div>

                  {/* Judge Demo Preview */}
                  <div
                    className="mt-4 rounded-2xl border p-3.5"
                    style={{
                      borderColor: `${accent}24`,
                      backgroundColor: `${accent}0A`,
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span
                        className="text-[10px] font-bold uppercase tracking-[0.18em]"
                        style={{ color: accentSoft }}
                      >
                        For judges · Demo preview
                      </span>
                      <span
                        className="rounded-full border px-2 py-0.5 text-[9px] text-white/60"
                        style={{ borderColor: `${accent}30` }}
                      >
                        {selectedRoleConfig.label}
                      </span>
                    </div>
                    <p className="mb-3 text-[10.5px] leading-4 text-white/50">
                      Opens this sample workspace without bypassing real backend authentication.
                    </p>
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

                  <div className="mt-5 flex items-center justify-center gap-2 border-t border-white/[0.08] pt-4 text-[10px] text-white/45">
                    <LockKeyhole className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" />
                    <span>Protected by Eco-Nexa AI access control</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        <p className="mt-7 text-center text-[11px] tracking-[0.16em] text-white/40">
          Building a Greener Tomorrow.
        </p>
      </section>

      {/* Google OAuth2 / Registered Section Email Modal (100% preserved) */}
      {googleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setGoogleModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border p-6 text-white shadow-2xl space-y-4 backdrop-blur-2xl"
            style={{
              backgroundColor: noir ? '#0F1111' : '#091721',
              borderColor: `${accent}45`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-extrabold text-[#111414]">
                  G
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">Sign in with Google Email</h3>
                  <p className="text-[11px] text-white/55">
                    Checks database &amp; opens your matching section
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGoogleModalOpen(false)}
                aria-label="Close Google Sign-In dialog"
                className="rounded-lg px-2 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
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
                  className="w-full rounded-xl border border-white/15 bg-white/[0.07] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:outline-none"
                />
              </div>

              {googleError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
                >
                  {googleError}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{ backgroundColor: accent, color: noir ? '#111414' : '#05090D' }}
                className="w-full rounded-xl px-4 py-2.5 text-xs font-extrabold transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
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
                    className="rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-2.5 py-1.5 text-left transition-colors cursor-pointer"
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
