import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  LayoutDashboard,
  Zap,
  Droplets,
  Recycle,
  Sparkles,
  Calculator,
  Cloud,
  Trophy,
  ClipboardCheck,
  Bell,
  LogIn,
  CornerDownLeft,
  AlertTriangle,
  Activity,
  Building2,
  Sun,
  Moon,
  MessageSquare,
  FileText,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { canAccessRoute } from '../lib/roles.js';

const COMMAND_ITEMS = [
  // Primary Pages
  { id: 'page-overview', group: 'Pages', label: 'Admin Panel (Overview)', hint: 'Main dashboard & live KPIs', route: '/', icon: LayoutDashboard, keywords: 'home dashboard overview main admin kpi' },
  { id: 'page-electricity', group: 'Pages', label: 'Electricity Tracking', hint: 'kWh usage, spikes & meter log', route: '/electricity', icon: Zap, keywords: 'electricity power kwh energy lab spike meter' },
  { id: 'page-water', group: 'Pages', label: 'Water Tracking', hint: 'Tank levels, wastage & leakages', route: '/water', icon: Droplets, keywords: 'water tank leak wastage liters litres' },
  { id: 'page-waste', group: 'Pages', label: 'Waste Management', hint: 'Wet, dry & recyclable logs', route: '/waste', icon: Recycle, keywords: 'waste garbage wet dry recycle dustbin' },
  { id: 'page-ai', group: 'Pages', label: 'AI Insights & Chat', hint: 'Suggestions, analysis, reports & chatbot', route: '/ai', icon: Sparkles, keywords: 'ai assistant gemini chat report suggestions analysis' },
  { id: 'page-impact', group: 'Pages', label: 'Impact Calculator', hint: 'Savings simulator & verified audits', route: '/impact', icon: Calculator, keywords: 'impact calculator savings co2 trees roi' },
  { id: 'page-carbon', group: 'Pages', label: 'Carbon Footprint Dashboard', hint: 'Est. CO₂e, factors & reduction opportunities', route: '/carbon', icon: Cloud, keywords: 'carbon footprint co2 emissions environment impact assumptions' },
  { id: 'page-leaderboard', group: 'Pages', label: 'Green Leaderboard', hint: 'Rankings, eco scores & rewards', route: '/leaderboard', icon: Trophy, keywords: 'leaderboard ranking green score badges rewards' },
  { id: 'page-actions', group: 'Pages', label: 'Actions & Issues', hint: 'Complaints, staff assign & history', route: '/actions', icon: ClipboardCheck, keywords: 'actions complaints tickets maintenance staff' },
  { id: 'page-notifications', group: 'Pages', label: 'Notification Center', hint: 'Alerts, unread inbox & history', route: '/notifications', icon: Bell, keywords: 'notifications alerts bell unread history live' },
  { id: 'page-settings', group: 'Pages', label: 'Admin Settings', hint: 'Backend status, auth mode & preferences', route: '/settings', icon: Sparkles, keywords: 'settings preferences backend api role' },

  // Dashboard Sections & Shortcuts
  { id: 'sec-alerts', group: 'Sections', label: 'Active Anomalies & Alerts', hint: 'Electricity spikes & water leakages', route: '/', icon: AlertTriangle, keywords: 'alerts anomalies spikes leakage warnings' },
  { id: 'sec-dept', group: 'Sections', label: 'Department Resource Usage', hint: 'CSE, MECH, ECE, CIVIL comparison', route: '/', icon: Building2, keywords: 'departments comparison cse mech ece civil' },
  { id: 'sec-activity', group: 'Sections', label: 'Recent Activities & Live Feed', hint: 'Socket.IO events & audit logs', route: '/', icon: Activity, keywords: 'activity feed socket live history logs' },
  { id: 'sec-chatbot', group: 'Sections', label: 'Ask Eco-Nexa AI Chatbot', hint: 'Live Q&A with campus telemetry', route: '/ai', icon: MessageSquare, keywords: 'chat bot ask question assistant' },
  { id: 'sec-report', group: 'Sections', label: 'Monthly Sustainability Report', hint: 'Generate & print executive report', route: '/ai', icon: FileText, keywords: 'report monthly print audit pdf' },

  // Account
  { id: 'acc-login', group: 'Account', label: 'Sign In / Switch Admin Role', hint: 'Main, Electricity, Water or Waste Admin', route: '/login', icon: LogIn, keywords: 'login signin switch role account auth', alwaysVisible: true },
];

export function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  // Filter items strictly by logged-in role permissions + theme action
  const availableItems = useMemo(() => {
    const allowed = COMMAND_ITEMS.filter(
      (item) => item.alwaysVisible || canAccessRoute(user?.role, item.route)
    );
    return [
      ...allowed,
      {
        id: 'action-theme',
        group: 'Preferences',
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        hint: 'Toggle interface theme',
        icon: isDark ? Sun : Moon,
        keywords: 'theme dark light mode appearance',
        action: () => toggleTheme(),
      },
    ];
  }, [user?.role, isDark, toggleTheme]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return availableItems;
    return availableItems.filter((item) =>
      `${item.label} ${item.hint} ${item.group} ${item.keywords}`.toLowerCase().includes(q)
    );
  }, [availableItems, query]);

  // Reset search & highlight when opened
  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  // Clamp active index if filtered list shrinks
  useEffect(() => {
    if (activeIndex >= filteredItems.length) {
      setActiveIndex(0);
    }
  }, [filteredItems.length, activeIndex]);

  // Scroll highlighted row into view
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const executeItem = useCallback(
    (item) => {
      if (!item) return;
      onClose?.();
      if (item.action) {
        item.action();
      } else if (item.route) {
        navigate(item.route);
      }
    },
    [navigate, onClose]
  );

  // Keyboard navigation while open
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) =>
          filteredItems.length > 0 ? (i + 1) % filteredItems.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) =>
          filteredItems.length > 0
            ? (i - 1 + filteredItems.length) % filteredItems.length
            : 0
        );
      } else if (e.key === 'Enter' && filteredItems[activeIndex]) {
        e.preventDefault();
        executeItem(filteredItems[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filteredItems, activeIndex, executeItem, onClose]);

  // Group filtered items for clean headings
  const grouped = useMemo(() => {
    const groups = [];
    let runningIdx = 0;
    const map = new Map();
    filteredItems.forEach((item) => {
      if (!map.has(item.group)) {
        const list = [];
        map.set(item.group, list);
        groups.push({ name: item.group, items: list });
      }
      map.get(item.group).push({ ...item, flatIdx: runningIdx++ });
    });
    return groups;
  }, [filteredItems]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Command Palette"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B0B14]/55 backdrop-blur-[3px]"
          />

          {/* Palette Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl bg-white rounded-2xl border border-[#34344A] shadow-[0_24px_64px_rgba(14,36,27,0.28)] overflow-hidden"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#25253A]">
              <Search className="w-[18px] h-[18px] text-[#94A3B8] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Search pages, sections, or actions..."
                aria-label="Search commands"
                aria-controls="command-palette-listbox"
                aria-activedescendant={filteredItems[activeIndex] ? `cmd-opt-${filteredItems[activeIndex].id}` : undefined}
                className="flex-1 bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="p-1 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1B1B30]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md border border-[#34344A] bg-[#0B0B14] text-[10px] font-mono font-semibold text-[#94A3B8]">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div
              ref={listRef}
              id="command-palette-listbox"
              role="listbox"
              className="max-h-[360px] overflow-y-auto p-2 space-y-3"
            >
              {grouped.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-semibold text-[#F8FAFC]">No matching pages found</p>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    Try searching &ldquo;Electricity&rdquo;, &ldquo;Water&rdquo;, &ldquo;Waste&rdquo;, &ldquo;AI&rdquo;, or &ldquo;Leaderboard&rdquo;.
                  </p>
                </div>
              ) : (
                grouped.map((group) => (
                  <div key={group.name}>
                    <p className="px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#94A3B8]">
                      {group.name}
                    </p>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = item.flatIdx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            id={`cmd-opt-${item.id}`}
                            type="button"
                            role="option"
                            aria-selected={active}
                            data-idx={item.flatIdx}
                            onMouseEnter={() => setActiveIndex(item.flatIdx)}
                            onClick={() => executeItem(item)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                              active
                                ? 'bg-[#211A35] text-white'
                                : 'text-[#CBD5E1] hover:bg-[#1B1B30]'
                            }`}
                          >
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                                active
                                  ? 'bg-[#7C3AED] text-white border-[#8B5CF6]'
                                  : 'bg-[#151525] text-[#94A3B8] border-[#29293E]'
                              }`}
                            >
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-semibold truncate">{item.label}</p>
                              <p className="text-[11px] text-[#94A3B8] truncate">{item.hint}</p>
                            </div>
                            {active && (
                              <CornerDownLeft className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2.5 border-t border-[#25253A] bg-[#151525] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#34344A] font-mono text-[10px]">↑</kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#34344A] font-mono text-[10px]">↓</kbd>
                  Navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#34344A] font-mono text-[10px]">↵</kbd>
                  Open
                </span>
              </div>
              <span>Showing role-accessible pages only</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
