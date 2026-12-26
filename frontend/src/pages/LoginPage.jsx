import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Leaf,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  FlaskConical,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { PARENT_ROLE, SUB_ROLES, ROLE_IDS, getRoleConfig } from '../lib/roles.js';
import { FormField } from '../components/ui/EmptyState.jsx';
import { Input } from '../components/ui/input.jsx';
import { SpotlightHero } from '../components/effects/SpotlightHero.jsx';
import { ShimmerButton } from '../components/effects/ShimmerButton.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login, demoLoginAsRole, loading, isDemoAuth } = useAuth();
  const { pushToast } = useCampus();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState(ROLE_IDS.MAIN_ADMIN);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState('');

  const activeRoleCfg = getRoleConfig(selectedRole);

  function selectRoleCard(roleId) {
    setSelectedRole(roleId);
    setAuthError('');
    setFieldErrors((prev) => ({ ...prev, email: undefined }));
    if (isDemoAuth) {
      setEmail(getRoleConfig(roleId).demoEmail);
    }
  }

  function validateForm() {
    const errs = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errs.email = 'Email address is required.';
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      errs.email = 'Enter a valid email address (e.g. name@econexa.edu).';
    }

    if (!password) {
      errs.password = 'Password is required.';
    } else if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setAuthError('');
    if (!validateForm()) return;

    try {
      const signedIn = await login({
        email: email.trim(),
        password,
        selectedRole: isDemoAuth ? selectedRole : undefined,
      });
      const targetCfg = getRoleConfig(signedIn.role);
      pushToast(
        isDemoAuth ? 'Demo Sign-In Active' : 'Welcome back!',
        `Signed in as ${targetCfg.label} (${signedIn.name}).`,
        'success'
      );
      navigate(targetCfg.defaultRoute, { replace: true });
    } catch (err) {
      setAuthError(err.message || 'Sign-in failed. Please try again.');
    }
  }

  async function handleInstantDemo(roleId) {
    setAuthError('');
    setFieldErrors({});
    try {
      const signedIn = await demoLoginAsRole(roleId);
      const targetCfg = getRoleConfig(signedIn.role);
      pushToast(
        'Demo Mode Active',
        `Exploring as ${targetCfg.label}.`,
        'info'
      );
      navigate(targetCfg.defaultRoute, { replace: true });
    } catch (err) {
      setAuthError(err.message || 'Could not start demo session.');
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F5F7F6]">
      {/* Left Brand Hero — Aceternity Spotlight + React Bits Particles */}
      <SpotlightHero className="hidden lg:flex flex-col justify-between p-12 rounded-none border-0 shadow-none">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#D8F3DC] flex items-center justify-center shadow-lg">
            <Leaf className="w-5 h-5 text-[#1B4332]" strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">
              Eco-Nexa <span className="text-[#95D5B2]">AI</span>
            </p>
            <p className="text-xs text-[#D8F3DC]/75">Smart Campus Sustainability Platform</p>
          </div>
        </div>

        <div className="max-w-md space-y-5 mt-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC]/15 border border-[#B7E4C7]/30 text-[#D8F3DC] text-[11px] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Role-Based Access Control Ready
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            One platform. Four specialized campus admin roles.
          </h1>
          <p className="text-sm text-[#D8F3DC]/80 leading-relaxed">
            Each administrator lands straight in their dedicated workspace — Main, Electricity, Water, or Waste — with real-time alerts and sustainability tracking.
          </p>

          {/* Visual Hierarchy: Main Admin -> 3 Department Admins */}
          <div className="pt-2">
            <div className="rounded-2xl bg-white/[0.12] border border-[#B7E4C7]/35 p-4 backdrop-blur-xs">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#D8F3DC] text-[#1B4332] flex items-center justify-center">
                    <PARENT_ROLE.icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-white">{PARENT_ROLE.label}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#D8F3DC]/20 text-[#D8F3DC] text-[10px] font-semibold">
                  Top Level
                </span>
              </div>
              <p className="text-[11.5px] text-[#D8F3DC]/75 leading-snug">
                Full oversight across all 3 department admin workspaces (<code className="font-mono text-[#95D5B2]">/</code>)
              </p>
            </div>

            {/* Tree connector */}
            <div className="flex flex-col items-center">
              <div className="w-px h-4 bg-[#B7E4C7]/45" />
              <div className="w-4/5 h-px bg-[#B7E4C7]/45" />
              <div className="grid grid-cols-3 w-4/5">
                <div className="flex justify-center"><div className="w-px h-3 bg-[#B7E4C7]/45" /></div>
                <div className="flex justify-center"><div className="w-px h-3 bg-[#B7E4C7]/45" /></div>
                <div className="flex justify-center"><div className="w-px h-3 bg-[#B7E4C7]/45" /></div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {SUB_ROLES.map((role) => {
                const Icon = role.icon;
                return (
                  <div
                    key={role.id}
                    className="rounded-xl bg-white/[0.08] border border-white/[0.14] p-3 text-center backdrop-blur-xs"
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#D8F3DC]/15 text-[#D8F3DC] flex items-center justify-center mx-auto mb-1.5">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <p className="text-[11px] font-bold text-white leading-tight">
                      {role.shortLabel}
                    </p>
                    <p className="text-[10px] text-[#95D5B2] font-mono mt-0.5">
                      {role.defaultRoute}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#D8F3DC]/60 mt-12">
          Eco-Nexa AI · Built for cleaner, greener campuses
        </p>
      </SpotlightHero>

      {/* Right Login Form Panel */}
      <div className="flex flex-col items-center justify-center p-5 sm:p-8 lg:p-10">
        <div className="w-full max-w-[460px]">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-[#1B4332] flex items-center justify-center">
              <Leaf className="w-5 h-5 text-[#D8F3DC]" strokeWidth={2.5} />
            </div>
            <p className="text-lg font-bold tracking-tight text-[#12211B]">
              Eco-Nexa <span className="text-[#2D6A4F]">AI</span>
            </p>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5D55] hover:text-[#1B4332] mb-4 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>

          <div className="bg-white rounded-2xl border border-[#E3E8E5] shadow-[0_4px_20px_rgba(27,67,50,0.06)] p-6 sm:p-7">
            <div className="mb-5">
              <h2 className="text-2xl font-extrabold text-[#12211B] tracking-tight">
                Sign in to Eco-Nexa AI
              </h2>
              <p className="text-xs text-[#61736B] mt-1">
                Choose your role workspace and enter credentials to continue.
              </p>
            </div>

            {/* Auth Mode Banner */}
            {isDemoAuth ? (
              <div className="mb-5 rounded-xl bg-[#EEF9F0] border border-[#B7E4C7] px-3.5 py-2.5 flex items-start gap-2.5">
                <FlaskConical className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-[11.5px] text-[#1B4332] leading-snug">
                  <strong className="font-bold">Demo Authentication Active:</strong> No real passwords are stored in the frontend. Select a role below or enter any valid email and 6+ character password.
                </div>
              </div>
            ) : (
              <div className="mb-5 rounded-xl bg-[#EEF9F0] border border-[#B7E4C7] px-3.5 py-2.5 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-[11.5px] text-[#1B4332] leading-snug">
                  <strong className="font-bold">Live Backend Auth Active:</strong> Authenticating via <code className="font-mono">POST /api/auth/login</code>. Seeded emails: <code className="font-mono">admin@ecocampus.edu</code> or <code className="font-mono">student@ecocampus.edu</code>.
                </div>
              </div>
            )}

            {/* Hierarchical Role Selector: Main Admin -> 3 Department Admins */}
            <div className="mb-5">
              <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#54675F] mb-2">
                Select Admin Role
              </p>

              <div role="radiogroup" aria-label="Admin role hierarchy">
                {/* 1. Primary Parent: Main Admin */}
                {(() => {
                  const Icon = PARENT_ROLE.icon;
                  const active = selectedRole === PARENT_ROLE.id;
                  return (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => selectRoleCard(PARENT_ROLE.id)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50 ${
                        active
                          ? 'bg-[#EEF9F0] border-[#1B4332] ring-1 ring-[#1B4332]/25 shadow-xs'
                          : 'bg-[#FAFBFB] border-[#D8E1DC] hover:border-[#2D6A4F] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#1B4332] text-[#D8F3DC]'
                                : 'bg-white border border-[#DCE4DF] text-[#1B4332]'
                            }`}
                          >
                            <Icon className="w-4 h-4" aria-hidden="true" />
                          </span>
                          <div>
                            <span className="block text-[13px] font-extrabold text-[#12211B] leading-tight">
                              {PARENT_ROLE.label}
                            </span>
                            <span className="block text-[10.5px] text-[#54675F]">
                              Master access · Controls all 3 departments
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#1B4332] text-[#D8F3DC] text-[10px] font-bold shrink-0">
                          Primary
                        </span>
                      </div>
                    </button>
                  );
                })()}

                {/* Tree connector into 3 sub-admins */}
                <div className="relative pt-3 pl-5">
                  <span
                    aria-hidden="true"
                    className="absolute left-3 top-0 bottom-5 w-px bg-[#C7D6CE]"
                  />
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#61736B]">
                      Under Main Admin
                    </span>
                    <span className="flex-1 h-px bg-[#E6ECE9]" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {SUB_ROLES.map((role) => {
                      const Icon = role.icon;
                      const active = selectedRole === role.id;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => selectRoleCard(role.id)}
                          className={`text-left rounded-xl border p-2.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50 ${
                            active
                              ? 'bg-[#EEF9F0] border-[#2D6A4F] ring-1 ring-[#2D6A4F]/30 shadow-xs'
                              : 'bg-[#FAFBFB] border-[#E3E8E5] hover:border-[#B7E4C7] hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 sm:flex-col sm:items-start sm:gap-1.5">
                            <span
                              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                                active
                                  ? 'bg-[#1B4332] text-[#D8F3DC]'
                                  : 'bg-white border border-[#DCE4DF] text-[#4B5D55]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <span className="block text-[11.5px] font-bold text-[#12211B] leading-tight">
                                {role.shortLabel}
                              </span>
                              <span className="block text-[10px] text-[#61736B]">
                                Admin
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Auth Error Banner */}
            {authError && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormField label="Email Address" required>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder={activeRoleCfg.demoEmail}
                  value={email}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                    if (authError) setAuthError('');
                  }}
                  className={fieldErrors.email ? 'border-rose-400 focus-visible:ring-rose-500/25 focus-visible:border-rose-500' : ''}
                />
                {fieldErrors.email && (
                  <p id="login-email-error" role="alert" className="text-[11px] font-medium text-rose-600 mt-1">
                    {fieldErrors.email}
                  </p>
                )}
              </FormField>

              <FormField label="Password" required>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password (min. 6 chars)"
                    value={password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                      if (authError) setAuthError('');
                    }}
                    className={`pr-11 ${
                      fieldErrors.password
                        ? 'border-rose-400 focus-visible:ring-rose-500/25 focus-visible:border-rose-500'
                        : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#61736B] hover:text-[#1B4332] hover:bg-[#F2F5F3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="login-password-error" role="alert" className="text-[11px] font-medium text-rose-600 mt-1">
                    {fieldErrors.password}
                  </p>
                )}
              </FormField>

              <ShimmerButton
                variant="forest"
                type="submit"
                disabled={loading}
                className="w-full py-2.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in as {activeRoleCfg.label}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </ShimmerButton>
            </form>

            {/* Instant 1-Click Demo Switch */}
            {isDemoAuth && (
              <div className="mt-5 pt-4 border-t border-[#EDF1EF]">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleInstantDemo(selectedRole)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#B7E4C7] bg-[#EEF9F0] hover:bg-[#D8F3DC] px-4 py-2 text-xs font-bold text-[#1B4332] transition-colors disabled:opacity-60"
                >
                  <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                  Skip password — Quick Demo as {activeRoleCfg.label}
                </button>
              </div>
            )}

            <p className="mt-4 text-center text-[11px] text-[#73857D]">
              Auth mode: <code className="font-mono bg-[#F2F5F3] px-1.5 py-0.5 rounded text-[#4B5D55]">VITE_AUTH_MODE={isDemoAuth ? 'demo' : 'api'}</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
