import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Trophy,
  Award,
  Medal,
  Plus,
  Star,
  Building2,
  GraduationCap,
  Gift,
  RefreshCw,
  ServerOff,
  TrendingUp,
  Users,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { formatNumber, MONTHS_OPTIONS } from '../lib/format.js';
import {
  DEMO_DEPARTMENT_RANKINGS,
  RANKING_HISTORY_SERIES,
  REWARDS_HISTORY,
} from '../data/leaderboardDemoData.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import {
  LoadingState,
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';
import {
  AchievementBadge,
  DemoPill,
  LivePill,
  ScoreProgressBar,
} from '../components/leaderboard/LeaderboardBadges.jsx';
import { ChampionSpotlight } from '../components/leaderboard/ChampionSpotlight.jsx';
import { CsitComparisonPanel } from '../components/leaderboard/CsitComparisonPanel.jsx';
import { CertificatesRewardsPanel } from '../components/leaderboard/CertificatesRewardsPanel.jsx';
import { GlassDateReelField, toLocalMonthString } from '../components/liquid-glass.jsx';
import { GlassBubbleCard } from '../components/liquid-glass/GlassBubbleCard.jsx';
import { DataSourceSwitch } from '../components/DataSourceSwitch.jsx';
import { DepartmentEmptyState } from '../components/DepartmentEmptyState.jsx';
import { cn } from '../lib/utils.js';

const TABS = [
  { id: 'departments', label: 'Department Rankings', icon: Building2 },
  { id: 'classes', label: 'Class Rankings', icon: GraduationCap },
  { id: 'csit', label: 'CSIT A–D', icon: Users },
  { id: 'history', label: 'Ranking History', icon: TrendingUp },
  { id: 'rewards', label: 'Rewards & Certificates', icon: Gift },
];

export function LeaderboardPage() {
  const {
    departments,
    isDepartmentMode,
    departmentDashboard,
    departmentLoading,
    refreshTick,
    pushToast,
    triggerRefresh,
  } = useCampus();
  const { isDark } = useTheme();

  const [tab, setTab] = useState('departments');
  const [competitionMode, setCompetitionMode] = useState('monthly'); // 'monthly' (live) | 'weekly' (demo)
  const [expandedDeptKey, setExpandedDeptKey] = useState(null);
  const [monthFilter, setMonthFilter] = useState('');
  const [deptRankings, setDeptRankings] = useState([]);
  const [classRankings, setClassRankings] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    class_or_room: '',
    month: '2026-12',
    electricity_score: '85',
    water_score: '85',
    waste_score: '85',
    action_bonus: '5',
  });

  useEffect(() => {
    if (isDepartmentMode && tab !== 'departments') {
      setTab('departments');
    }
  }, [isDepartmentMode, tab]);

  const loadData = useCallback(() => {
    if (isDepartmentMode) {
      setLoading(departmentLoading);
      setError('');
      setDeptRankings(departmentDashboard?.hasData ? departmentDashboard.leaderboard || [] : []);
      setClassRankings([]);
      setRewards([]);
      return;
    }

    setLoading(true);
    setError('');
    const params = monthFilter ? { month: monthFilter } : {};
    Promise.all([
      api.getDepartmentRankings(params),
      api.getClassRankings(params),
      api.getRewards(params),
    ])
      .then(([dRes, cRes, rRes]) => {
        setDeptRankings(dRes.data || []);
        setClassRankings(cRes.data || []);
        setRewards(rRes.data || []);
      })
      .catch((err) => setError(err.message || 'Failed to load leaderboard data.'))
      .finally(() => setLoading(false));
  }, [monthFilter, isDepartmentMode, departmentDashboard, departmentLoading]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  // Strictly rank highest points -> Rank #1 automatically whenever points change
  const isWeeklyDemo = !isDepartmentMode && competitionMode === 'weekly';
  const activeDeptRows = useMemo(() => {
    const base = isWeeklyDemo ? DEMO_DEPARTMENT_RANKINGS.weekly : deptRankings;
    return [...base]
      .sort((a, b) => Number(b.total_eco_score || 0) - Number(a.total_eco_score || 0))
      .map((row, idx) => ({ ...row, rank: idx + 1 }));
  }, [isWeeklyDemo, deptRankings]);
  const sortedClassRankings = useMemo(
    () =>
      [...classRankings]
        .sort((a, b) => Number(b.total_eco_score || 0) - Number(a.total_eco_score || 0))
        .map((row, idx) => ({ ...row, rank: idx + 1 })),
    [classRankings]
  );

  // Group backend classes strictly per department, sorted descending (highest = #1)
  const classesByDept = useMemo(() => {
    const map = new Map();
    if (isWeeklyDemo) return map;
    activeDeptRows.forEach((dept) => {
      const deptKey = String(dept.department_code || dept.department_id || dept.id);
      const matched = sortedClassRankings
        .filter((cls) => {
          if (dept.department_id != null && cls.department_id != null) {
            return String(cls.department_id) === String(dept.department_id);
          }
          return (
            dept.department_code &&
            cls.department_code &&
            String(cls.department_code).toUpperCase() === String(dept.department_code).toUpperCase()
          );
        })
        .sort((a, b) => Number(b.total_eco_score || 0) - Number(a.total_eco_score || 0))
        .map((cls, idx) => ({ ...cls, deptRank: idx + 1 }));
      map.set(deptKey, matched);
    });
    return map;
  }, [activeDeptRows, sortedClassRankings, isWeeklyDemo]);

  const toggleDeptExpand = useCallback((deptKey) => {
    setExpandedDeptKey((prev) => (prev === deptKey ? null : deptKey));
  }, []);
  const activeRewardsRows = isWeeklyDemo
    ? activeDeptRows
    : rewards;
  const champion = activeDeptRows[0] || null;
  const top3 = activeDeptRows.slice(0, 3);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.submitRanking({
        department_id: Number(form.department_id),
        class_or_room: form.class_or_room.trim() || 'Main Block',
        month: form.month,
        electricity_score: Number(form.electricity_score),
        water_score: Number(form.water_score),
        waste_score: Number(form.waste_score),
        action_bonus: Number(form.action_bonus || 0),
      });
      pushToast(
        'Scores Submitted',
        'Backend calculated the final Green Score & updated rankings.',
        'success'
      );
      setModalOpen(false);
      setForm({
        department_id: '1',
        class_or_room: '',
        month: '2026-12',
        electricity_score: '85',
        water_score: '85',
        waste_score: '85',
        action_bonus: '5',
      });
      triggerRefresh();
    } catch (err) {
      pushToast('Submit Failed', err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  }

  const podiumStyles = [
    {
      ring: 'ring-amber-400/40 border-amber-400/50 bg-[#1F1A24]',
      icon: Trophy,
      iconCls: 'bg-amber-500 text-white',
      label: 'Rank #1',
      scoreCls: 'text-amber-300',
    },
    {
      ring: 'ring-[#8B5CF6]/40 border-[#8B5CF6]/45 bg-[#1B1830]',
      icon: Medal,
      iconCls: 'bg-[#7C3AED] text-white',
      label: 'Rank #2',
      scoreCls: 'text-[#C4B5FD]',
    },
    {
      ring: 'ring-orange-400/35 border-orange-400/45 bg-[#241B1E]',
      icon: Award,
      iconCls: 'bg-orange-500 text-white',
      label: 'Rank #3',
      scoreCls: 'text-orange-300',
    },
  ];

  return (
    <div className="space-y-6 min-w-0 max-w-full overflow-x-clip">
      {/* Live API vs Demo Notice Bar */}
      <div className="rounded-2xl border border-[#A78BFA] bg-[#211A35] px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C3AED]">
          <LivePill label="LIVE MONTHLY BACKEND" />
          <DemoPill label="DEMO: WEEKLY, CSIT & HISTORY" />
          <span className="font-medium">
            Official rankings &amp; scores come strictly from the backend (<code className="font-mono">/api/rankings/*</code>) — never calculated in the frontend.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DataSourceSwitch />
          {!isDepartmentMode && (
            <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
              <Plus className="w-4 h-4" />
              Submit Score
            </button>
          )}
        </div>
      </div>

      {isDepartmentMode && !departmentLoading && !departmentDashboard?.hasData ? (
        <DepartmentEmptyState section="Green Champions Leaderboard" />
      ) : (
        <>

      {/* Green Champion of the Month / Week Spotlight */}
      {!loading && !error && champion && (
        <ChampionSpotlight
          champion={champion}
          isDemo={isWeeklyDemo}
          modeLabel={competitionMode}
        />
      )}

      {/* Navigation Tabs + Weekly/Monthly Competition Toggle + Month Filter */}
      <Card padding="p-4" className="no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Leaderboard sections">
            {TABS.filter((t) => !isDepartmentMode || t.id === 'departments').map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all',
                    active
                      ? 'bg-[#7C3AED] text-white shadow-xs'
                      : 'bg-[#1B1B30] text-[#94A3B8] hover:bg-[#211A35] hover:text-[#7C3AED]'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isDepartmentMode && (
            <div
              className="inline-flex rounded-xl border border-[#34344A] bg-[#0B0B14] p-0.5"
              role="group"
              aria-label="Competition period"
            >
              <button
                type="button"
                onClick={() => setCompetitionMode('monthly')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                  competitionMode === 'monthly'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setCompetitionMode('weekly')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                  competitionMode === 'weekly'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                )}
              >
                Weekly (Demo)
              </button>
            </div>
            )}

            {!isWeeklyDemo && (
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                aria-label="Filter by month"
                className="rounded-xl border border-[#34344A] bg-white px-3 py-1.5 text-xs font-semibold text-[#F8FAFC]"
              >
                {MONTHS_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </Card>

      {error && !isWeeklyDemo ? (
        <Card>
          <EmptyState
            icon={ServerOff}
            title="Could not load leaderboard"
            description={error}
            action={
              <button type="button" onClick={loadData} className={secondaryBtnClass}>
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            }
          />
        </Card>
      ) : loading && !isWeeklyDemo ? (
        <Card>
          <LoadingState label="Loading live rankings from backend..." />
        </Card>
      ) : tab === 'departments' ? (
        activeDeptRows.length === 0 ? (
          <Card>
            <EmptyState
              icon={Trophy}
              title="No rankings for this month"
              description="Submit component scores to populate the backend leaderboard."
            />
          </Card>
        ) : (
          <div className="space-y-5">
            {/* Top 3 Podium */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {top3.map((entry, idx) => {
                const style = podiumStyles[idx];
                const Icon = style.icon;
                return (
                  <GlassBubbleCard
                    key={entry.id}
                    interactive
                    onClick={() => toggleDeptExpand(String(entry.department_code || entry.department_id || entry.id))}
                    className={`p-5 ring-1 ${style.ring}`}
                    contentClassName="flex flex-col justify-between h-full"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${style.iconCls}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          {style.label}
                        </span>
                        <AchievementBadge name={entry.badge} />
                      </div>
                      <h3 className="text-base font-bold text-[#F8FAFC]">{entry.department_name}</h3>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{entry.class_or_room}</p>
                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className={`text-3xl font-extrabold tabular-nums ${style.scoreCls}`}>
                          {formatNumber(entry.total_eco_score, 1)}
                        </span>
                        <span className="text-xs font-semibold text-[#94A3B8]">Green Score</span>
                      </div>
                      <div className="mt-3">
                        <ScoreProgressBar
                          value={entry.total_eco_score}
                          tone={idx === 0 ? 'amber' : idx === 1 ? 'emerald' : 'sky'}
                          showValue={false}
                        />
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-1.5 text-[11.5px] font-medium text-[#94A3B8]">
                      <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{entry.reward_title}</span>
                    </div>
                  </GlassBubbleCard>
                );
              })}
            </div>

            {/* Expandable Department + Class-wise Rankings */}
            <Card>
              <CardHeader
                title={`Department-wise Ranking (${isWeeklyDemo ? 'Weekly Competition' : 'Monthly Competition'})`}
                subtitle={
                  isWeeklyDemo
                    ? 'Pre-computed demo scores (not calculated on frontend) · Click a department to inspect details'
                    : 'Click any department to reveal its classes ranked descending by backend points (GET /api/rankings/*)'
                }
                icon={Trophy}
                iconTone="emerald"
                action={isWeeklyDemo ? <DemoPill label="DEMO SCORES" /> : <LivePill label="LIVE BACKEND" />}
              />

              <div className="space-y-2.5">
                {activeDeptRows.map((r) => {
                  const deptKey = String(r.department_code || r.department_id || r.id);
                  const isExpanded = expandedDeptKey === deptKey;
                  const deptClasses = classesByDept.get(deptKey) || [];
                  const highestClass = deptClasses[0] || null;
                  const lowestClass = deptClasses.length >= 2 ? deptClasses[deptClasses.length - 1] : null;

                  return (
                    <div
                      key={deptKey}
                      className={cn(
                        'rounded-2xl border transition-all overflow-hidden',
                        isExpanded
                          ? 'border-[var(--accent)]/60 bg-[var(--bg-card-elevated)] shadow-[0_0_24px_rgba(0,229,255,0.08)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-card-elevated)]/65 hover:border-[var(--accent)]/40'
                      )}
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleDeptExpand(deptKey)}
                        className="w-full text-left px-4 py-3.5 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 cursor-pointer"
                      >
                        {/* Rank + Department */}
                        <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                          <span
                            className={cn(
                              'w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0',
                              r.rank === 1
                                ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                                : r.rank === 2
                                ? 'border-[#00E5FF]/45 bg-[#00E5FF]/12 text-[#00E5FF]'
                                : 'border-[var(--border-subtle)] bg-black/25 text-[var(--text-secondary)]'
                            )}
                          >
                            #{r.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-bold text-[var(--text-primary)] truncate">
                                {r.department_name}
                              </p>
                              <Badge tone="slate">{r.department_code}</Badge>
                            </div>
                            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                              {isWeeklyDemo
                                ? `${r.class_or_room || 'Department aggregate'}`
                                : `${deptClasses.length} class${deptClasses.length === 1 ? '' : 'es'} ranked · Click to ${isExpanded ? 'hide' : 'view'}`}
                            </p>
                          </div>
                        </div>

                        {/* Category Score Progress Bars */}
                        <div className="lg:col-span-4 grid grid-cols-3 gap-2.5">
                          <ScoreProgressBar label="Elec" value={r.electricity_score} tone="amber" />
                          <ScoreProgressBar label="Water" value={r.water_score} tone="sky" />
                          <ScoreProgressBar label="Waste" value={r.waste_score} tone="emerald" />
                        </div>

                        {/* Total Points + Badge + Expand Chevron */}
                        <div className="lg:col-span-4 flex items-center justify-between lg:justify-end gap-3">
                          <div className="text-left lg:text-right">
                            <p className="text-lg font-extrabold tabular-nums text-[var(--text-primary)] leading-none">
                              {formatNumber(r.total_eco_score, 1)}
                            </p>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-0.5">
                              Green Score (pts)
                            </p>
                          </div>
                          <div className="hidden sm:block">
                            <AchievementBadge name={r.badge} />
                          </div>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold shrink-0 transition-colors',
                              isExpanded
                                ? 'border-[var(--accent)] bg-[var(--bg-accent-soft)] text-[var(--accent)]'
                                : 'border-[var(--border-subtle)] bg-black/25 text-[var(--text-secondary)]'
                            )}
                          >
                            {isWeeklyDemo ? 'Info' : `${deptClasses.length}`}
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </span>
                        </div>
                      </button>

                      {/* Expanded Class-wise Rankings inside this Department */}
                      {isExpanded && (
                        <div className="border-t border-[var(--border-subtle)] bg-black/25 px-4 py-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <GraduationCap className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                                {r.department_code} Classes &amp; Labs Ranking
                              </h4>
                            </div>
                            {!isWeeklyDemo && (
                              <LivePill label={`${deptClasses.length} REAL RECORD${deptClasses.length === 1 ? '' : 'S'}`} />
                            )}
                          </div>

                          {isWeeklyDemo ? (
                            <p className="text-xs text-[var(--text-muted)] rounded-xl border border-[var(--border-subtle)] bg-black/20 px-3.5 py-2.5">
                              Class-level scores are provided strictly by the live backend in <strong className="text-[var(--text-primary)]">Monthly</strong> mode. No demo class rankings are fabricated for Weekly mode.
                            </p>
                          ) : deptClasses.length === 0 ? (
                            <p className="text-xs text-[var(--text-muted)] rounded-xl border border-[var(--border-subtle)] bg-black/20 px-3.5 py-2.5">
                              No individual class or lab scores recorded for <strong className="text-[var(--text-primary)]">{r.department_name}</strong> yet. Use &ldquo;Submit Score&rdquo; to log backend data.
                            </p>
                          ) : (
                            <>
                              {/* Highest vs Lowest Class Highlights */}
                              {highestClass && lowestClass && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div className="rounded-xl border border-[#20D6A0]/40 bg-[#20D6A0]/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#20D6A0] inline-flex items-center gap-1">
                                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                        Highest Ranked Class
                                      </p>
                                      <p className="text-xs font-bold text-[#F4F7FA] truncate mt-0.5">
                                        #1 · {highestClass.class_or_room}
                                      </p>
                                    </div>
                                    <span className="text-sm font-extrabold tabular-nums text-[#20D6A0] shrink-0">
                                      {formatNumber(highestClass.total_eco_score, 1)} pts
                                    </span>
                                  </div>
                                  <div className="rounded-xl border border-[#FFB547]/40 bg-[#FFB547]/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFB547] inline-flex items-center gap-1">
                                        <ArrowDownRight className="w-3 h-3" aria-hidden="true" />
                                        Lowest Ranked Class
                                      </p>
                                      <p className="text-xs font-bold text-[#F4F7FA] truncate mt-0.5">
                                        #{lowestClass.deptRank} · {lowestClass.class_or_room}
                                      </p>
                                    </div>
                                    <span className="text-sm font-extrabold tabular-nums text-[#FFB547] shrink-0">
                                      {formatNumber(lowestClass.total_eco_score, 1)} pts
                                    </span>
                                  </div>
                                </div>
                              )}

                              {/* Sorted Class List */}
                              <div className="overflow-x-auto">
                                <table className="w-full text-xs border-collapse min-w-[540px]">
                                  <thead>
                                    <tr className="border-b border-[var(--border-subtle)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                      <th className="py-2 px-2 text-left font-semibold">Dept Rank</th>
                                      <th className="py-2 px-2 text-left font-semibold">Class / Lab</th>
                                      <th className="py-2 px-2 text-right font-semibold">Electricity</th>
                                      <th className="py-2 px-2 text-right font-semibold">Water</th>
                                      <th className="py-2 px-2 text-right font-semibold">Waste</th>
                                      <th className="py-2 px-2 text-right font-semibold">Green Score</th>
                                      <th className="py-2 px-2 text-left font-semibold">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[var(--border-subtle)]/60">
                                    {deptClasses.map((cls) => {
                                      const isHighest = cls.deptRank === 1;
                                      const isLowest = deptClasses.length >= 2 && cls.deptRank === deptClasses.length;
                                      return (
                                        <tr
                                          key={`${deptKey}-${cls.class_or_room}`}
                                          className={cn(
                                            isHighest
                                              ? 'bg-[#20D6A0]/8'
                                              : isLowest
                                              ? 'bg-[#FFB547]/8'
                                              : 'hover:bg-white/[0.02]'
                                          )}
                                        >
                                          <td className="py-2.5 px-2 font-extrabold tabular-nums text-[var(--accent)]">
                                            #{cls.deptRank}
                                          </td>
                                          <td className="py-2.5 px-2 font-semibold text-[var(--text-primary)]">
                                            {cls.class_or_room}
                                          </td>
                                          <td className="py-2.5 px-2 text-right tabular-nums text-[#FFB547]">
                                            {cls.electricity_score != null ? formatNumber(cls.electricity_score, 0) : '—'}
                                          </td>
                                          <td className="py-2.5 px-2 text-right tabular-nums text-[#00E5FF]">
                                            {cls.water_score != null ? formatNumber(cls.water_score, 0) : '—'}
                                          </td>
                                          <td className="py-2.5 px-2 text-right tabular-nums text-[#20D6A0]">
                                            {cls.waste_score != null ? formatNumber(cls.waste_score, 0) : '—'}
                                          </td>
                                          <td className="py-2.5 px-2 text-right font-extrabold tabular-nums text-[var(--text-primary)]">
                                            {formatNumber(cls.total_eco_score, 1)} pts
                                          </td>
                                          <td className="py-2.5 px-2">
                                            {isHighest ? (
                                              <span className="inline-flex items-center gap-1 rounded-full border border-[#20D6A0]/45 bg-[#20D6A0]/15 px-2 py-0.5 text-[10px] font-bold text-[#20D6A0]">
                                                Highest
                                              </span>
                                            ) : isLowest ? (
                                              <span className="inline-flex items-center gap-1 rounded-full border border-[#FFB547]/45 bg-[#FFB547]/15 px-2 py-0.5 text-[10px] font-bold text-[#FFB547]">
                                                Lowest
                                              </span>
                                            ) : (
                                              <AchievementBadge name={cls.badge} />
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )
      ) : tab === 'classes' ? (
        <div className="space-y-4">
          {sortedClassRankings.length >= 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#20D6A0]/40 bg-[#20D6A0]/10 px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#20D6A0]">Highest Ranked Class</p>
                  <p className="text-sm font-extrabold text-[#F4F7FA] truncate">
                    #1 · {sortedClassRankings[0].class_or_room} ({sortedClassRankings[0].department_code})
                  </p>
                </div>
                <span className="text-xl font-extrabold tabular-nums text-[#20D6A0] shrink-0">
                  {formatNumber(sortedClassRankings[0].total_eco_score, 1)} pts
                </span>
              </div>
              <div className="rounded-2xl border border-[#FFB547]/40 bg-[#FFB547]/10 px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFB547]">Lowest Ranked Class</p>
                  <p className="text-sm font-extrabold text-[#F4F7FA] truncate">
                    #{sortedClassRankings.length} · {sortedClassRankings[sortedClassRankings.length - 1].class_or_room} ({sortedClassRankings[sortedClassRankings.length - 1].department_code})
                  </p>
                </div>
                <span className="text-xl font-extrabold tabular-nums text-[#FFB547] shrink-0">
                  {formatNumber(sortedClassRankings[sortedClassRankings.length - 1].total_eco_score, 1)} pts
                </span>
              </div>
            </div>
          )}

          <DataTable
            title="Department-wise Classroom, Lab & Room Analytics"
            subtitle="Ranked strictly by Sustainability Points (highest points = #1). Compare classrooms, computer labs & monitored spaces."
            icon={GraduationCap}
            iconTone="emerald"
            action={<LivePill label="LIVE BACKEND" />}
            rows={sortedClassRankings}
            keyField="class_or_room"
            emptyTitle="No class rankings available"
            emptyDescription="Submit scores via the backend to populate class & lab rankings."
            columns={[
              { key: 'rank', header: 'Rank', cellClassName: 'font-extrabold tabular-nums text-[#00E5FF]', render: (r) => `#${r.rank}` },
              {
                key: 'class_or_room',
                header: 'Classroom / Lab',
                render: (r) => {
                  const name = String(r.class_or_room || 'Room');
                  const lower = name.toLowerCase();
                  const kind = lower.includes('lab') ? (lower.includes('chem') || lower.includes('phys') || lower.includes('bio') ? 'Science Lab' : 'Computer Lab') : 'Classroom';
                  return (
                    <>
                      <p className="font-semibold text-[#F8FAFC]">{name}</p>
                      <p className="text-[10.5px] text-[#94A3B8]">{kind}</p>
                    </>
                  );
                },
              },
              { key: 'department_code', header: 'Department', render: (r) => <Badge tone="slate">{r.department_code}</Badge> },
              { key: 'electricity_score', header: 'Electricity', align: 'right', cellClassName: 'tabular-nums text-xs text-[#FFB547]', render: (r) => (r.electricity_score != null ? `${formatNumber(r.electricity_score, 0)} pts` : '—') },
              { key: 'water_score', header: 'Water', align: 'right', cellClassName: 'tabular-nums text-xs text-[#00E5FF]', render: (r) => (r.water_score != null ? `${formatNumber(r.water_score, 0)} pts` : '—') },
              { key: 'waste_score', header: 'Waste', align: 'right', cellClassName: 'tabular-nums text-xs text-[#20D6A0]', render: (r) => (r.waste_score != null ? `${formatNumber(r.waste_score, 0)} pts` : '—') },
              {
                key: 'progress',
                header: 'Score Progress',
                render: (r) => <ScoreProgressBar value={r.total_eco_score} tone="emerald" showValue={false} />,
              },
              {
                key: 'total_eco_score',
                header: 'Green Score',
                align: 'right',
                render: (r) => (
                  <span className="font-extrabold tabular-nums text-[#F8FAFC]">
                    {formatNumber(r.total_eco_score, 1)} pts
                  </span>
                ),
              },
              { key: 'badge', header: 'Achievement', render: (r) => <AchievementBadge name={r.badge} /> },
            ]}
          />
        </div>
      ) : tab === 'csit' ? (
        <CsitComparisonPanel mode={competitionMode} />
      ) : tab === 'history' ? (
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="6-Month Ranking Score History"
              subtitle="Historical Green Score trend per department (clearly labelled demo data)"
              icon={TrendingUp}
              iconTone="emerald"
              action={<DemoPill label="DEMO HISTORY" />}
            />
            <div className="w-full h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={RANKING_HISTORY_SERIES} accessibilityLayer>
                  <CartesianGrid strokeDasharray="3 3" stroke="#29293E" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#29293E' }} tickLine={false} />
                  <YAxis domain={[60, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #34344A', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="ECE" stroke="#3B82F6" strokeWidth={2.5} dot={{ r: 3.5 }} />
                  <Line type="monotone" dataKey="CSIT" stroke="#7C3AED" strokeWidth={2.5} dot={{ r: 3.5 }} />
                  <Line type="monotone" dataKey="CIVIL" stroke="#D97706" strokeWidth={2.5} dot={{ r: 3.5 }} />
                  <Line type="monotone" dataKey="MECH" stroke="#7C3AED" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="CSE" stroke="#DC2626" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <DataTable
            title="Monthly Champions Archive"
            subtitle="Pre-computed demo ranking history (official scores come from backend)"
            icon={Trophy}
            iconTone="amber"
            action={<DemoPill label="DEMO ARCHIVE" />}
            rows={REWARDS_HISTORY}
            columns={[
              { key: 'period', header: 'Month', cellClassName: 'font-bold text-[#7C3AED]' },
              { key: 'winner', header: 'Winner', cellClassName: 'font-semibold text-[#F8FAFC]' },
              { key: 'badge', header: 'Badge', render: (r) => <AchievementBadge name={r.badge} /> },
              { key: 'reward', header: 'Reward / Certificate', cellClassName: 'text-xs text-[#94A3B8]' },
              {
                key: 'score',
                header: 'Score',
                align: 'right',
                render: (r) => (
                  <span className="font-extrabold tabular-nums text-[#F8FAFC]">
                    {formatNumber(r.score, 1)}
                  </span>
                ),
              },
            ]}
          />
        </div>
      ) : (
        <CertificatesRewardsPanel
          rewards={activeRewardsRows}
          champion={champion}
          isDemo={isWeeklyDemo}
        />
      )}

      {/* Submit Score Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit Component Scores to Backend"
        subtitle="POST /api/rankings — backend computes official total_eco_score and badge."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Department" required>
              <select
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                className={inputClass}
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Class / Room" required>
              <input
                type="text"
                placeholder="e.g. CSE-4A / Lab-204"
                value={form.class_or_room}
                onChange={(e) => setForm({ ...form, class_or_room: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
          </div>
          <FormField label="Month" required>
            <GlassDateReelField
              label="Ranking month"
              mode="month"
              value={form.month}
              onChange={(val) => setForm({ ...form, month: val })}
              presets={[
                { label: 'This Month', value: toLocalMonthString(new Date()), variant: 'orange' },
                {
                  label: 'Last Month',
                  value: (() => {
                    const d = new Date();
                    d.setMonth(d.getMonth() - 1);
                    return toLocalMonthString(d);
                  })(),
                  variant: 'liquid',
                },
                {
                  label: 'Next Month',
                  value: (() => {
                    const d = new Date();
                    d.setMonth(d.getMonth() + 1);
                    return toLocalMonthString(d);
                  })(),
                  variant: 'purple',
                },
              ]}
            />
          </FormField>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Elec (0-100)" required>
              <input type="number" min="0" max="100" value={form.electricity_score} onChange={(e) => setForm({ ...form, electricity_score: e.target.value })} className={inputClass} required />
            </FormField>
            <FormField label="Water (0-100)" required>
              <input type="number" min="0" max="100" value={form.water_score} onChange={(e) => setForm({ ...form, water_score: e.target.value })} className={inputClass} required />
            </FormField>
            <FormField label="Waste (0-100)" required>
              <input type="number" min="0" max="100" value={form.waste_score} onChange={(e) => setForm({ ...form, waste_score: e.target.value })} className={inputClass} required />
            </FormField>
            <FormField label="Bonus">
              <input type="number" min="0" max="20" value={form.action_bonus} onChange={(e) => setForm({ ...form, action_bonus: e.target.value })} className={inputClass} />
            </FormField>
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={primaryBtnClass}>
              {submitting ? 'Sending...' : 'Send to Backend'}
            </button>
          </div>
        </form>
      </Modal>
        </>
      )}
    </div>
  );
}
