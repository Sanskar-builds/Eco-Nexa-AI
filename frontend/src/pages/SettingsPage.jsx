import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Database,
  ExternalLink,
  KeyRound,
  LockKeyhole,
  Radio,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { getRoleConfig } from '../lib/roles.js';

const PREF_KEY = 'econexa_settings_v1';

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
  const { health, backendOnline, socketConnected, lastStreamAt, triggerRefresh } = useCampus();
  const roleCfg = user ? getRoleConfig(user.role) : null;
  const [prefs, setPrefs] = useState(readPrefs);
  const [savedNotice, setSavedNotice] = useState(false);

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
            System &amp; Workspace Preferences
          </p>
          <h2 className="text-xl font-bold text-[#F8F6F0] tracking-tight">
            Admin Settings
          </h2>
          <p className="text-xs text-[#A8A396]">
            Inspect live backend connectivity, active authentication mode, and local dashboard display preferences.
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Account & Role Permissions */}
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

        {/* Live System Telemetry Status */}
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
              <span className={`font-semibold ${backendOnline ? 'text-[#F2DFA8]' : 'text-rose-300'}`}>
                {backendOnline === null ? 'Checking' : backendOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            <div className="rounded-xl border border-[#D4AF37]/16 bg-black/30 p-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[#D4CFC0]">
                <Radio className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                Socket.IO
              </span>
              <span className={`font-semibold ${socketConnected ? 'text-[#F2DFA8]' : 'text-amber-300'}`}>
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
                        className={`h-3.5 w-3.5 rounded-full bg-[#111414] transition-transform ${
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
            <span>Theme is locked to the EcoCampus AI Black &amp; Gold Admin Panel specification.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
