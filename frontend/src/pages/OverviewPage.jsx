import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Droplets,
  FlaskConical,
  Radio,
  Recycle,
  RefreshCw,
  Server,
  ServerOff,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { formatDateTime, formatNumber } from '../lib/format.js';
import { getRoleConfig } from '../lib/roles.js';
import { Badge, priorityTone, statusTone } from '../components/ui/Badge.jsx';
import { EmptyState, LoadingState } from '../components/ui/EmptyState.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../components/ui/SeriesFilterBar.jsx';
import { GlassBubbleCard } from '../components/liquid-glass/GlassBubbleCard.jsx';
import { DataSourceSwitch } from '../components/DataSourceSwitch.jsx';
import { DepartmentEmptyState } from '../components/DepartmentEmptyState.jsx';

const GOLD = '#D4AF37';
const CHAMPAGNE = '#F2DFA8';
const BRONZE = '#A77C16';
const SLATE_GOLD = '#8C836B';
// Elegant ~10–15% rose-gold tint reserved strictly for circular progress indicators
const ROSE_GOLD_PRIMARY = '#E7BF79';
const ROSE_GOLD_MID = '#DDA5AD';
const ROSE_GOLD_HIGHLIGHT = '#F0D0D0';

const CARD_LIFT_TRANSITION =
  'transform 250ms cubic-bezier(0.22, 1, 0.36, 1), border-color 250ms ease, box-shadow 250ms ease';

const ACTIVE_CARD_TRANSFORM = 'translate3d(0, -8px, 0) scale(1.01)';
const IDLE_CARD_TRANSFORM = 'translate3d(0, 0, 0) scale(1)';

function getActiveCardAccent(isPulse) {
  return isPulse
    ? {
        borderColor: 'rgba(0, 229, 255, 0.58)',
        boxShadow:
          '0 20px 42px rgba(0, 0, 0, 0.52), 0 0 24px rgba(0, 229, 255, 0.18)',
      }
    : {
        borderColor: 'rgba(221, 165, 173, 0.58)',
        boxShadow:
          '0 20px 42px rgba(0, 0, 0, 0.52), 0 0 24px rgba(231, 191, 121, 0.18), 0 0 14px rgba(221, 165, 173, 0.18)',
      };
}

function isNestedClickTarget(event) {
  const target = event?.target;
  const current = event?.currentTarget;
  if (!(target instanceof Element) || !(current instanceof Element)) return false;
  const hit = target.closest('a, button, input, select, textarea, [role="switch"], [data-card-item="true"]');
  return Boolean(hit && hit !== current);
}

function useInViewOnce(ref) {
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (visible) return undefined;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, visible]);

  return visible;
}

function GoldProgressRing({
  value = 0,
  label,
  sublabel,
  unit = '%',
  size = 104,
  palette,
  isPulse = false,
  durationMs = 2050,
  loading = false,
  isActive = false,
  onSelect,
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const reducedMotion = useReducedMotion();
  const containerRef = useRef(null);
  const progressCircleRef = useRef(null);
  const numberRef = useRef(null);
  const displayedRef = useRef(0);
  const isVisible = useInViewOnce(containerRef);

  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const gradId = `ring-${label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;

  // Independent rAF animation keeping SVG strokeDashoffset and center percentage strictly synchronized
  useEffect(() => {
    const circle = progressCircleRef.current;
    const numEl = numberRef.current;
    if (!circle || !numEl) return undefined;

    const applyValue = (currentVal) => {
      const safe = Math.max(0, Math.min(100, currentVal));
      displayedRef.current = safe;
      const offset = circumference - (safe / 100) * circumference;
      circle.style.strokeDashoffset = String(offset);
      numEl.textContent = formatNumber(Math.round(safe), 0);
    };

    if (loading || !isVisible) {
      applyValue(0);
      return undefined;
    }

    if (reducedMotion || clamped === 0) {
      applyValue(clamped);
      return undefined;
    }

    const startVal = displayedRef.current > 0 && Math.abs(displayedRef.current - clamped) > 0.2
      ? displayedRef.current
      : 0;
    const delta = clamped - startVal;
    const duration = Math.max(1800, Math.min(2500, durationMs));
    let rafId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Smooth cubic ease-out: gradually counts 1%, 2%, 3%... and settles gently at target
      const eased = 1 - Math.pow(1 - t, 3);
      applyValue(startVal + delta * eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        applyValue(clamped);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [clamped, circumference, durationMs, isVisible, loading, reducedMotion]);

  const stopStart = isPulse ? palette.deep : ROSE_GOLD_PRIMARY;
  const stopMid = isPulse ? palette.primary : ROSE_GOLD_MID;
  const stopHighlight = isPulse ? palette.secondary : ROSE_GOLD_HIGHLIGHT;
  const ringGlow = isPulse ? 'rgba(0, 229, 255, 0.34)' : 'rgba(221, 165, 173, 0.34)';
  const ringTrack = isPulse ? palette.track : 'rgba(231, 191, 121, 0.14)';
  return (
    <button
      ref={containerRef}
      type="button"
      data-card-item="true"
      data-active={isActive ? 'true' : 'false'}
      aria-pressed={isActive}
      aria-label={`${label}, ${formatNumber(Math.round(clamped), 0)}${unit}`}
      onClick={(e) => {
        e.stopPropagation();
        playGlassBubbleSound();
        onSelect?.();
      }}
      className="dashboard-lift-card flex w-full flex-col items-center rounded-2xl border border-[#D4AF37]/16 bg-black/32 p-3.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DDA5AD]/55 cursor-pointer"
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          aria-hidden="true"
          style={{ transform: 'rotate(-90deg)' }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={stopStart} />
              <stop offset="55%" stopColor={stopMid} />
              <stop offset="100%" stopColor={stopHighlight} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringTrack}
            strokeWidth={stroke}
          />
          <circle
            ref={progressCircleRef}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
            style={{
              filter: `drop-shadow(0 0 5px ${ringGlow})`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="inline-flex items-baseline text-[19px] font-extrabold text-[#FAF7F0] tabular-nums leading-none tracking-tight">
            <span ref={numberRef}>0</span>
            <span className="ml-0.5 text-[11px] font-semibold text-[#F0D0D0]">{unit}</span>
          </span>
        </div>
      </div>
      <p className="mt-2.5 text-xs font-semibold text-[#F8F6F0] leading-tight">{label}</p>
      {sublabel && <p className="mt-0.5 text-[10px] text-[#A6A297] truncate max-w-full">{sublabel}</p>}
    </button>
  );
}

function GoldKpiCard({
  label,
  value,
  unit,
  icon: Icon,
  sublabel,
  badge,
  badgeTone = 'gold',
  loading,
  isActive = false,
  isPulse = false,
  onSelect,
}) {
  const badgeCls = {
    gold: 'border-[#D4AF37]/35 bg-[#D4AF37]/12 text-[#F2DFA8]',
    danger: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
    muted: 'border-white/15 bg-white/5 text-[#D4CFC0]',
  }[badgeTone] || 'border-[#D4AF37]/35 bg-[#D4AF37]/12 text-[#F2DFA8]';

  const activeAccent = getActiveCardAccent(isPulse);
  const activeStyle = {
    transform: isActive ? ACTIVE_CARD_TRANSFORM : IDLE_CARD_TRANSFORM,
    transition: CARD_LIFT_TRANSITION,
    borderColor: isActive ? activeAccent.borderColor : undefined,
    boxShadow: isActive ? activeAccent.boxShadow : undefined,
  };

  return (
    <div
      role="button"
      tabIndex={0}
      data-card-item="true"
      aria-pressed={isActive}
      onClick={(e) => {
        if (isNestedClickTarget(e)) return;
        playGlassBubbleSound();
        onSelect?.();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          playGlassBubbleSound();
          onSelect?.();
        }
      }}
      className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 cursor-pointer"
    >
      <GlassBubbleCard
        interactive={false}
        sound={false}
        data-active={isActive ? 'true' : 'false'}
        className="dashboard-lift-card p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#A8A396] leading-snug">
              {label}
            </p>
            {loading ? (
              <div className="mt-3 h-8 w-28 rounded-lg bg-[#D4AF37]/10 animate-pulse" />
            ) : (
              <div className="mt-2.5 flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[28px] font-extrabold tracking-tight text-[#FAF7F0] tabular-nums leading-none">
                  {typeof value === 'string' && /^-?[\d,]+(?:\.\d+)?$/.test(value)
                    ? <AnimatedKpiValue value={value} duration={1600} />
                    : value}
                </span>
                {unit && <span className="text-xs font-semibold text-[#D4AF37]">{unit}</span>}
              </div>
            )}
          </div>
          <span className="w-11 h-11 rounded-xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#D4AF37]/18 to-[#D4AF37]/5 text-[#F2DFA8] flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(212,175,55,0.12)]">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-4 pt-3 border-t border-[#D4AF37]/12 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] text-[#9E9B90] truncate">{sublabel}</span>
          {badge && (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10.5px] font-semibold whitespace-nowrap ${badgeCls}`}>
              {badge}
            </span>
          )}
        </div>
      </GlassBubbleCard>
    </div>
  );
}

function AnimatedKpiValue({ value, duration = 1600 }) {
  const reducedMotion = useReducedMotion();
  const numberText = String(value);
  const target = Number(numberText.replaceAll(',', ''));
  const decimals = numberText.split('.')[1]?.length || 0;
  const spanRef = useRef(null);
  const currentRef = useRef(0);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || !Number.isFinite(target)) return undefined;

    if (reducedMotion || duration <= 0) {
      currentRef.current = target;
      el.textContent = formatNumber(target, decimals);
      return undefined;
    }

    const startVal = currentRef.current;
    const delta = target - startVal;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + delta * eased;
      currentRef.current = next;
      el.textContent = formatNumber(next, decimals);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        el.textContent = formatNumber(target, decimals);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [decimals, duration, reducedMotion, target]);

  return (
    <span ref={spanRef} aria-label={numberText} className="tabular-nums">
      {reducedMotion ? numberText : formatNumber(0, decimals)}
    </span>
  );
}

function SectionCard({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className = '',
  isActive = false,
  isPulse = false,
  onSelect,
  disableLift = false,
}) {
  const clickable = typeof onSelect === 'function' && !disableLift;

  return (
    <div
      data-section-active={isActive ? 'true' : 'false'}
      data-active={isActive && !disableLift ? 'true' : 'false'}
      onClick={
        clickable
          ? (e) => {
              if (isNestedClickTarget(e)) return;
              onSelect();
            }
          : undefined
      }
      className={`gold-glass-card dashboard-lift-card rounded-2xl p-5 min-w-0 max-w-full ${disableLift ? 'dashboard-lift-card--container' : ''} ${clickable ? 'cursor-pointer' : ''} ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          {Icon && (
            <span className="w-9 h-9 rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#F2DFA8] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-bold text-[#F8F6F0] tracking-tight truncate">{title}</h3>
            {subtitle && <p className="text-[11px] text-[#9E9B90] mt-0.5 truncate">{subtitle}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </div>
  );
}

export function OverviewPage() {
  const { user } = useAuth();
  const { isPulse } = useTheme();
  const reducedMotion = useReducedMotion();
  const [activeCardId, setActiveCardId] = useState(null);
  const toggleActiveCard = useCallback((cardId) => {
    setActiveCardId((prev) => (prev === cardId ? null : cardId));
  }, []);
  const palette = isPulse
    ? {
        primary: '#00E5FF',
        secondary: '#00B8D4',
        deep: '#008BA3',
        muted: '#4A7385',
        track: 'rgba(0,229,255,0.14)',
        grid: 'rgba(0,229,255,0.09)',
        glow: 'rgba(0,229,255,0.42)',
        axis: '#82929E',
        danger: '#FF5C6C',
      }
    : {
        primary: GOLD,
        secondary: CHAMPAGNE,
        deep: BRONZE,
        muted: SLATE_GOLD,
        track: 'rgba(212,175,55,0.14)',
        grid: 'rgba(212,175,55,0.12)',
        glow: 'rgba(212,175,55,0.40)',
        axis: '#A8A396',
        danger: '#FB7185',
      };
  const {
    health,
    departments,
    overview: demoOverview,
    isDepartmentMode,
    departmentDashboard,
    departmentLoading,
    backendOnline,
    socketConnected,
    lastStreamAt,
    liveEvents,
    refreshTick,
    triggerRefresh,
  } = useCampus();

  const overview = isDepartmentMode ? departmentDashboard?.overview : demoOverview;

  const roleCfg = user ? getRoleConfig(user.role) : null;
  const isMainAdmin = !user || user.role === 'main_admin';
  const showSimulatedTag = health?.database !== 'mysql';

  const [now, setNow] = useState(() => new Date());
  const [wasteBarSeries, setWasteBarSeries] = useState('wet');
  const [weeklyBarSeries, setWeeklyBarSeries] = useState('electricity');
  const [demoElectricity, setDemoElectricity] = useState([]);
  const [demoWater, setDemoWater] = useState([]);
  const [demoWaste, setDemoWaste] = useState([]);
  const [demoTanks, setDemoTanks] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [actionHistory, setActionHistory] = useState([]);
  const [demoLeaderboard, setDemoLeaderboard] = useState([]);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState('');
  const aiLoadedRef = useRef(false);

  const electricity = isDepartmentMode ? (departmentDashboard?.electricity || []) : demoElectricity;
  const water = isDepartmentMode ? (departmentDashboard?.water || []) : demoWater;
  const waste = isDepartmentMode ? (departmentDashboard?.waste || []) : demoWaste;
  const tanks = isDepartmentMode ? (departmentDashboard?.water || []) : demoTanks;
  const leaderboard = isDepartmentMode ? (departmentDashboard?.leaderboard || []) : demoLeaderboard;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const loadAll = useCallback(() => {
    if (isDepartmentMode) {
      setLoading(departmentLoading);
      setError('');
      setComplaints([]);
      setActionHistory([]);
      setAiSuggestions([]);
      setHasLoadedOnce(true);
      return;
    }

    setLoading(true);
    setError('');
    Promise.all([
      api.getElectricity(),
      api.getWater(),
      api.getWaste(),
      api.getWaterTanks(),
      api.getComplaints(),
      api.getActionHistory(),
      api.getLeaderboard(),
      aiLoadedRef.current
        ? Promise.resolve(null)
        : api.getAiSuggestions().catch(() => ({ data: null })),
    ])
      .then(([eRes, wRes, wsRes, tRes, cRes, hRes, lRes, aiRes]) => {
        setDemoElectricity(eRes.data || []);
        setDemoWater(wRes.data || []);
        setDemoWaste(wsRes.data || []);
        setDemoTanks(tRes.data || []);
        setComplaints(cRes.data || []);
        setActionHistory(hRes.data || []);
        setDemoLeaderboard(lRes.data || []);
        setHasLoadedOnce(true);
        if (aiRes !== null) {
          aiLoadedRef.current = true;
          const rawSuggestions =
            aiRes?.data?.suggestions ||
            aiRes?.data?.recommendations ||
            aiRes?.data?.recommended_actions ||
            [];
          setAiSuggestions(Array.isArray(rawSuggestions) ? rawSuggestions : []);
        }
      })
      .catch((err) => setError(err.message || 'Unable to load live campus data.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshTick, isDepartmentMode, departmentDashboard, departmentLoading]);

  // Role-aware data access indicator
  const canSeeElectricity = isMainAdmin || user?.role === 'electricity_admin';
  const canSeeWater = isMainAdmin || user?.role === 'water_admin';
  const canSeeWaste = isMainAdmin || user?.role === 'waste_admin';

  // Real aggregated totals from backend
  const totalKwh = Number(overview?.electricity?.total_kwh || 0);
  const elecAlertsCount = Number(overview?.electricity?.unusual_alerts_count || 0);
  const totalWaterL = Number(overview?.water?.total_liters_consumed || 0);
  const totalWaterWastedL = Number(overview?.water?.total_liters_wasted || 0);
  const waterLeakCount = Number(overview?.water?.leakage_alerts_count || 0);
  const totalWetKg = Number(overview?.waste?.total_wet_kg || 0);
  const totalDryKg = Number(overview?.waste?.total_dry_kg || 0);
  const totalRecycledKg = Number(overview?.waste?.total_recyclable_kg || 0);
  const totalWasteKg = totalWetKg + totalDryKg;
  const showKpiSkeleton = loading && !hasLoadedOnce;

  const avgEcoScore = useMemo(() => {
    if (!leaderboard.length) return null;
    const sum = leaderboard.reduce((acc, r) => acc + Number(r.total_eco_score || 0), 0);
    return +(sum / leaderboard.length).toFixed(1);
  }, [leaderboard]);

  // Gold circular ring percentages (strictly derived from real backend data)
  const recyclingRate = useMemo(() => {
    const denom = totalWasteKg + totalRecycledKg;
    return denom > 0 ? Math.min(100, (totalRecycledKg / denom) * 100) : 0;
  }, [totalWasteKg, totalRecycledKg]);

  const avgTankLevel = useMemo(() => {
    if (!tanks.length) return 0;
    const sum = tanks.reduce((acc, t) => acc + Number(t.tank_level_percent || 0), 0);
    return Math.min(100, sum / tanks.length);
  }, [tanks]);

  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const openComplaints = complaints.filter((c) => c.status !== 'Resolved');
  const ticketResolutionRate = complaints.length > 0 ? (resolvedCount / complaints.length) * 100 : 0;
  const topEcoScore = leaderboard.length > 0 ? Number(leaderboard[0]?.total_eco_score || 0) : 0;

  // Chart 1: Electricity Consumption Graph (actual vs baseline by room/reading)
  const elecSeries = useMemo(() => {
    return electricity.slice(0, 8).map((r) => ({
      name: `${r.department_code || ''} ${r.room_number || ''}`.trim() || r.record_date,
      actual: Number(r.kwh_used || 0),
      baseline: Number(r.baseline_kwh || 0),
    }));
  }, [electricity]);

  // Chart 2: Water Usage Graph (by tank / record)
  const waterSeries = useMemo(() => {
    return water.slice(0, 8).map((r) => ({
      name: r.tank_name || r.record_date || `#${r.id}`,
      liters: Number(r.liters_consumed || 0),
      wasted: Number(r.liters_wasted || 0),
    }));
  }, [water]);

  // Chart 3: Waste Management Graph (grouped by department from live records)
  const wasteDeptSeries = useMemo(() => {
    const map = new Map();
    departments.forEach((d) => {
      map.set(d.id, { dept: d.code, wet: 0, dry: 0, recyclable: 0 });
    });
    waste.forEach((r) => {
      const entry = map.get(Number(r.department_id));
      if (!entry) return;
      entry.wet = +(entry.wet + Number(r.wet_waste_kg || 0)).toFixed(1);
      entry.dry = +(entry.dry + Number(r.dry_waste_kg || 0)).toFixed(1);
      entry.recyclable = +(entry.recyclable + Number(r.recyclable_kg || 0)).toFixed(1);
    });
    return Array.from(map.values());
  }, [departments, waste]);

  // Chart 4: Weekly Activity Bar Chart (real counts by record date from backend!)
  const weeklyActivity = useMemo(() => {
    const map = new Map();
    const bump = (rawDate, key) => {
      if (!rawDate) return;
      const day = String(rawDate).slice(0, 10);
      if (!map.has(day)) {
        const dt = new Date(`${day}T00:00:00`);
        const label = Number.isNaN(dt.getTime())
          ? day.slice(5)
          : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        map.set(day, { date: day, label, electricity: 0, water: 0, waste: 0, actions: 0 });
      }
      map.get(day)[key] += 1;
    };
    electricity.forEach((r) => bump(r.record_date || r.created_at, 'electricity'));
    water.forEach((r) => bump(r.record_date || r.created_at, 'water'));
    waste.forEach((r) => bump(r.record_date || r.created_at, 'waste'));
    complaints.forEach((c) => bump(c.created_at, 'actions'));
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);
  }, [electricity, water, waste, complaints]);

  // Chart 5: Sustainability Performance Chart (backend leaderboard scores)
  const sustainabilitySeries = useMemo(() => {
    return leaderboard.slice(0, 6).map((row) => ({
      dept: row.department_code || row.department_name?.slice(0, 6) || `D${row.id}`,
      score: Number(row.total_eco_score || 0),
      electricity: Number(row.electricity_score || 0),
      water: Number(row.water_score || 0),
      waste: Number(row.waste_score || 0),
    }));
  }, [leaderboard]);

  // Department-wise performance table
  const deptPerformance = useMemo(() => {
    const map = new Map();
    departments.forEach((d) => {
      map.set(d.id, {
        id: d.id,
        code: d.code,
        name: d.name,
        kwh: 0,
        liters: 0,
        wasteKg: 0,
        score: null,
      });
    });
    electricity.forEach((r) => {
      const e = map.get(Number(r.department_id));
      if (e) e.kwh = +(e.kwh + Number(r.kwh_used || 0)).toFixed(1);
    });
    water.forEach((r) => {
      const e = map.get(Number(r.department_id));
      if (e) e.liters = +(e.liters + Number(r.liters_consumed || 0)).toFixed(1);
    });
    waste.forEach((r) => {
      const e = map.get(Number(r.department_id));
      if (e) e.wasteKg = +(e.wasteKg + Number(r.wet_waste_kg || 0) + Number(r.dry_waste_kg || 0)).toFixed(1);
    });
    leaderboard.forEach((l) => {
      const match = Array.from(map.values()).find(
        (d) =>
          Number(d.id) === Number(l.department_id) ||
          d.code === l.department_code ||
          d.name === l.department_name
      );
      if (match) match.score = Number(l.total_eco_score || 0);
    });
    const allDepts = Array.from(map.values());
    if (isDepartmentMode) {
      const submittedIds = new Set((departmentDashboard?.records || []).map((r) => Number(r.department_id)));
      return allDepts.filter((d) => submittedIds.has(Number(d.id)));
    }
    return allDepts;
  }, [departments, electricity, water, waste, leaderboard, isDepartmentMode, departmentDashboard]);

  // Recent Alerts (strictly from real backend overview)
  const recentAlerts = useMemo(() => {
    const list = [];
    if (canSeeElectricity) {
      (overview?.electricity?.alerts || []).forEach((a) => {
        list.push({
          id: `e-${a.id}`,
          kind: 'Electricity',
          severity: 'Warning',
          title: `${a.department_code || 'Dept'} · ${a.room_number}`,
          detail: a.alert_message || `High usage: ${formatNumber(a.kwh_used)} kWh`,
          to: '/electricity',
        });
      });
    }
    if (canSeeWater) {
      (overview?.water?.alerts || []).forEach((w) => {
        list.push({
          id: `w-${w.id}`,
          kind: 'Water',
          severity: 'Critical',
          title: `${w.department_code || 'Dept'} · ${w.tank_name}`,
          detail: `Leakage detected — ${formatNumber(w.liters_wasted)} L wasted (${w.tank_level_percent}% tank)`,
          to: '/water',
        });
      });
    }
    return list.slice(0, 5);
  }, [overview, canSeeElectricity, canSeeWater]);

  // Recent Activities (Socket.IO live events + backend action audit history)
  const recentActivities = useMemo(() => {
    const filteredLive = isDepartmentMode
      ? liveEvents.filter((ev) => ev.type === 'department')
      : liveEvents;
    const liveMapped = filteredLive.slice(0, 3).map((ev) => ({
      id: `live-${ev.id}`,
      actor: isDepartmentMode ? 'Department Submission' : 'Live Sensor',
      title: ev.title,
      detail: ev.detail,
      at: ev.at,
      isLive: true,
    }));
    const historyMapped = isDepartmentMode
      ? []
      : actionHistory.slice(0, 5).map((h) => ({
          id: `hist-${h.id}`,
          actor: h.updated_by || 'System',
          title: `Ticket #${h.complaint_id} → ${h.new_status}`,
          detail: h.remarks || 'Status updated',
          at: h.created_at,
          isLive: false,
        }));
    return [...liveMapped, ...historyMapped].slice(0, 6);
  }, [liveEvents, actionHistory, isDepartmentMode]);

  // Sustainability Goals (transparent targets vs real backend progress)
  const goals = [
    {
      title: 'Waste Diversion & Recycling',
      actual: recyclingRate,
      target: 60,
      note: `${formatNumber(totalRecycledKg, 1)} kg recycled of ${formatNumber(totalWasteKg + totalRecycledKg, 1)} kg logged`,
    },
    {
      title: 'Maintenance Ticket Closure',
      actual: ticketResolutionRate,
      target: 85,
      note: `${resolvedCount} of ${complaints.length} complaints resolved`,
    },
    {
      title: 'Water Tank Reserve Health',
      actual: avgTankLevel,
      target: 75,
      note: `${tanks.length} monitored tank${tanks.length === 1 ? '' : 's'} average level`,
    },
    {
      title: 'Campus Eco Score Benchmark',
      actual: avgEcoScore ?? 0,
      target: 80,
      note: avgEcoScore !== null ? `Average backend score: ${formatNumber(avgEcoScore, 1)} / 100` : 'Awaiting backend rankings',
    },
  ];

  const dateLabel = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const timeLabel = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (error) {
    return (
      <div className="gold-glass-card rounded-2xl p-8">
        <EmptyState
          icon={ServerOff}
          title="Could not load dashboard metrics"
          description={error}
          action={
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/15 px-4 py-2 text-xs font-semibold text-[#F2DFA8] hover:bg-[#D4AF37]/25"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0 max-w-full overflow-x-clip">
      {/* Top Hero Greeting Section */}
      <div className="gold-glass-card dashboard-lift-card relative overflow-hidden rounded-3xl p-5 sm:p-6">
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#D4AF37]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2DFA8]">
                <Sparkles className="w-3 h-3 text-[#D4AF37]" aria-hidden="true" />
                Good Morning, {user?.name || 'Admin'}
              </span>
              {isDepartmentMode ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <Database className="w-3 h-3" aria-hidden="true" />
                  Department Data
                </span>
              ) : showSimulatedTag ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <FlaskConical className="w-3 h-3" aria-hidden="true" />
                  DummySensor Data
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F2DFA8]">
                  <Radio className="w-3 h-3" aria-hidden="true" />
                  Live Backend
                </span>
              )}
              {roleCfg && !isMainAdmin && (
                <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-[#D4CFC0]">
                  Scope: {roleCfg.label}
                </span>
              )}
            </div>

            <h2 className="login-gold-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              Eco-Nexa AI Dashboard
            </h2>
            <p className="text-xs text-[#A8A396] max-w-2xl">
              Real-time campus sustainability command view powered by backend REST APIs and live Socket.IO telemetry streams.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <DataSourceSwitch />
            <div className="rounded-2xl border border-[#D4AF37]/20 bg-black/40 px-4 py-2.5 text-right">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F2DFA8] tabular-nums">
                <CalendarClock className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                {timeLabel}
              </p>
              <p className="text-[10.5px] text-[#9E9B90] mt-0.5">{dateLabel}</p>
            </div>

            <button
              type="button"
              onClick={triggerRefresh}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#D4AF37]/50 bg-gradient-to-br from-[#D4AF37] to-[#A77C16] px-4 py-3 text-xs font-bold text-[#111414] shadow-[0_0_24px_rgba(212,175,55,0.22)] hover:brightness-105 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Refresh Live
            </button>
          </div>
        </div>
      </div>

      {/* 4 Overview KPI Cards */}
      {isDepartmentMode && !departmentLoading && !departmentDashboard?.hasData ? (
        <DepartmentEmptyState section="Campus Overview" />
      ) : (
        <>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <GoldKpiCard
          label="Total Electricity"
          value={canSeeElectricity ? formatNumber(totalKwh, 1) : 'Restricted'}
          unit={canSeeElectricity ? 'kWh' : ''}
          icon={Zap}
          loading={showKpiSkeleton}
          isPulse={isPulse}
          isActive={activeCardId === 'kpi-electricity'}
          onSelect={() => toggleActiveCard('kpi-electricity')}
          sublabel={canSeeElectricity ? `${electricity.length} backend meter records` : 'Outside assigned role'}
          badge={
            canSeeElectricity
              ? elecAlertsCount > 0
                ? `${elecAlertsCount} spike${elecAlertsCount > 1 ? 's' : ''}`
                : 'Normal'
              : 'Locked'
          }
          badgeTone={canSeeElectricity && elecAlertsCount > 0 ? 'gold' : 'muted'}
        />

        <GoldKpiCard
          label="Total Water"
          value={canSeeWater ? formatNumber(totalWaterL, 0) : 'Restricted'}
          unit={canSeeWater ? 'L' : ''}
          icon={Droplets}
          loading={showKpiSkeleton}
          isPulse={isPulse}
          isActive={activeCardId === 'kpi-water'}
          onSelect={() => toggleActiveCard('kpi-water')}
          sublabel={canSeeWater ? `${formatNumber(totalWaterWastedL, 0)} L wasted · ${tanks.length} tanks` : 'Outside assigned role'}
          badge={
            canSeeWater
              ? waterLeakCount > 0
                ? `${waterLeakCount} leakage`
                : 'Healthy'
              : 'Locked'
          }
          badgeTone={canSeeWater && waterLeakCount > 0 ? 'danger' : 'gold'}
        />

        <GoldKpiCard
          label="Total Waste"
          value={canSeeWaste ? formatNumber(totalWasteKg, 1) : 'Restricted'}
          unit={canSeeWaste ? 'kg' : ''}
          icon={Recycle}
          loading={showKpiSkeleton}
          isPulse={isPulse}
          isActive={activeCardId === 'kpi-waste'}
          onSelect={() => toggleActiveCard('kpi-waste')}
          sublabel={
            canSeeWaste
              ? `Wet ${formatNumber(totalWetKg, 1)} · Dry ${formatNumber(totalDryKg, 1)} kg`
              : 'Outside assigned role'
          }
          badge={canSeeWaste ? `${formatNumber(totalRecycledKg, 1)} kg recycled` : 'Locked'}
          badgeTone="gold"
        />

        <GoldKpiCard
          label="Sustainability Score"
          value={avgEcoScore !== null ? formatNumber(avgEcoScore, 1) : '—'}
          unit="/ 100"
          icon={Award}
          loading={loading}
          isPulse={isPulse}
          isActive={activeCardId === 'kpi-score'}
          onSelect={() => toggleActiveCard('kpi-score')}
          sublabel={
            leaderboard.length > 0
              ? `Avg across ${leaderboard.length} ranked dept${leaderboard.length > 1 ? 's' : ''}`
              : 'No backend ranking rows'
          }
          badge={leaderboard[0]?.department_code ? `Lead: ${leaderboard[0].department_code}` : 'Backend'}
          badgeTone="gold"
        />
      </div>

      {/* Primary Charts Row: Electricity, Water & Waste (All Gold Palette) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <SectionCard
          title="Electricity Consumption Graph"
          subtitle="Actual kWh vs baseline from /api/electricity"
          icon={Zap}
          isPulse={isPulse}
          isActive={activeCardId === 'chart-elec'}
          onSelect={() => toggleActiveCard('chart-elec')}
          action={
            <Link to="/electricity" className="text-[11px] font-semibold text-[#F2DFA8] hover:text-white inline-flex items-center gap-1">
              Details <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <LoadingState label="Loading electricity..." />
          ) : !canSeeElectricity || elecSeries.length === 0 ? (
            <EmptyState icon={Zap} title="No electricity series" description="No readings accessible for your role." />
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={elecSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="goldElecGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={palette.primary} stopOpacity={0.40} />
                      <stop offset="95%" stopColor={palette.primary} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} />
                  <XAxis dataKey="name" tick={{ fill: palette.axis, fontSize: 10 }} />
                  <YAxis tick={{ fill: palette.axis, fontSize: 10 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="actual"
                    name="Actual kWh"
                    stroke={palette.primary}
                    strokeWidth={2.2}
                    fill="url(#goldElecGrad)"
                    isAnimationActive={!reducedMotion}
                    animationDuration={1800}
                    animationEasing="ease-out"
                  />
                  <Line
                    type="monotone"
                    dataKey="baseline"
                    name="Baseline kWh"
                    stroke={palette.secondary}
                    strokeDasharray="4 4"
                    strokeWidth={1.6}
                    dot={false}
                    isAnimationActive={!reducedMotion}
                    animationDuration={1900}
                    animationEasing="ease-out"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Water Usage Graph"
          subtitle="Consumed & wasted litres from /api/water"
          icon={Droplets}
          isPulse={isPulse}
          isActive={activeCardId === 'chart-water'}
          onSelect={() => toggleActiveCard('chart-water')}
          action={
            <Link to="/water" className="text-[11px] font-semibold text-[#F2DFA8] hover:text-white inline-flex items-center gap-1">
              Details <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <LoadingState label="Loading water usage..." />
          ) : !canSeeWater || waterSeries.length === 0 ? (
            <EmptyState icon={Droplets} title="No water series" description="No readings accessible for your role." />
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={waterSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="goldWaterGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={palette.secondary} stopOpacity={0.38} />
                      <stop offset="95%" stopColor={palette.secondary} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} />
                  <XAxis dataKey="name" tick={{ fill: palette.axis, fontSize: 10 }} />
                  <YAxis tick={{ fill: palette.axis, fontSize: 10 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="liters"
                    name="Consumed (L)"
                    stroke={palette.secondary}
                    strokeWidth={2.2}
                    fill="url(#goldWaterGrad)"
                    isAnimationActive={!reducedMotion}
                    animationDuration={1850}
                    animationEasing="ease-out"
                  />
                  <Line
                    type="monotone"
                    dataKey="wasted"
                    name="Wasted (L)"
                    stroke={palette.danger}
                    strokeWidth={1.8}
                    dot={{ r: 2.5 }}
                    isAnimationActive={!reducedMotion}
                    animationDuration={1950}
                    animationEasing="ease-out"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Waste Management Graph"
          subtitle="Wet, dry & recyclable kg from /api/waste"
          icon={Recycle}
          isPulse={isPulse}
          isActive={activeCardId === 'chart-waste'}
          onSelect={() => toggleActiveCard('chart-waste')}
          action={
            <Link to="/waste" className="text-[11px] font-semibold text-[#F2DFA8] hover:text-white inline-flex items-center gap-1">
              Details <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <LoadingState label="Loading waste data..." />
          ) : !canSeeWaste || wasteDeptSeries.length === 0 ? (
            <EmptyState icon={Recycle} title="No waste series" description="No readings accessible for your role." />
          ) : (
            <div className="space-y-2.5">
              <div className="h-[215px] w-full" data-chart-stage="illumination-ready">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={wasteDeptSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                    <XAxis dataKey="dept" tick={{ fill: palette.axis, fontSize: 10 }} />
                    <YAxis tick={{ fill: palette.axis, fontSize: 10 }} />
                    <Tooltip cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }} />
                    <Legend wrapperStyle={{ fontSize: '10.5px' }} />
                    {wasteBarSeries === 'wet' && (
                      <Bar
                        dataKey="wet"
                        name="Wet (kg)"
                        fill="#20D6A0"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={!reducedMotion}
                        animationDuration={1650}
                        animationEasing="ease-out"
                      />
                    )}
                    {wasteBarSeries === 'dry' && (
                      <Bar
                        dataKey="dry"
                        name="Dry (kg)"
                        fill="#FFB547"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={!reducedMotion}
                        animationDuration={1650}
                        animationEasing="ease-out"
                      />
                    )}
                    {wasteBarSeries === 'recyclable' && (
                      <Bar
                        dataKey="recyclable"
                        name="Recycled (kg)"
                        fill="#F472B6"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={!reducedMotion}
                        animationDuration={1650}
                        animationEasing="ease-out"
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <SeriesFilterBar
                items={[
                  { id: 'wet', label: 'Green · Wet', color: '#20D6A0' },
                  { id: 'dry', label: 'Yellow · Dry', color: '#FFB547' },
                  { id: 'recyclable', label: 'Pink · Recycled', color: '#F472B6' },
                ]}
                selectedId={wasteBarSeries}
                onSelect={(id) => setWasteBarSeries(resolveSingleSelection(id, ['wet', 'dry', 'recyclable']))}
                ariaLabel="Select overview waste colour"
              />
            </div>
          )}
        </SectionCard>
      </div>

      {/* Row 2: Weekly Activity Bar Chart + Circular Progress Rings + Sustainability Performance */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard
          title="Weekly Activity Bar Chart"
          subtitle="Backend telemetry & ticket records grouped by date"
          icon={BarChart3}
          isPulse={isPulse}
          isActive={activeCardId === 'chart-weekly'}
          onSelect={() => toggleActiveCard('chart-weekly')}
          className="xl:col-span-4"
        >
          {loading ? (
            <LoadingState label="Loading activity..." />
          ) : weeklyActivity.length === 0 ? (
            <EmptyState icon={BarChart3} title="No dated activity yet" description="Submit readings to populate daily bars." />
          ) : (
            <div className="space-y-2.5">
              <div className="h-[220px] w-full" data-chart-stage="illumination-ready">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyActivity} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: palette.axis, fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fill: palette.axis, fontSize: 10 }} />
                    <Tooltip cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }} />
                    <Legend wrapperStyle={{ fontSize: '10.5px' }} />
                    {weeklyBarSeries === 'electricity' && (
                      <Bar
                        dataKey="electricity"
                        name="Elec"
                        fill="#20D6A0"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={!reducedMotion}
                        animationDuration={1700}
                        animationEasing="ease-out"
                      />
                    )}
                    {weeklyBarSeries === 'water' && (
                      <Bar
                        dataKey="water"
                        name="Water"
                        fill="#FFB547"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={!reducedMotion}
                        animationDuration={1700}
                        animationEasing="ease-out"
                      />
                    )}
                    {weeklyBarSeries === 'waste' && (
                      <Bar
                        dataKey="waste"
                        name="Waste"
                        fill="#F472B6"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={!reducedMotion}
                        animationDuration={1700}
                        animationEasing="ease-out"
                      />
                    )}
                    {weeklyBarSeries === 'actions' && (
                      <Bar
                        dataKey="actions"
                        name="Tickets"
                        fill="#00E5FF"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={!reducedMotion}
                        animationDuration={1700}
                        animationEasing="ease-out"
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <SeriesFilterBar
                items={[
                  { id: 'electricity', label: 'Elec', color: '#20D6A0' },
                  { id: 'water', label: 'Water', color: '#FFB547' },
                  { id: 'waste', label: 'Waste', color: '#F472B6' },
                  { id: 'actions', label: 'Tickets', color: '#00E5FF' },
                ]}
                selectedId={weeklyBarSeries}
                onSelect={(id) => setWeeklyBarSeries(resolveSingleSelection(id, ['electricity', 'water', 'waste', 'actions']))}
                ariaLabel="Select weekly activity colour"
              />
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Circular Progress Indicators"
          subtitle="Live backend ratios · tap a ring to highlight"
          icon={Target}
          disableLift
          className="xl:col-span-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <GoldProgressRing
              value={recyclingRate}
              label="Recycling Rate"
              sublabel={`${formatNumber(totalRecycledKg, 0)} kg diverted`}
              palette={palette}
              isPulse={isPulse}
              durationMs={1900}
              loading={loading}
              isActive={activeCardId === 'ring-recycling'}
              onSelect={() => toggleActiveCard('ring-recycling')}
            />
            <GoldProgressRing
              value={avgTankLevel}
              label="Avg Tank Level"
              sublabel={`${tanks.length} tanks live`}
              palette={palette}
              isPulse={isPulse}
              durationMs={2150}
              loading={loading}
              isActive={activeCardId === 'ring-tanks'}
              onSelect={() => toggleActiveCard('ring-tanks')}
            />
            <GoldProgressRing
              value={ticketResolutionRate}
              label="Ticket Closure"
              sublabel={`${resolvedCount}/${complaints.length} resolved`}
              palette={palette}
              isPulse={isPulse}
              durationMs={2300}
              loading={loading}
              isActive={activeCardId === 'ring-tickets'}
              onSelect={() => toggleActiveCard('ring-tickets')}
            />
            <GoldProgressRing
              value={topEcoScore}
              label="Top Eco Score"
              sublabel={leaderboard[0]?.department_code || 'Backend'}
              palette={palette}
              isPulse={isPulse}
              durationMs={2450}
              loading={loading}
              isActive={activeCardId === 'ring-eco'}
              onSelect={() => toggleActiveCard('ring-eco')}
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Sustainability Performance"
          subtitle="Department Eco Scores from /api/leaderboard"
          icon={Award}
          isPulse={isPulse}
          isActive={activeCardId === 'chart-sustainability'}
          onSelect={() => toggleActiveCard('chart-sustainability')}
          className="xl:col-span-4"
          action={
            <Link to="/leaderboard" className="text-[11px] font-semibold text-[#F2DFA8] hover:text-white inline-flex items-center gap-1">
              Rankings <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <LoadingState label="Loading scores..." />
          ) : sustainabilitySeries.length === 0 ? (
            <EmptyState icon={Award} title="No rankings yet" description="Scores come directly from the backend." />
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sustainabilitySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGoldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={palette.primary} />
                      <stop offset="60%" stopColor={palette.secondary} />
                      <stop offset="100%" stopColor={palette.deep} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} />
                  <XAxis dataKey="dept" tick={{ fill: palette.axis, fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: palette.axis, fontSize: 10 }} />
                  <Tooltip />
                  <Bar
                    dataKey="score"
                    name="Eco Score"
                    fill="url(#scoreGoldGrad)"
                    radius={[8, 8, 0, 0]}
                    isAnimationActive={!reducedMotion}
                    animationDuration={1800}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Additional Sections Row 1: Department Performance + Recent Alerts + Pending Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <SectionCard
          title="Department-wise Performance"
          subtitle={isMainAdmin ? 'All campus departments' : `Role view: ${roleCfg?.label}`}
          icon={Building2}
          className="lg:col-span-2"
        >
          {deptPerformance.length === 0 ? (
            <EmptyState icon={Building2} title="No departments loaded" description="Check backend connectivity." />
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-xs border-collapse min-w-[480px]">
                <thead>
                  <tr className="border-y border-[#D4AF37]/16 text-[10.5px] uppercase tracking-wider text-[#D4AF37]/80">
                    <th className="py-2.5 px-2 text-left font-semibold">Department</th>
                    <th className="py-2.5 px-2 text-right font-semibold">Electricity</th>
                    <th className="py-2.5 px-2 text-right font-semibold">Water</th>
                    <th className="py-2.5 px-2 text-right font-semibold">Waste</th>
                    <th className="py-2.5 px-2 text-right font-semibold">Eco Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/10">
                  {deptPerformance.map((d) => (
                    <tr key={d.id} className="hover:bg-[#D4AF37]/6 transition-colors">
                      <td className="py-3 px-2">
                        <span className="font-bold text-[#F8F6F0]">{d.code}</span>
                        <span className="block text-[10.5px] text-[#9E9B90] truncate max-w-[180px]">{d.name}</span>
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums text-[#F2DFA8]">
                        {canSeeElectricity ? `${formatNumber(d.kwh, 1)} kWh` : '—'}
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums text-[#D4CFC0]">
                        {canSeeWater ? `${formatNumber(d.liters, 0)} L` : '—'}
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums text-[#D4CFC0]">
                        {canSeeWaste ? `${formatNumber(d.wasteKg, 1)} kg` : '—'}
                      </td>
                      <td className="py-3 px-2 text-right">
                        {d.score !== null ? (
                          <span className="inline-flex items-center rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-2 py-0.5 font-bold tabular-nums text-[#F2DFA8]">
                            {formatNumber(d.score, 1)}
                          </span>
                        ) : (
                          <span className="text-[#7E7C73]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Recent Alerts"
          subtitle="Active backend spikes & leakages"
          icon={AlertTriangle}
          action={
            <Link to="/notifications" className="text-[11px] font-semibold text-[#F2DFA8] hover:text-white inline-flex items-center gap-1">
              Inbox <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          }
        >
          {recentAlerts.length === 0 ? (
            <div className="rounded-xl border border-[#D4AF37]/15 bg-black/25 p-6 text-center">
              <CheckCircle2 className="w-6 h-6 text-[#D4AF37] mx-auto mb-2" aria-hidden="true" />
              <p className="text-xs font-semibold text-[#F8F6F0]">No active alerts</p>
              <p className="text-[11px] text-[#9E9B90] mt-0.5">All monitored resources are within limits.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentAlerts.map((a) => (
                <Link
                  key={a.id}
                  to={a.to}
                  className="block rounded-xl border border-[#D4AF37]/16 bg-black/30 hover:border-[#D4AF37]/42 p-3 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-[#F8F6F0] truncate">{a.title}</span>
                    <Badge tone={a.severity === 'Critical' ? 'rose' : 'amber'}>{a.severity}</Badge>
                  </div>
                  <p className="text-[11px] text-[#9E9B90] line-clamp-2">{a.detail}</p>
                </Link>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Additional Sections Row 2: Pending Actions + Recent Activities + System Status + Sustainability Goals */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <SectionCard
          title="Pending Actions"
          subtitle={`${openComplaints.length} open ticket${openComplaints.length === 1 ? '' : 's'}`}
          icon={ClipboardCheck}
          action={
            <Link to="/actions" className="text-[11px] font-semibold text-[#F2DFA8] hover:text-white inline-flex items-center gap-1">
              Manage <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          }
        >
          {openComplaints.length === 0 ? (
            <p className="text-xs text-[#9E9B90] py-6 text-center">No open complaints right now.</p>
          ) : (
            <div className="space-y-2.5">
              {openComplaints.slice(0, 4).map((c) => (
                <div key={c.id} className="rounded-xl border border-[#D4AF37]/14 bg-black/30 p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F8F6F0] truncate">{c.title}</span>
                    <Badge tone={priorityTone(c.priority)}>{c.priority}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#9E9B90]">
                    <span className="truncate">{c.location || c.department_code}</span>
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Recent Activities"
          subtitle="Live Socket.IO + audit logs"
          icon={Activity}
        >
          {recentActivities.length === 0 ? (
            <p className="text-xs text-[#9E9B90] py-6 text-center">Listening for campus events...</p>
          ) : (
            <div className="space-y-2.5">
              {recentActivities.slice(0, 5).map((ev) => (
                <div key={ev.id} className="flex items-start gap-2.5 border-b border-[#D4AF37]/10 pb-2.5 last:border-0 last:pb-0">
                  <span
                    className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                      ev.isLive ? 'bg-[#D4AF37] animate-eco-pulse' : 'bg-[#8E8B80]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#F8F6F0] truncate">{ev.title}</p>
                    <p className="text-[10.5px] text-[#9E9B90] line-clamp-1">{ev.detail}</p>
                    <p className="text-[9.5px] text-[#7E7C73] mt-0.5 tabular-nums">
                      {ev.actor} · {ev.at ? formatDateTime(ev.at) : 'Now'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="System Status"
          subtitle="Real backend & stream health"
          icon={Server}
          action={
            <Link to="/settings" className="text-[11px] font-semibold text-[#F2DFA8] hover:text-white">
              Settings
            </Link>
          }
        >
          <div className="space-y-2.5 text-xs">
            {[
              {
                label: 'REST API',
                value: backendOnline === null ? 'Checking' : backendOnline ? 'Online' : 'Offline',
                ok: Boolean(backendOnline),
                icon: Server,
              },
              {
                label: 'Socket.IO Live',
                value: socketConnected ? 'Connected' : 'Syncing',
                ok: socketConnected,
                icon: Radio,
              },
              {
                label: 'Database Mode',
                value: health?.database === 'mysql' ? 'MySQL Live' : 'In-Memory Demo',
                ok: true,
                icon: Database,
              },
              {
                label: 'AI Engine',
                value: health?.ai_configured ? 'Gemini Live' : 'Smart Fallback',
                ok: true,
                icon: Sparkles,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#D4AF37]/14 bg-black/30 px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-2 text-[#D4CFC0]">
                    <Icon className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                    {item.label}
                  </span>
                  <span className={`font-semibold text-[11px] ${item.ok ? 'text-[#F2DFA8]' : 'text-rose-300'}`}>
                    {item.value}
                  </span>
                </div>
              );
            })}
            <p className="text-[10px] text-[#7E7C73] pt-1">
              Last 10s stream:{' '}
              <span className="font-mono text-[#A8A396]">
                {lastStreamAt ? new Date(lastStreamAt).toLocaleTimeString() : 'Waiting'}
              </span>
            </p>
          </div>
        </SectionCard>

        <SectionCard
          title="Sustainability Goals"
          subtitle="Live actual vs campus target"
          icon={Target}
        >
          <div className="space-y-3.5">
            {goals.map((g) => {
              const pct = loading ? 0 : Math.max(0, Math.min(100, (g.actual / g.target) * 100));
              return (
                <div key={g.title} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-semibold text-[#F8F6F0] truncate">{g.title}</span>
                    <span className="font-bold tabular-nums text-[#F2DFA8] shrink-0">
                      {formatNumber(g.actual, 0)}/{g.target}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/8 overflow-hidden border border-[#D4AF37]/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#A77C16] via-[#D4AF37] to-[#F2DFA8] transition-[width] duration-[1800ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-[#9E9B90] truncate">{g.note}</p>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Recommendations & Action Suggestions (Backend AI — zero fabricated items) */}
      <SectionCard
        title="Recommendations & Action Suggestions"
        subtitle="Prioritized sustainability suggestions returned live by GET /api/ai/suggestions"
        icon={Sparkles}
        disableLift
        action={
          <div className="flex items-center gap-3">
            <Link
              to="/actions"
              className="text-[11px] font-semibold text-[#D4CFC0] hover:text-white inline-flex items-center gap-1"
            >
              Action Queue <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
            <Link
              to="/ai?tab=suggestions"
              className="text-[11px] font-semibold text-[#F2DFA8] hover:text-white inline-flex items-center gap-1"
            >
              Open AI Center <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          </div>
        }
      >
        {loading ? (
          <LoadingState label="Loading recommendations from backend AI..." />
        ) : aiSuggestions.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No active recommendations returned"
            description="When GET /api/ai/suggestions returns action items based on live campus readings, they will appear here automatically."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {aiSuggestions.slice(0, 6).map((item, idx) => {
              const title =
                typeof item === 'string'
                  ? item
                  : item.title || item.action || item.recommendation || item.message || `Suggestion ${idx + 1}`;
              const detail =
                typeof item === 'object' && item !== null
                  ? item.description || item.reason || item.impact || item.category || ''
                  : '';
              const category =
                typeof item === 'object' && item !== null
                  ? item.category || item.resource || item.priority || 'Backend AI'
                  : 'Backend AI';
              const recId = `rec-${idx}`;
              const isRecActive = activeCardId === recId;
              return (
                <div
                  key={recId}
                  role="button"
                  tabIndex={0}
                  data-card-item="true"
                  aria-pressed={isRecActive}
                  onClick={(e) => {
                    if (isNestedClickTarget(e)) return;
                    playGlassBubbleSound();
                    toggleActiveCard(recId);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      playGlassBubbleSound();
                      toggleActiveCard(recId);
                    }
                  }}
                  className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 cursor-pointer"
                >
                  <GlassBubbleCard
                    interactive={false}
                    sound={false}
                    data-active={isRecActive ? 'true' : 'false'}
                    className="dashboard-lift-card rounded-xl p-3.5"
                    contentClassName="flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-lg border border-[#D4AF37]/35 bg-[#D4AF37]/12 text-[#F2DFA8] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-xs font-semibold text-[#F8F6F0] leading-snug">
                        {title}
                      </p>
                      {detail && detail !== title && (
                        <p className="text-[11px] text-[#9E9B90] leading-relaxed line-clamp-2">
                          {detail}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <Badge tone="amber">{category}</Badge>
                        <Link
                          to="/actions"
                          className="text-[10.5px] font-semibold text-[#F2DFA8] hover:text-white inline-flex items-center gap-0.5"
                        >
                          Create Ticket <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </GlassBubbleCard>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
        </>
      )}
    </div>
  );
}
