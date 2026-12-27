import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCircle2,
  Database,
  ExternalLink,
  KeyRound,
  LockKeyhole,
  Moon,
  Palette,
  Radio,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { THEME_OPTIONS, useTheme } from '../context/ThemeContext.jsx';
import { getRoleConfig } from '../lib/roles.js';

const PREF_KEY = 'econexa_settings_v1';
const THEME_ICONS = {
  pulse: Sparkles,
  noir: Moon,
};

function readPrefs() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {
    liveToasts: true,
    showSimLabels: true,
    compactNumbers: true,
  };
}

export function SettingsPage() {
  const { user, isDemoAuth } = useAuth();
  const { health, backendOnline, socketConnected, lastStreamAt, triggerRefresh, pushToast } = useCampus();
  const { theme, applyTheme } = useTheme();
  const roleCfg = user ? getRoleConfig(user.role) : null;

  const [draftTheme, setDraftTheme] = useState(theme);
  const [prefs, setPrefs] = useState(readPrefs);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraftTheme(theme);
  }, [theme]);

  const draftMeta = THEME_OPTIONS.find((opt) => opt.id === draftTheme) || THEME_OPTIONS[0];
  const hasThemeChange = draftTheme !== theme;

  const handleApplyTheme = () => {
    applyTheme(draftTheme);
    pushToast('Theme Updated', 'Theme applied successfully!', 'success');
  };

  const togglePref = (key) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(PREF_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="gold-glass-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            Theme, Appearance &amp; System Preferences
          </p>
          <h2 className="text-xl font-bold text-[#F8F6F0] tracking-tight">
            Admin Settings
          </h2>
          <p className="text-xs text-[#9E9B90]">
            Preview and apply your preferred workspace theme, inspect backend connectivity, and configure local preferences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 py-1 text-[11px] font-semibold text-[#F2DFA8]">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Saved locally
            </span>
          )}
          <button
            type="button"
            onClick={triggerRefresh}
            className="rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/12 hover:bg-[#D4AF37]/20 px-4 py-2 text-xs font-semibold text-[#F2DFA8] transition-colors"
          >
            Test Backend Connection
          </button>
        </div>
      </div>

      {/* Theme & Appearance Section: Pulse Mode & Noir Mode ONLY (System Default removed) */}
      <div className="gold-glass-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/12 text-[#F2DFA8] flex items-center justify-center">
              <Palette className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#F8F6F0] tracking-tight">
                Theme &amp; Appearance
              </h3>
              <p className="text-[11.5px] text-[#9E9B90]">
                Choose between <strong className="text-[#F8F6F0]">Pulse Mode</strong> and <strong className="text-[#F8F6F0]">Noir Mode</strong>. Changes apply across the entire site only when you click <strong className="text-[#F8F6F0]">Apply Changes</strong>.
              </p>
            </div>
          </div>

          <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#F2DFA8]">
            Active: {theme === 'pulse' ? 'Pulse Mode' : 'Noir Mode'}
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Two Theme Cards */}
          <div className="xl:col-span-5 space-y-3" role="radiogroup" aria-label="Workspace theme">
            {THEME_OPTIONS.map((opt) => {
              const Icon = THEME_ICONS[opt.id] || Sparkles;
              const selected = draftTheme === opt.id;
              const isActive = theme === opt.id;
              const sw = opt.swatches;

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setDraftTheme(opt.id)}
                  className="w-full rounded-2xl border p-4 text-left transition-all focus-visible:outline-none"
                  style={{
                    borderColor: selected ? sw.accent : 'var(--border-subtle)',
                    background: selected
                      ? `linear-gradient(145deg, ${sw.card}, ${sw.bg})`
                      : 'rgba(0,0,0,0.28)',
                    boxShadow: selected ? `0 0 26px ${sw.accent}24` : 'none',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: sw.secondary,
                          borderColor: `${sw.accent}66`,
                          color: sw.accent,
                        }}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold tracking-wide text-[#F4F7FA]">
                            {opt.name}
                          </span>
                          {isActive && (
                            <span
                              className="rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider"
                              style={{
                                backgroundColor: `${sw.accent}22`,
                                color: sw.accent,
                                border: `1px solid ${sw.accent}55`,
                              }}
                            >
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium mt-0.5" style={{ color: sw.accent2 }}>
                          {opt.subtitle}
                        </p>
                      </div>
                    </div>

                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 border"
                      style={{
                        borderColor: selected ? sw.accent : 'rgba(255,255,255,0.25)',
                        backgroundColor: selected ? sw.accent : 'transparent',
                        color: '#05090D',
                      }}
                      aria-hidden="true"
                    >
                      {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                  </div>

                  <p className="text-[11.5px] text-[#9E9B90] mt-3 leading-relaxed">
                    {opt.description}
                  </p>

                  {/* Color Swatch Strip */}
                  <div className="flex items-center gap-1.5 mt-3.5">
                    {[sw.bg, sw.sidebar, sw.card, sw.secondary, sw.accent, sw.accent2, sw.success, sw.warning, sw.danger].map((hex, i) => (
                      <span
                        key={`${opt.id}-${i}`}
                        title={hex}
                        className="w-5 h-5 rounded-md border border-white/15 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}

            {/* Apply Changes CTA */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[#9E9B90]">
                {hasThemeChange
                  ? `Ready to apply ${draftMeta.name} globally.`
                  : 'Select a different theme to preview & apply.'}
              </p>

              <button
                type="button"
                disabled={!hasThemeChange}
                onClick={handleApplyTheme}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold tracking-wide transition-all disabled:opacity-45 disabled:cursor-not-allowed"
                style={{
                  background: hasThemeChange
                    ? `linear-gradient(135deg, ${draftMeta.swatches.accent}, ${draftMeta.swatches.accent2})`
                    : 'rgba(255,255,255,0.08)',
                  color: hasThemeChange ? '#05090D' : '#82929E',
                  boxShadow: hasThemeChange ? `0 0 28px ${draftMeta.swatches.accent}48` : 'none',
                }}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Apply Changes
              </button>
            </div>
          </div>

          {/* Live Interactive Theme Preview Box */}
          <div className="xl:col-span-7">
            <div
              className="rounded-2xl border overflow-hidden transition-all duration-300"
              style={{
                backgroundColor: draftMeta.swatches.bg,
                borderColor: draftMeta.swatches.border,
                boxShadow: `0 18px 46px rgba(0,0,0,0.48), 0 0 32px ${draftMeta.swatches.accent}18`,
              }}
              aria-label={`Live preview of ${draftMeta.name}`}
            >
              {/* Preview Top Bar */}
              <div
                className="px-4 py-2.5 border-b flex items-center justify-between gap-2"
                style={{
                  backgroundColor: draftMeta.swatches.sidebar,
                  borderColor: draftMeta.swatches.border,
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: draftMeta.swatches.danger }} />
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: draftMeta.swatches.warning }} />
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: draftMeta.swatches.success }} />
                  <span className="ml-2 text-[11px] font-semibold" style={{ color: draftMeta.swatches.muted }}>
                    Live Theme Preview — {draftMeta.name}
                  </span>
                </div>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: `${draftMeta.swatches.accent}1F`,
                    color: draftMeta.swatches.accent,
                    border: `1px solid ${draftMeta.swatches.accent}55`,
                  }}
                >
                  {hasThemeChange ? 'Previewing Draft' : 'Currently Applied'}
                </span>
              </div>

              {/* Preview Dashboard Body */}
              <div className="grid grid-cols-12 min-h-[250px]">
                {/* Mini Sidebar */}
                <div
                  className="col-span-3 border-r p-3 space-y-2 hidden sm:block"
                  style={{
                    backgroundColor: draftMeta.swatches.sidebar,
                    borderColor: draftMeta.swatches.border,
                  }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: `${draftMeta.swatches.accent}24`, color: draftMeta.swatches.accent }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[10.5px] font-bold truncate" style={{ color: draftMeta.swatches.text }}>
                      Eco-Nexa AI
                    </span>
                  </div>
                  {['Dashboard', 'Electricity', 'Water', 'Waste', 'AI Center'].map((item, idx) => (
                    <div
                      key={item}
                      className="rounded-lg px-2 py-1.5 text-[10px] font-medium truncate"
                      style={{
                        backgroundColor: idx === 0 ? `${draftMeta.swatches.accent}20` : 'transparent',
                        color: idx === 0 ? draftMeta.swatches.accent : draftMeta.swatches.muted,
                        border: idx === 0 ? `1px solid ${draftMeta.swatches.accent}44` : '1px solid transparent',
                      }}
                    >
                      {item}
                    </div>
                  ))}
                </div>

                {/* Mini Main Content */}
                <div className="col-span-12 sm:col-span-9 p-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold" style={{ color: draftMeta.swatches.text }}>
                        Good Morning, Admin
                      </p>
                      <p className="text-[10px]" style={{ color: draftMeta.swatches.muted }}>
                        {draftMeta.subtitle}
                      </p>
                    </div>
                    <span
                      className="rounded-lg px-2.5 py-1 text-[10px] font-bold"
                      style={{
                        background: `linear-gradient(135deg, ${draftMeta.swatches.accent}, ${draftMeta.swatches.accent2})`,
                        color: '#05090D',
                      }}
                    >
                      Apply Preview
                    </span>
                  </div>

                  {/* Mini KPI Cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { k: 'Electricity', v: '10.9 MWh', c: draftMeta.swatches.accent },
                      { k: 'Water', v: '20.9 kL', c: draftMeta.swatches.success },
                      { k: 'Alerts', v: '1 Active', c: draftMeta.swatches.warning },
                    ].map((kpi) => (
                      <div
                        key={kpi.k}
                        className="rounded-xl border p-2.5"
                        style={{
                          backgroundColor: draftMeta.swatches.card,
                          borderColor: draftMeta.swatches.border,
                        }}
                      >
                        <p className="text-[9.5px] uppercase tracking-wider" style={{ color: draftMeta.swatches.muted }}>
                          {kpi.k}
                        </p>
                        <p className="text-xs font-extrabold mt-1 tabular-nums" style={{ color: draftMeta.swatches.text }}>
                          {kpi.v}
                        </p>
                        <div className="mt-2 h-1 rounded-full overflow-hidden" style={{ backgroundColor: draftMeta.swatches.secondary }}>
                          <div className="h-full w-3/4 rounded-full" style={{ backgroundColor: kpi.c }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Mini Secondary Card + Bars */}
                  <div
                    className="rounded-xl border p-3 flex items-end justify-between gap-2 h-24"
                    style={{
                      backgroundColor: draftMeta.swatches.secondary,
                      borderColor: draftMeta.swatches.border,
                    }}
                  >
                    {[38, 62, 48, 86, 68, 92, 58, 76].map((pct, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-t-md transition-all duration-300"
                        style={{
                          height: `${pct}%`,
                          background: i % 2 === 0
                            ? `linear-gradient(180deg, ${draftMeta.swatches.accent}, ${draftMeta.swatches.accent2}88)`
                            : `${draftMeta.swatches.accent2}66`,
                        }}
                      />
                    ))}
                  </div>

                  {/* Semantic Status Pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full px-2 py-0.5 text-[9.5px] font-bold" style={{ backgroundColor: `${draftMeta.swatches.success}22`, color: draftMeta.swatches.success }}>
                      Success {draftMeta.swatches.success}
                    </span>
                    <span className="rounded-full px-2 py-0.5 text-[9.5px] font-bold" style={{ backgroundColor: `${draftMeta.swatches.warning}22`, color: draftMeta.swatches.warning }}>
                      Warning {draftMeta.swatches.warning}
                    </span>
                    <span className="rounded-full px-2 py-0.5 text-[9.5px] font-bold" style={{ backgroundColor: `${draftMeta.swatches.danger}22`, color: draftMeta.swatches.danger }}>
                      Danger {draftMeta.swatches.danger}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Existing Account & Backend Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="gold-glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/12 text-[#F2DFA8] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#F8F6F0]">Active Admin Profile</h3>
              <p className="text-[11px] text-[#9E9B90]">Role permissions enforced by frontend &amp; backend</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4AF37]/15 bg-black/30 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#9E9B90]">Account Name</span>
              <span className="font-semibold text-[#F8F6F0]">{user?.name || 'Guest Preview'}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#9E9B90]">Email</span>
              <span className="font-mono text-[#D4CFC0] truncate">{user?.email || 'Not signed in'}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#9E9B90]">Assigned Role</span>
              <span className="rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#F2DFA8]">
                {roleCfg ? roleCfg.label : 'Guest Access'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#9E9B90]">Auth Mode</span>
              <span className="font-mono text-[#F2DFA8]">
                VITE_AUTH_MODE={isDemoAuth ? 'demo' : 'api'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#111414] hover:brightness-105 transition"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              Switch Role / Sign In
            </Link>
            <Link
              to="/welcome"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/25 bg-black/30 px-4 py-2 text-xs font-semibold text-[#F2DFA8] hover:border-[#D4AF37]/55 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Open Welcome Page
            </Link>
          </div>
        </div>

        <div className="gold-glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/12 text-[#F2DFA8] flex items-center justify-center">
              <Server className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#F8F6F0]">Backend &amp; Live Streams</h3>
              <p className="text-[11px] text-[#9E9B90]">Real-time connectivity reported by CampusContext</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[#D4AF37]/16 bg-black/30 p-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[#D4CFC0]">
                <Server className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                REST API
              </span>
              <span className={`font-semibold ${backendOnline ? 'text-[#20D6A0]' : 'text-[#FF5C6C]'}`}>
                {backendOnline === null ? 'Checking' : backendOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            <div className="rounded-xl border border-[#D4AF37]/16 bg-black/30 p-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[#D4CFC0]">
                <Radio className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                Socket.IO
              </span>
              <span className={`font-semibold ${socketConnected ? 'text-[#20D6A0]' : 'text-[#FFB547]'}`}>
                {socketConnected ? 'Connected' : 'Syncing'}
              </span>
            </div>

            <div className="rounded-xl border border-[#D4AF37]/16 bg-black/30 p-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[#D4CFC0]">
                <Database className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                Database
              </span>
              <span className="font-semibold text-[#F8F6F0]">
                {health?.database === 'mysql' ? 'MySQL Live' : 'In-Memory Demo'}
              </span>
            </div>

            <div className="rounded-xl border border-[#D4AF37]/16 bg-black/30 p-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[#D4CFC0]">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                AI Engine
              </span>
              <span className="font-semibold text-[#F8F6F0]">
                {health?.ai_configured ? 'Gemini Live' : 'Smart Fallback'}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-[#9E9B90]">
            Last telemetry stream:{' '}
            <span className="font-mono text-[#D4CFC0]">
              {lastStreamAt ? new Date(lastStreamAt).toLocaleTimeString() : 'Waiting for next 10s pulse'}
            </span>
          </p>
        </div>

        {/* Display Preferences */}
        <div className="gold-glass-card rounded-2xl p-5 space-y-4 lg:col-span-2">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/12 text-[#F2DFA8] flex items-center justify-center">
              <Bell className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#F8F6F0]">Interface Preferences (Local Browser)</h3>
              <p className="text-[11px] text-[#9E9B90]">Saved locally in your browser — does not modify backend configuration</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                key: 'liveToasts',
                title: 'Live Alert Toasts',
                desc: 'Show popup alerts when Socket.IO emits spikes or leakages.',
              },
              {
                key: 'showSimLabels',
                title: 'Simulated Data Labels',
                desc: 'Keep visible SIM / DEMO tags on simulator-backed widgets.',
              },
              {
                key: 'compactNumbers',
                title: 'Indian Number Formatting',
                desc: 'Display figures with tabular numerals (e.g. 10,920 kWh).',
              },
            ].map((item) => {
              const enabled = Boolean(prefs[item.key]);
              return (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => togglePref(item.key)}
                  className="rounded-xl border border-[#D4AF37]/18 bg-black/30 hover:border-[#D4AF37]/40 p-4 text-left transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-bold text-[#F8F6F0]">{item.title}</span>
                    <span
                      className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
                        enabled
                          ? 'border-[#D4AF37] bg-[#D4AF37]'
                          : 'border-white/20 bg-white/10'
                      }`}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full bg-[#05090D] transition-transform ${
                          enabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#9E9B90]">{item.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-1 text-[11px] text-[#9E9B90]">
            <LockKeyhole className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
            <span>Your chosen theme ({theme === 'pulse' ? 'Pulse Mode' : 'Noir Mode'}) persists automatically across refreshes and sign-ins.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
