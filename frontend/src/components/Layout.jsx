import { useState, useEffect } from 'react';
import { NavLink, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard,
  Zap,
  Droplets,
  Recycle,
  Sparkles,
  Trophy,
  Calculator,
  Cloud,
  ClipboardCheck,
  Bell,
  FileText,
  Settings,
  Leaf,
  Menu,
  X,
  RefreshCw,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Download,
  UserPlus,
  User as UserIcon,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { GlassActionButton } from './liquid-glass.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { canAccessRoute, getRoleConfig } from '../lib/roles.js';
import { OfflineBanner } from './ui/EmptyState.jsx';
import { NotificationDropdown } from './NotificationDropdown.jsx';
import { ProfileDropdown } from './ProfileDropdown.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { AnimatedBackground } from './effects/AnimatedBackground.jsx';
import { CommandPalette } from './CommandPalette.jsx';
import { ExportDownloadModal } from './ExportDownloadModal.jsx';
import { ManageEmailsModal } from './ManageEmailsModal.jsx';

const NAV_GROUPS = [
  {
    label: 'Core Operations',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/electricity', label: 'Electricity', icon: Zap },
      { to: '/water', label: 'Water', icon: Droplets },
      { to: '/waste', label: 'Waste Management', icon: Recycle },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/ai', label: 'AI Center', icon: Sparkles, end: true },
      { to: '/leaderboard', label: 'Green Champions', icon: Trophy },
      { to: '/impact', label: 'Impact Calculator', icon: Calculator },
      { to: '/carbon', label: 'Carbon Footprint', icon: Cloud },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/actions', label: 'Action Management', icon: ClipboardCheck },
      { to: '/ai?tab=report', label: 'Reports', icon: FileText },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const MotionNavLink = motion.create(NavLink);

const PAGE_TITLES = {
  '/': { title: 'Dashboard', subtitle: 'Eco-Nexa AI Command Center' },
  '/electricity': { title: 'Electricity', subtitle: 'Room-level kWh monitoring & spikes' },
  '/water': { title: 'Water', subtitle: 'Tank levels, usage & leak alerts' },
  '/waste': { title: 'Waste Management', subtitle: 'Wet, dry & recyclable smart bins' },
  '/ai': { title: 'AI Center', subtitle: 'Alerts, reports & eco-chatbot' },
  '/impact': { title: 'Impact Calculator', subtitle: 'Savings simulator & verified audits' },
  '/carbon': { title: 'Carbon Footprint', subtitle: 'Estimated CO₂e & assumptions' },
  '/leaderboard': { title: 'Green Champions', subtitle: 'Eco scores, badges & rewards' },
  '/actions': { title: 'Action Management', subtitle: 'Maintenance tickets & resolution' },
  '/notifications': { title: 'Notifications', subtitle: 'Live alerts & unread inbox' },
  '/settings': { title: 'Settings', subtitle: 'System status, roles & preferences' },
};

export function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [emailsOpen, setEmailsOpen] = useState(false);
  const [smartFallbackEnabled, setSmartFallbackEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('econexa_smart_fallback_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('econexa_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const { pathname, search } = useLocation();
  const reducedMotion = useReducedMotion();
  const { health, overview, departments, backendOnline, socketConnected, triggerRefresh, pushToast } = useCampus();
  const { isPulse } = useTheme();
  const { user } = useAuth();
  const isMainAdmin = user?.role === 'main_admin' || user?.role === 'admin';
  const roleCfg = user ? getRoleConfig(user.role) : null;

  const toggleSmartFallback = (e) => {
    e.stopPropagation();
    const next = !smartFallbackEnabled;
    setSmartFallbackEnabled(next);
    try {
      localStorage.setItem('econexa_smart_fallback_enabled', String(next));
    } catch {
      // Ignore storage quota errors
    }
    if (backendOnline === false) {
      pushToast(
        `Smart Fallback ${next ? 'ON' : 'OFF'} (Offline)`,
        'Preference saved locally. Backend is currently unreachable — live AI execution is not active.',
        'warning'
      );
    } else {
      const backendLabel = health?.ai_configured
        ? 'Gemini AI active on backend'
        : 'rule-based engine reported by backend';
      pushToast(
        `Smart Fallback ${next ? 'ON' : 'OFF'}`,
        `Frontend toggle updated (${backendLabel}). Backend fallback execution is controlled server-side.`,
        next ? 'info' : 'warning'
      );
    }
  };

  const visibleNavGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canAccessRoute(user?.role, item.to)),
  })).filter((group) => group.items.length > 0);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('econexa_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  // Global Ctrl+K / Cmd+K shortcut to toggle Command Palette
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  const meta = PAGE_TITLES[pathname] || {
    title: 'Eco-Nexa AI',
    subtitle: 'Smart Campus Sustainability Platform',
  };

  const renderSidebar = (isCompact) => (
    <div className="flex flex-col h-full bg-[#0B0D0C] text-[#D4CFC0] border-r border-[#D4AF37]/15 select-none">
      {/* Brand Header */}
      <div
        className={`flex items-center h-16 border-b border-[#D4AF37]/15 shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-5'
        }`}
      >
        <Link
          to="/"
          className="flex items-center gap-2.5 min-w-0"
          onClick={() => setSidebarOpen(false)}
          title="Eco-Nexa AI — Dashboard"
        >
          <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/12 flex items-center justify-center shadow-[0_0_24px_rgba(212,175,55,0.16)] shrink-0">
            <Leaf className="w-5 h-5 text-[#F2DFA8]" strokeWidth={2.1} aria-hidden="true" />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <p className="text-[15.5px] font-bold tracking-tight text-white leading-none truncate">
                Eco-Nexa <span className="text-[#D4AF37]">AI</span>
              </p>
              <p className="text-[9.5px] uppercase tracking-[0.22em] text-[#F2DFA8]/70 font-semibold mt-1 truncate">
                Dashboard
              </p>
            </div>
          )}
        </Link>

        {/* Mobile close button */}
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-lg text-[#D4CFC0] hover:text-white hover:bg-[#D4AF37]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation */}
      <nav
        className={`flex-1 overflow-y-auto sidebar-scroll py-5 space-y-5 ${
          isCompact ? 'px-2' : 'px-3'
        }`}
        aria-label="Main navigation"
      >
        {visibleNavGroups.map((group) => (
          <div key={group.label}>
            {!isCompact && (
              <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]/65 truncate">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const elecCount = overview?.electricity?.unusual_alerts_count || 0;
                const waterCount = overview?.water?.leakage_alerts_count || 0;
                const alertCount =
                  item.to === '/electricity'
                    ? elecCount
                    : item.to === '/water'
                    ? waterCount
                    : 0;
                const isReportLink = item.to === '/ai?tab=report';
                const currentFull = `${pathname}${search}`;
                const customActive = isReportLink
                  ? currentFull.includes('tab=report')
                  : item.to === '/ai'
                  ? pathname === '/ai' && !search.includes('tab=report')
                  : undefined;
                const routeActive = item.end
                  ? pathname === item.to
                  : pathname === item.to || pathname.startsWith(`${item.to}/`);
                const active = customActive !== undefined ? customActive : routeActive;

                return (
                  <MotionNavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    title={isCompact ? item.label : undefined}
                    onClick={() => setSidebarOpen(false)}
                    whileHover={reducedMotion ? undefined : { y: -7, scale: 1.025, rotateX: 2 }}
                    whileTap={reducedMotion ? undefined : { y: -5, scale: 1.018, rotateX: 1 }}
                    animate={reducedMotion ? undefined : { y: active ? -2 : 0, scale: active ? 1.012 : 1, rotateX: active ? 0.7 : 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.55 }}
                    style={{ transformPerspective: 900, transformOrigin: 'center center' }}
                    className={() => {
                      return `group relative flex items-center rounded-xl text-[13px] font-medium transition-all ${
                        isCompact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
                      } ${
                        active
                          ? 'border border-[#D4AF37]/55 bg-gradient-to-r from-[#D4AF37]/22 to-[#D4AF37]/8 text-[#F2DFA8] shadow-[0_10px_24px_rgba(212,175,55,0.16),0_0_18px_rgba(212,175,55,0.08)] font-semibold'
                          : 'border border-transparent text-[#A8A396] hover:text-[#F8F6F0] hover:bg-[#D4AF37]/10 hover:border-[#D4AF37]/25 hover:shadow-[0_10px_22px_rgba(212,175,55,0.11)]'
                      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/65`;
                    }}
                  >
                    {({ isActive }) => {
                      const active = customActive !== undefined ? customActive : isActive;
                      return (
                        <>
                          <motion.span
                            className="inline-flex shrink-0"
                            animate={reducedMotion ? undefined : { y: active ? -1 : 0, scale: active ? 1.08 : 1 }}
                            whileHover={reducedMotion ? undefined : { y: -2, scale: 1.14 }}
                            transition={{ type: 'spring', stiffness: 440, damping: 25 }}
                          >
                            <Icon
                              className={`w-[17px] h-[17px] shrink-0 transition-[filter,color] duration-200 ${
                                active
                                  ? 'text-[#D4AF37] drop-shadow-[0_0_7px_rgba(212,175,55,0.5)]'
                                  : 'text-[#8E8B80] group-hover:text-[#F2DFA8] group-hover:drop-shadow-[0_0_6px_rgba(242,223,168,0.36)]'
                              }`}
                              aria-hidden="true"
                            />
                          </motion.span>
                          {!isCompact && (
                            <motion.span
                              className="truncate"
                              animate={reducedMotion ? undefined : { x: active ? 1 : 0 }}
                              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                            >
                              {item.label}
                            </motion.span>
                          )}

                          {alertCount > 0 &&
                            (isCompact ? (
                              <span
                                aria-label={`${alertCount} active alert${alertCount > 1 ? 's' : ''}`}
                                className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ring-2 ring-[#0B0D0C] ${
                                  item.to === '/water' ? 'bg-rose-400' : 'bg-[#D4AF37]'
                                }`}
                              />
                            ) : (
                              <span
                                className={`ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums ${
                                  item.to === '/water'
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-400/35'
                                    : 'bg-[#D4AF37]/20 text-[#F2DFA8] border border-[#D4AF37]/35'
                                }`}
                              >
                                {alertCount}
                              </span>
                            ))}
                        </>
                      );
                    }}
                  </MotionNavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer: Admin Profile + System Status + Collapse */}
      <div className={`border-t border-[#D4AF37]/15 space-y-2.5 shrink-0 ${isCompact ? 'p-2' : 'p-3.5'}`}>
        <Link
          to="/login"
          onClick={() => setSidebarOpen(false)}
          title="Switch Admin Profile / Sign In"
          className={`rounded-xl border border-[#D4AF37]/25 bg-gradient-to-br from-[#D4AF37]/10 to-black/35 flex items-center hover:border-[#D4AF37]/50 transition-colors ${
            isCompact ? 'justify-center p-2' : 'gap-2.5 px-3 py-2.5'
          }`}
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#D4AF37] to-[#A77C16] text-[#111414] text-xs font-extrabold flex items-center justify-center shrink-0">
            {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="w-4 h-4" aria-hidden="true" />}
          </span>
          {!isCompact && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#F8F6F0] truncate">
                {user?.name || 'Admin Profile'}
              </p>
              <p className="text-[10px] text-[#F2DFA8]/75 truncate">
                {roleCfg ? roleCfg.label : 'Guest Preview'}
                {user?.isDemo ? ' · Demo' : ''}
              </p>
            </div>
          )}
        </Link>

        <div
          className={`rounded-xl bg-black/40 border border-[#D4AF37]/15 flex items-center ${
            isCompact ? 'justify-center p-2.5' : 'justify-between gap-2 px-3 py-2'
          }`}
          title={isCompact ? `${health?.database === 'mysql' ? 'MySQL Live' : 'In-Memory Demo'} · ${socketConnected ? 'Socket Live' : 'Syncing'}` : undefined}
        >
          {isCompact ? (
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                socketConnected ? 'bg-[#D4AF37] animate-eco-pulse' : 'bg-amber-300'
              }`}
            />
          ) : (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <Database className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
                <span className="text-[10.5px] font-medium text-[#D4CFC0] truncate">
                  {health?.database === 'mysql' ? 'MySQL Live' : 'In-Memory Demo'}
                </span>
              </div>
              <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${socketConnected ? 'text-[#F2DFA8]' : 'text-amber-300'}`}>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    socketConnected ? 'bg-[#D4AF37] animate-eco-pulse' : 'bg-amber-300'
                  }`}
                />
                {socketConnected ? 'Live' : 'Sync'}
              </span>
            </>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden lg:flex w-full items-center rounded-xl border border-[#D4AF37]/15 text-[#A8A396] hover:text-[#F2DFA8] hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/8 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 ${
            isCompact ? 'justify-center py-2' : 'justify-center gap-2 py-2 px-3 text-xs font-semibold'
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4" />
              <span>Collapse Sidebar</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen flex bg-transparent">
      <AnimatedBackground />
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:block lg:fixed lg:inset-y-0 lg:z-30 shadow-lg shadow-[#7C3AED]/10 transition-[width] duration-250 ease-out no-print ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden no-print" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#0B0B14]/50 backdrop-blur-[2px]"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 shadow-2xl"
            >
              {renderSidebar(false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main content shell */}
      <div
        className={`relative z-10 flex-1 min-w-0 flex flex-col transition-[padding-left] duration-250 ease-out ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        }`}
      >
        {/* Top navigation bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-[#29293E] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-xl text-[#94A3B8] hover:bg-[#211A35] hover:text-[#7C3AED] transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="text-[15.5px] sm:text-lg font-bold text-[#F8FAFC] tracking-tight truncate">
                {meta.title}
              </h1>
              <p className="hidden sm:block text-[11.5px] text-[#94A3B8] truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette (Ctrl+K)"
              title="Quick search (Ctrl+K)"
              className="hidden sm:inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-xl border border-[#29293E] bg-[#151525] hover:bg-[#211A35] hover:border-[#A78BFA] text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]/60"
            >
              <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Search...</span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-[#1B1B30] border border-[#34344A] font-mono text-[10px] font-semibold text-[#CBD5E1]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setExportOpen(true)}
              aria-label="Export and download reports"
              title="Export reports and resource tables"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border border-[#A78BFA]/45 bg-[#211A35] hover:bg-[#2E1F4D] text-xs font-semibold text-[#E9D5FF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]/60"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Export</span>
            </button>

            {isMainAdmin && (
              <button
                type="button"
                onClick={() => setEmailsOpen(true)}
                aria-label="Manage campus email access"
                title="Add or assign email IDs to sections"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">Add Email</span>
              </button>
            )}

            <Link
              to="/ai?tab=chat"
              title="Open Pramsathi AI Chatbot"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors hover:border-[#C4B5FD] hover:bg-[#2E1F4D] ${
                health?.ai_configured
                  ? 'bg-[#211A35] text-[#C4B5FD] border-[#A78BFA]/45'
                  : 'bg-[#151525] text-[#CBD5E1] border-[#29293E]'
              }`}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Pramsathi AI
            </Link>

            <button
              type="button"
              role="switch"
              aria-checked={smartFallbackEnabled}
              aria-label={`Toggle Smart Fallback (${smartFallbackEnabled ? 'enabled' : 'disabled'})`}
              title={
                backendOnline === false
                  ? `Smart Fallback ${smartFallbackEnabled ? 'ON' : 'OFF'} — Backend offline (local preference)`
                  : health?.ai_configured
                  ? `Pramsathi AI configured on backend · Fallback preference ${smartFallbackEnabled ? 'ON' : 'OFF'}`
                  : `Smart Fallback preference ${smartFallbackEnabled ? 'ON' : 'OFF'} — click to toggle`
              }
              onClick={toggleSmartFallback}
              className={`relative z-10 pointer-events-auto cursor-pointer inline-flex items-center gap-1.5 h-9 px-2 sm:px-2.5 rounded-full text-[11px] font-semibold border transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
                smartFallbackEnabled
                  ? isPulse
                    ? 'border-[#00E5FF]/55 bg-[#00E5FF]/14 text-[#00E5FF] shadow-[0_0_14px_rgba(0,229,255,0.2)] hover:bg-[#00E5FF]/22 focus-visible:ring-[#00E5FF]/60'
                    : 'border-[#D4AF37]/60 bg-[#D4AF37]/16 text-[#F2DFA8] shadow-[0_0_14px_rgba(212,175,55,0.2)] hover:bg-[#D4AF37]/24 focus-visible:ring-[#D4AF37]/60'
                  : 'border-[var(--border-subtle)] bg-black/30 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-white/25 focus-visible:ring-white/30'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline whitespace-nowrap">
                {health?.ai_configured ? 'Pramsathi AI' : 'Smart Fallback'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider leading-none ${
                  backendOnline === false
                    ? 'bg-rose-500/20 text-rose-300'
                    : smartFallbackEnabled
                    ? isPulse
                      ? 'bg-[#20D6A0]/20 text-[#20D6A0]'
                      : 'bg-[#D4AF37]/25 text-[#FFF2C6]'
                    : 'bg-white/10 text-[#94A3B8]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    backendOnline === false
                      ? 'bg-rose-400'
                      : smartFallbackEnabled
                      ? isPulse
                        ? 'bg-[#20D6A0]'
                        : 'bg-[#D4AF37]'
                      : 'bg-[#64748B]'
                  }`}
                  aria-hidden="true"
                />
                {backendOnline === false
                  ? smartFallbackEnabled ? 'OFFLINE·ON' : 'OFFLINE·OFF'
                  : smartFallbackEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <GlassActionButton
              size="sm"
              onAction={triggerRefresh}
              title="Refresh data"
              aria-label="Refresh campus data"
              pendingLabel="Refreshing"
              successLabel="Updated"
              errorLabel="Retry refresh"
              sweep={{ from: 'center' }}
              className="px-2 sm:px-2.5 py-2 text-xs font-semibold text-[#F2DFA8]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Refresh</span>
            </GlassActionButton>

            <ThemeToggle />
            <NotificationDropdown />
            <ProfileDropdown />
          </div>
        </header>

        {/* Page content with smooth Framer Motion transition */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {backendOnline === false && <OfflineBanner onRetry={triggerRefresh} />}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 9 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -5 }}
              transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ExportDownloadModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        departments={departments}
        user={user}
      />
      <ManageEmailsModal open={emailsOpen} onClose={() => setEmailsOpen(false)} />
    </div>
  );
}
