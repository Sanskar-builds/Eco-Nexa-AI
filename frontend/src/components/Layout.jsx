import { useState, useEffect } from 'react';
import { NavLink, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  Leaf,
  Menu,
  X,
  RefreshCw,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { canAccessRoute, getRoleConfig } from '../lib/roles.js';
import { OfflineBanner } from './ui/EmptyState.jsx';
import { NotificationDropdown } from './NotificationDropdown.jsx';
import { ProfileDropdown } from './ProfileDropdown.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { CommandPalette } from './CommandPalette.jsx';

const NAV_GROUPS = [
  {
    label: 'Main Admin',
    items: [
      { to: '/', label: 'Admin Panel', icon: LayoutDashboard, end: true },
      { to: '/electricity', label: 'Electricity', icon: Zap, nested: true },
      { to: '/water', label: 'Water', icon: Droplets, nested: true },
      { to: '/waste', label: 'Waste', icon: Recycle, nested: true },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/ai', label: 'AI Insights & Chat', icon: Sparkles },
      { to: '/impact', label: 'Impact Calculator', icon: Calculator },
      { to: '/carbon', label: 'Carbon Footprint', icon: Cloud },
    ],
  },
  {
    label: 'Community & Ops',
    items: [
      { to: '/leaderboard', label: 'Green Leaderboard', icon: Trophy },
      { to: '/actions', label: 'Actions & Issues', icon: ClipboardCheck },
      { to: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
];

const PAGE_TITLES = {
  '/': { title: 'Admin Command Center', subtitle: 'Unified campus sustainability overview & controls' },
  '/electricity': { title: 'Electricity Tracking', subtitle: 'Room-level kWh monitoring & spike detection' },
  '/water': { title: 'Water Tracking', subtitle: 'Tank levels, consumption & leakage alerts' },
  '/waste': { title: 'Waste Management', subtitle: 'Wet, dry & recyclable segregation logs' },
  '/ai': { title: 'AI Insights & Assistant', subtitle: 'Anomaly detection, monthly reports & eco-chatbot' },
  '/impact': { title: 'Impact Calculator', subtitle: 'Simulate savings, CO₂ reduction & verify outcomes' },
  '/carbon': { title: 'Carbon Footprint', subtitle: 'Estimated CO₂e impact, department comparison & documented assumptions' },
  '/leaderboard': { title: 'Green Leaderboard', subtitle: 'Department & class eco scores, badges & rewards' },
  '/actions': { title: 'Actions & Complaints', subtitle: 'Track reported issues from log to resolution' },
  '/notifications': { title: 'Notification Center', subtitle: 'Live Socket.IO alerts, unread inbox & alert history' },
};

export function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('econexa_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const { pathname } = useLocation();
  const { health, overview, backendOnline, socketConnected, triggerRefresh } = useCampus();
  const { user } = useAuth();
  const roleCfg = user ? getRoleConfig(user.role) : null;

  const showNestedIndent = !user || user.role === 'main_admin';

  const visibleNavGroups = NAV_GROUPS.map((group) => ({
    ...group,
    label: group.label === 'Main Admin' && !showNestedIndent ? 'My Workspace' : group.label,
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
    <div className="flex flex-col h-full bg-[#1B4332] text-[#F1F8F4] select-none">
      {/* Brand Header */}
      <div
        className={`flex items-center h-16 border-b border-white/10 shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-5'
        }`}
      >
        <Link
          to="/"
          className="flex items-center gap-2.5 min-w-0"
          onClick={() => setSidebarOpen(false)}
          title="Eco-Nexa AI — Admin Command Center"
        >
          <div className="w-9 h-9 rounded-xl bg-[#D8F3DC] flex items-center justify-center shadow-sm shrink-0">
            <Leaf className="w-5 h-5 text-[#1B4332]" strokeWidth={2.5} />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <p className="text-[15.5px] font-bold tracking-tight text-white leading-none truncate">
                Eco-Nexa <span className="text-[#95D5B2]">AI</span>
              </p>
              <p className="text-[10.5px] text-[#B7E4C7]/80 font-medium mt-1 truncate">
                Enterprise SaaS Suite
              </p>
            </div>
          )}
        </Link>

        {/* Mobile close button */}
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-lg text-[#D8F3DC]/80 hover:text-white hover:bg-white/10"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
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
              <p className="px-3 mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#B7E4C7]/55 truncate">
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

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    title={isCompact ? item.label : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `group relative flex items-center rounded-xl text-[13.5px] font-medium transition-all ${
                        isCompact
                          ? 'justify-center p-2.5'
                          : `gap-3 px-3 py-2.5 ${
                              item.nested && showNestedIndent ? 'ml-4 pl-3' : ''
                            }`
                      } ${
                        isActive
                          ? 'bg-[#D8F3DC] text-[#1B4332] shadow-sm font-semibold'
                          : 'text-[#E8F4ED]/80 hover:text-white hover:bg-[#2D6A4F]/65'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            isActive ? 'text-[#1B4332]' : 'text-[#B7E4C7]/75 group-hover:text-white'
                          }`}
                          aria-hidden="true"
                        />
                        {!isCompact && <span className="truncate">{item.label}</span>}

                        {alertCount > 0 &&
                          (isCompact ? (
                            <span
                              className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ring-2 ring-[#1B4332] ${
                                item.to === '/water' ? 'bg-rose-400' : 'bg-amber-400'
                              }`}
                            />
                          ) : (
                            <span
                              className={`ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums ${
                                item.to === '/water'
                                  ? isActive
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-rose-400/25 text-rose-200'
                                  : isActive
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-amber-400/25 text-amber-200'
                              }`}
                            >
                              {alertCount}
                            </span>
                          ))}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className={`border-t border-white/10 space-y-2.5 shrink-0 ${isCompact ? 'p-2' : 'p-3.5'}`}>
        {roleCfg && !isCompact && (
          <div className="rounded-xl bg-[#D8F3DC]/12 border border-[#B7E4C7]/25 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <roleCfg.icon className="w-3.5 h-3.5 text-[#95D5B2] shrink-0" />
              <span className="text-[11px] font-semibold text-white truncate">
                {roleCfg.label}
              </span>
            </div>
            {user?.isDemo && (
              <span className="px-1.5 py-0.5 rounded bg-amber-300/20 text-amber-200 text-[9.5px] font-bold uppercase tracking-wide shrink-0">
                Demo
              </span>
            )}
          </div>
        )}

        <div
          className={`rounded-xl bg-[#133124] border border-white/10 flex items-center ${
            isCompact ? 'justify-center p-2.5' : 'justify-between gap-2 px-3 py-2.5'
          }`}
          title={isCompact ? `${health?.database === 'mysql' ? 'MySQL Live' : 'In-Memory Demo'} · ${socketConnected ? 'Socket Live' : 'Syncing'}` : undefined}
        >
          {isCompact ? (
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                socketConnected ? 'bg-[#52B788] animate-eco-pulse' : 'bg-amber-300'
              }`}
            />
          ) : (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <Database className="w-3.5 h-3.5 text-[#95D5B2] shrink-0" />
                <span className="text-[11px] font-medium text-[#E8F4ED]/90 truncate">
                  {health?.database === 'mysql' ? 'MySQL Live' : 'In-Memory Demo'}
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-[10.5px] font-semibold ${
                  socketConnected ? 'text-[#95D5B2]' : 'text-amber-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    socketConnected ? 'bg-[#52B788] animate-eco-pulse' : 'bg-amber-300'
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
          className={`hidden lg:flex w-full items-center rounded-xl border border-white/10 text-[#D8F3DC]/80 hover:text-white hover:bg-white/10 transition-colors ${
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
    <div className="min-h-screen flex bg-[#F5F7F6]">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:block lg:fixed lg:inset-y-0 lg:z-30 shadow-lg shadow-[#1B4332]/10 transition-[width] duration-250 ease-out no-print ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden no-print" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#0E241B]/50 backdrop-blur-[2px]"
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
        className={`flex-1 min-w-0 flex flex-col transition-[padding-left] duration-250 ease-out ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        }`}
      >
        {/* Top navigation bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-[#E3E8E5] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-xl text-[#4B5D55] hover:bg-[#EEF9F0] hover:text-[#1B4332] transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[15.5px] sm:text-lg font-bold text-[#12211B] tracking-tight truncate">
                {meta.title}
              </h1>
              <p className="hidden sm:block text-[11.5px] text-[#61736B] truncate">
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
              className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-xl border border-[#E3E8E5] bg-[#F8FAF9] hover:bg-[#EEF9F0] hover:border-[#B7E4C7] text-xs font-medium text-[#54675F] hover:text-[#1B4332] transition-colors"
            >
              <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Search...</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-[#D4DDD8] font-mono text-[10px] font-semibold text-[#61736B]">
                Ctrl K
              </kbd>
            </button>

            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border ${
                health?.ai_configured
                  ? 'bg-[#EEF9F0] text-[#1B4332] border-[#B7E4C7]'
                  : 'bg-[#F5F7F6] text-[#4B5D55] border-[#E3E8E5]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              {health?.ai_configured ? 'Gemini AI' : 'Smart Fallback'}
            </span>

            <button
              type="button"
              onClick={triggerRefresh}
              title="Refresh data"
              aria-label="Refresh campus data"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[#E3E8E5] bg-white text-xs font-semibold text-[#4B5D55] hover:bg-[#F5F7F6] hover:text-[#1B4332] transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <ThemeToggle />
            <NotificationDropdown />
            <ProfileDropdown />
          </div>
        </header>

        {/* Page content with smooth Framer Motion transition */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {backendOnline === false && <OfflineBanner onRetry={triggerRefresh} />}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
