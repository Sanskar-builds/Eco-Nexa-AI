import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Zap,
  Droplets,
  Recycle,
  Award,
  AlertTriangle,
  Activity,
  ArrowRight,
  Sparkles,
  Building2,
  Trash2,
  ClipboardCheck,
  RefreshCw,
  ServerOff,
  Calculator,
  Trophy,
  Plus,
  DoorOpen,
  LayoutGrid,
  SlidersHorizontal,
  RotateCcw,
  Check,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { formatNumber, formatDateTime, labelizeCategory } from '../lib/format.js';
import { SUB_ROLES } from '../lib/roles.js';
import {
  WIDGET_CATALOG,
  DEFAULT_ACTIVE_WIDGETS,
  cloneDefaultLayouts,
  loadWidgetPreferences,
  saveWidgetPreferences,
  clearWidgetPreferences,
  mergeBreakpointLayout,
} from '../lib/dashboardWidgets.js';
import { cn } from '../lib/utils.js';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard, RESOURCE_CHART_COLORS } from '../components/ui/ChartCard.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge, statusTone, priorityTone } from '../components/ui/Badge.jsx';
import { LoadingState, EmptyState, secondaryBtnClass } from '../components/ui/EmptyState.jsx';
import { SpotlightHero } from '../components/effects/SpotlightHero.jsx';
import { StarBorder } from '../components/effects/StarBorder.jsx';
import { DashboardWidgetGrid } from '../components/widgets/DashboardWidgetGrid.jsx';
import { WidgetCatalogModal } from '../components/widgets/WidgetCatalogModal.jsx';

const WASTE_COLORS_LIGHT = ['#7C3AED', '#94A3B8', '#3B82F6'];
const WASTE_COLORS_DARK = ['#8B5CF6', '#94A3B8', '#C4B5FD'];

const QUICK_ACTIONS = [
  { label: 'Log Electricity', to: '/electricity', icon: Zap, tone: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100' },
  { label: 'Log Water', to: '/water', icon: Droplets, tone: 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100' },
  { label: 'Log Waste', to: '/waste', icon: Trash2, tone: 'bg-[#211A35] text-[#7C3AED] border-[#A78BFA] hover:bg-[#2E1F4D]' },
  { label: 'Report Issue', to: '/actions', icon: Plus, tone: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100' },
  { label: 'Impact Calc', to: '/impact', icon: Calculator, tone: 'bg-violet-50 text-violet-800 border-violet-200 hover:bg-violet-100' },
  { label: 'Leaderboard', to: '/leaderboard', icon: Trophy, tone: 'bg-[#0B0B14] text-[#CBD5E1] border-[#34344A] hover:bg-[#211A35]' },
];

export function OverviewPage() {
  const { overview, departments, refreshTick, liveEvents, pushToast } = useCampus();
  const { isDark } = useTheme();
  const wasteColors = isDark ? WASTE_COLORS_DARK : WASTE_COLORS_LIGHT;
  const navigate = useNavigate();

  const [electricity, setElectricity] = useState([]);
  const [water, setWater] = useState([]);
  const [waste, setWaste] = useState([]);
  const [tanks, setTanks] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [actionHistory, setActionHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Customizable Dashboard Widgets state (persisted locally)
  const [widgetPrefs, setWidgetPrefs] = useState(() => loadWidgetPreferences());
  const [editingWidgets, setEditingWidgets] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);

  const loadAll = useCallback(() => {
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
    ])
      .then(([eRes, wRes, wsRes, tRes, cRes, hRes, lRes]) => {
        setElectricity(eRes.data || []);
        setWater(wRes.data || []);
        setWaste(wsRes.data || []);
        setTanks(tRes.data || []);
        setComplaints(cRes.data || []);
        setActionHistory(hRes.data || []);
        setLeaderboard(lRes.data || []);
      })
      .catch((err) => setError(err.message || 'Unable to load live campus data.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshTick]);

  // Filter full saved layouts to only currently visible widgets
  const activeSet = useMemo(() => new Set(widgetPrefs.activeIds), [widgetPrefs.activeIds]);

  const visibleLayouts = useMemo(() => {
    const filtered = {};
    Object.keys(widgetPrefs.layouts).forEach((bp) => {
      filtered[bp] = (widgetPrefs.layouts[bp] || []).filter((it) => activeSet.has(it.i));
    });
    return filtered;
  }, [widgetPrefs.layouts, activeSet]);

  const persistBreakpointUpdate = useCallback((bp, updatedLayout) => {
    setWidgetPrefs((prev) => {
      const next = {
        ...prev,
        layouts: mergeBreakpointLayout(prev.layouts, bp, updatedLayout),
      };
      saveWidgetPreferences(next);
      return next;
    });
  }, []);

  const handleToggleWidget = useCallback(
    (id) => {
      const meta = WIDGET_CATALOG.find((w) => w.id === id);
      setWidgetPrefs((prev) => {
        const exists = prev.activeIds.includes(id);
        const nextActiveIds = exists
          ? prev.activeIds.filter((item) => item !== id)
          : [...prev.activeIds, id];
        const next = { ...prev, activeIds: nextActiveIds };
        saveWidgetPreferences(next);
        if (meta) {
          pushToast(
            exists ? 'Widget Hidden' : 'Widget Added',
            `${meta.title} ${exists ? 'removed from' : 'added to'} your dashboard.`,
            'info'
          );
        }
        return next;
      });
    },
    [pushToast]
  );

  const handleRemoveWidget = useCallback(
    (id) => {
      const meta = WIDGET_CATALOG.find((w) => w.id === id);
      setWidgetPrefs((prev) => {
        if (!prev.activeIds.includes(id)) return prev;
        const next = {
          ...prev,
          activeIds: prev.activeIds.filter((item) => item !== id),
        };
        saveWidgetPreferences(next);
        if (meta) {
          pushToast('Widget Hidden', `Re-add "${meta.title}" anytime from Widgets.`, 'info');
        }
        return next;
      });
    },
    [pushToast]
  );

  const handleResetLayout = useCallback(() => {
    clearWidgetPreferences();
    setWidgetPrefs({
      activeIds: [...DEFAULT_ACTIVE_WIDGETS],
      layouts: cloneDefaultLayouts(),
    });
    pushToast('Layout Reset', 'Restored all 8 default dashboard widgets and positions.', 'success');
  }, [pushToast]);

  // Real department-wise resource aggregation
  const deptBreakdown = useMemo(() => {
    const map = new Map();
    departments.forEach((d) => {
      map.set(d.id, {
        code: d.code,
        name: d.name,
        electricity: 0,
        water: 0,
        waterScaled: 0,
        waste: 0,
      });
    });
    electricity.forEach((r) => {
      const entry = map.get(Number(r.department_id));
      if (entry) entry.electricity = +(entry.electricity + Number(r.kwh_used || 0)).toFixed(1);
    });
    water.forEach((r) => {
      const entry = map.get(Number(r.department_id));
      if (entry) {
        entry.water = +(entry.water + Number(r.liters_consumed || 0)).toFixed(1);
        entry.waterScaled = Math.round(entry.water / 10);
      }
    });
    waste.forEach((r) => {
      const entry = map.get(Number(r.department_id));
      if (entry) {
        entry.waste = +(
          entry.waste +
          Number(r.wet_waste_kg || 0) +
          Number(r.dry_waste_kg || 0)
        ).toFixed(1);
      }
    });
    return Array.from(map.values());
  }, [departments, electricity, water, waste]);

  const roomElectricityChart = useMemo(
    () =>
      electricity.slice(0, 6).map((r) => ({
        room: `${r.department_code} ${r.room_number}`,
        actual: Number(r.kwh_used),
        baseline: Number(r.baseline_kwh),
        unusual: Boolean(r.is_unusual),
      })),
    [electricity]
  );

  const wastePie = useMemo(() => {
    if (!overview?.waste) return [];
    return [
      { name: 'Wet Waste', value: Number(overview.waste.total_wet_kg || 0) },
      { name: 'Dry Waste', value: Number(overview.waste.total_dry_kg || 0) },
      { name: 'Recyclable', value: Number(overview.waste.total_recyclable_kg || 0) },
    ].filter((d) => d.value > 0);
  }, [overview]);

  const totalWasteKg = useMemo(
    () =>
      Number(overview?.waste?.total_wet_kg || 0) +
      Number(overview?.waste?.total_dry_kg || 0),
    [overview]
  );

  const topScore = leaderboard.length > 0 ? leaderboard[0]?.total_eco_score : null;
  const openComplaints = complaints.filter((c) => c.status !== 'Resolved');

  const activeAlerts = [
    ...(overview?.electricity?.alerts || []).map((a) => ({
      id: `e-${a.id}`,
      type: 'electricity',
      title: `${a.department_code || 'Dept'} · ${a.room_number}`,
      detail: a.alert_message || `High usage: ${formatNumber(a.kwh_used)} kWh`,
      to: '/electricity',
    })),
    ...(overview?.water?.alerts || []).map((w) => ({
      id: `w-${w.id}`,
      type: 'water',
      title: `${w.department_code || 'Dept'} · ${w.tank_name}`,
      detail: `Leakage detected — ${formatNumber(w.liters_wasted)} L wasted (${w.tank_level_percent}% tank)`,
      to: '/water',
    })),
  ];

  // Unified Recent Activities combining live Socket.IO events + backend action audit history
  const recentActivities = useMemo(() => {
    const liveMapped = liveEvents.slice(0, 3).map((ev) => ({
      id: `live-${ev.id}`,
      actor: 'Live Sensor',
      title: ev.title,
      detail: ev.detail,
      at: ev.at,
      isLive: true,
    }));
    const historyMapped = actionHistory.slice(0, 5).map((h) => ({
      id: `hist-${h.id}`,
      actor: h.updated_by || 'System',
      title: `Ticket #${h.complaint_id} → ${h.new_status}`,
      detail: h.remarks || 'Status updated',
      at: h.created_at,
      isLive: false,
    }));
    return [...liveMapped, ...historyMapped].slice(0, 6);
  }, [liveEvents, actionHistory]);

  const renderWidgetContent = (id) => {
    switch (id) {
      case 'dept-resources':
        return (
          <ChartCard
            fillHeight
            title="Department-wise Resource Usage"
            subtitle="Electricity (kWh) vs Water (×10 L scaled)"
            icon={Building2}
            iconTone="emerald"
            loading={loading}
            isEmpty={deptBreakdown.length === 0}
            emptyTitle="No department data"
            emptyDescription="Add department records in the backend to view this chart."
          >
            <BarChart data={deptBreakdown} barGap={6} accessibilityLayer>
              <CartesianGrid strokeDasharray="3 3" stroke="#29293E" vertical={false} />
              <XAxis dataKey="code" tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#29293E' }} tickLine={false} />
              <YAxis tick={{ fill: '#94A3B8', fontSize: 11.5 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #34344A', fontSize: 12 }}
                formatter={(v, name) =>
                  name === 'Water (×10 L)'
                    ? [`${formatNumber(v * 10)} L`, 'Water']
                    : [`${formatNumber(v)} kWh`, 'Electricity']
                }
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="electricity" name="Electricity (kWh)" fill={RESOURCE_CHART_COLORS.electricity} radius={[6, 6, 0, 0]} maxBarSize={38} />
              <Bar dataKey="waterScaled" name="Water (×10 L)" fill={RESOURCE_CHART_COLORS.water} radius={[6, 6, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ChartCard>
        );

      case 'waste-composition':
        return (
          <ChartCard
            fillHeight
            title="Waste Composition"
            subtitle="Wet, dry & recyclable (kg)"
            icon={Recycle}
            iconTone="emerald"
            loading={loading}
            isEmpty={wastePie.length === 0}
            emptyTitle="No waste logs"
            emptyDescription="Add waste entries to view proportions."
            footer={
              <div className="grid grid-cols-3 gap-1.5">
                {wastePie.map((item, i) => (
                  <div key={item.name} className="rounded-xl bg-[#1B1B30] px-1.5 py-2 text-center border border-[#29293E]">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: wasteColors[i % wasteColors.length] }} />
                      <span className="text-[10px] font-medium text-[#94A3B8] whitespace-nowrap">
                        {item.name === 'Recyclable' ? 'Recycled' : item.name.replace(' Waste', '')}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#F8FAFC] tabular-nums">{formatNumber(item.value, 1)} kg</p>
                  </div>
                ))}
              </div>
            }
          >
            <PieChart accessibilityLayer>
              <Pie data={wastePie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="52%" outerRadius="78%" paddingAngle={3}>
                {wastePie.map((_, i) => (
                  <Cell key={i} fill={wasteColors[i % wasteColors.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => [`${formatNumber(v, 1)} kg`, 'Weight']} />
            </PieChart>
          </ChartCard>
        );

      case 'room-electricity':
        return (
          <ChartCard
            fillHeight
            title="Room Electricity vs Baseline"
            subtitle="Spikes above baseline across monitored labs"
            icon={DoorOpen}
            iconTone="amber"
            loading={loading}
            isEmpty={roomElectricityChart.length === 0}
            emptyTitle="No room readings"
            emptyDescription="Log meter readings on Electricity page."
          >
            <BarChart data={roomElectricityChart} barGap={4} accessibilityLayer>
              <CartesianGrid strokeDasharray="3 3" stroke="#29293E" vertical={false} />
              <XAxis dataKey="room" tick={{ fill: '#94A3B8', fontSize: 10.5 }} axisLine={{ stroke: '#29293E' }} tickLine={false} />
              <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #34344A', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="baseline" name="Baseline (kWh)" fill="#47475D" radius={[5, 5, 0, 0]} maxBarSize={26} />
              <Bar dataKey="actual" name="Actual (kWh)" fill="#D97706" radius={[5, 5, 0, 0]} maxBarSize={26}>
                {roomElectricityChart.map((entry, idx) => (
                  <Cell key={idx} fill={entry.unusual ? '#DC2626' : '#D97706'} />
                ))}
              </Bar>
            </BarChart>
          </ChartCard>
        );

      case 'water-tanks':
        return (
          <Card className="h-full flex flex-col min-h-0">
            <CardHeader
              title="Water Tank Snapshot"
              subtitle="Latest levels from GET /api/water/tanks"
              icon={Droplets}
              iconTone="sky"
              action={<Link to="/water" className="text-xs font-semibold text-[#7C3AED] hover:underline">View all</Link>}
            />
            {tanks.length === 0 ? (
              <EmptyState icon={Droplets} title="No tanks available" description="Log a water tank reading to view levels." />
            ) : (
              <div className="space-y-4 overflow-y-auto flex-1 min-h-0 pr-1">
                {tanks.slice(0, 5).map((t) => {
                  const pct = Math.max(0, Math.min(100, Number(t.tank_level_percent || 0)));
                  return (
                    <div key={t.tank_name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#F8FAFC] truncate">
                          {t.tank_name} <span className="text-[#94A3B8] font-normal">· {t.department_code}</span>
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {t.leakage_detected && <Badge tone="rose" className="!py-0 !px-1.5 !text-[10px]">Leak</Badge>}
                          <span className="font-bold tabular-nums text-[#F8FAFC]">{pct}%</span>
                        </div>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#25253A] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${t.leakage_detected ? 'bg-rose-500' : pct < 45 ? 'bg-amber-500' : 'bg-[#7C3AED]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        );

      case 'active-alerts':
        return (
          <Card className="h-full flex flex-col min-h-0">
            <CardHeader
              title="Active Anomalies & Alerts"
              subtitle="Priority electricity spikes & water leakages"
              icon={AlertTriangle}
              iconTone="rose"
              action={<Link to="/ai" className="text-xs font-semibold text-[#7C3AED] hover:underline">AI Analysis</Link>}
            />
            {activeAlerts.length === 0 ? (
              <EmptyState icon={Sparkles} title="All systems nominal" description="No active spikes or leakage alerts reported." />
            ) : (
              <div className="space-y-2.5 overflow-y-auto flex-1 min-h-0 pr-1">
                {activeAlerts.map((a) => (
                  <Link
                    key={a.id}
                    to={a.to}
                    className={`block rounded-xl border p-3.5 transition-colors ${
                      a.type === 'water'
                        ? 'bg-rose-50/70 border-rose-200 hover:bg-rose-50'
                        : 'bg-amber-50/70 border-amber-200 hover:bg-amber-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-[#F8FAFC] truncate">{a.title}</span>
                      <Badge tone={a.type === 'water' ? 'rose' : 'amber'}>{a.type === 'water' ? 'Leakage' : 'Spike'}</Badge>
                    </div>
                    <p className="text-xs text-[#94A3B8]">{a.detail}</p>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        );

      case 'recent-activities':
        return (
          <Card className="h-full flex flex-col min-h-0">
            <CardHeader
              title="Recent Activities"
              subtitle="Audit history & live Socket.IO events"
              icon={Activity}
              iconTone="emerald"
              action={<Link to="/actions" className="text-xs font-semibold text-[#7C3AED] hover:underline">All logs</Link>}
            />
            {recentActivities.length === 0 ? (
              <EmptyState icon={Activity} title="No activity yet" description="Actions and live sensor events appear here." />
            ) : (
              <div className="overflow-y-auto flex-1 min-h-0 pr-1">
                <ol className="relative border-l-2 border-[#2E1F4D] ml-2 space-y-3.5 pl-5">
                  {recentActivities.map((act) => (
                    <li key={act.id} className="relative">
                      <span
                        className={`absolute -left-[25px] top-1.5 w-3 h-3 rounded-full ring-4 ring-white ${
                          act.isLive ? 'bg-[#3B82F6]' : 'bg-[#7C3AED]'
                        }`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-[#F8FAFC] truncate">{act.title}</span>
                          {act.isLive && (
                            <Badge tone="emerald" className="!py-0 !px-1.5 !text-[10px]">Live</Badge>
                          )}
                        </div>
                        <span className="text-[10.5px] text-[#94A3B8] tabular-nums shrink-0">
                          {formatDateTime(act.at).split(',')[1]?.trim()}
                        </span>
                      </div>
                      <p className="text-xs text-[#94A3B8] mt-0.5 leading-snug">
                        {act.detail} <span className="text-[#94A3B8]">· {act.actor}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </Card>
        );

      case 'recent-complaints':
        return (
          <DataTable
            fillHeight
            title="Recent Campus Complaints"
            subtitle="Live from GET /api/actions/complaints"
            icon={ClipboardCheck}
            iconTone="emerald"
            action={<Link to="/actions" className="text-xs font-semibold text-[#7C3AED] hover:underline inline-flex items-center gap-1">Manage All <ArrowRight className="w-3.5 h-3.5" /></Link>}
            rows={complaints.slice(0, 6)}
            loading={loading}
            emptyTitle="No complaints found"
            emptyDescription="Submit a complaint under Actions & Issues."
            columns={[
              { key: 'title', header: 'Issue', render: (c) => (<><p className="font-semibold text-[#F8FAFC] text-[13px]">{c.title}</p><p className="text-[11px] text-[#94A3B8]">{c.location}</p></>) },
              { key: 'category', header: 'Category', cellClassName: 'text-xs text-[#94A3B8] whitespace-nowrap', render: (c) => labelizeCategory(c.category) },
              { key: 'priority', header: 'Priority', render: (c) => <Badge tone={priorityTone(c.priority)} className="capitalize">{c.priority}</Badge> },
              { key: 'status', header: 'Status', render: (c) => <Badge tone={statusTone(c.status)} dot>{c.status}</Badge> },
            ]}
          />
        );

      case 'top-performer':
        return (
          <Card className="h-full bg-gradient-to-br from-[#7C3AED] via-[#6D28D9] to-[#7C3AED] !border-[#7C3AED] text-white flex flex-col justify-between overflow-hidden">
            <div className="min-h-0 overflow-y-auto">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2E1F4D]/15 border border-[#A78BFA]/25 text-[#2E1F4D] text-[11px] font-semibold">
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Top Green Performer</span>
                </span>
                <Link to="/leaderboard" className="text-xs font-semibold text-[#2E1F4D] hover:text-white inline-flex items-center gap-1 shrink-0">
                  Rankings <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {leaderboard[0] ? (
                <>
                  <p className="text-lg font-bold tracking-tight text-white">{leaderboard[0].department_name}</p>
                  <p className="text-xs text-[#2E1F4D]/75 mt-0.5">{leaderboard[0].class_or_room} · {leaderboard[0].badge}</p>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold tabular-nums text-[#2E1F4D]">{formatNumber(leaderboard[0].total_eco_score, 1)}</span>
                    <span className="text-xs text-[#2E1F4D]/70">/ 100 Score</span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white/10 border border-white/10 py-2">
                      <p className="text-[10px] text-[#2E1F4D]/70">Elec</p>
                      <p className="text-sm font-bold tabular-nums">{leaderboard[0].electricity_score}</p>
                    </div>
                    <div className="rounded-xl bg-white/10 border border-white/10 py-2">
                      <p className="text-[10px] text-[#2E1F4D]/70">Water</p>
                      <p className="text-sm font-bold tabular-nums">{leaderboard[0].water_score}</p>
                    </div>
                    <div className="rounded-xl bg-white/10 border border-white/10 py-2">
                      <p className="text-[10px] text-[#2E1F4D]/70">Waste</p>
                      <p className="text-sm font-bold tabular-nums">{leaderboard[0].waste_score}</p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#2E1F4D]/75">No leaderboard data yet.</p>
              )}
            </div>
            <p className="mt-4 pt-3 border-t border-white/10 text-[11.5px] text-[#2E1F4D]/75 truncate shrink-0">
              {leaderboard[0]?.reward_title || 'Monthly Green Trophy'}
            </p>
          </Card>
        );

      default:
        return null;
    }
  };

  if (loading && !overview) {
    return <LoadingState label="Loading Eco-Nexa AI Command Center..." />;
  }

  const activeCatalogItems = WIDGET_CATALOG.filter((w) => activeSet.has(w.id));

  return (
    <div className="space-y-6">
      {/* Unified Executive Hero */}
      <SpotlightHero className="p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2E1F4D]/15 border border-[#A78BFA]/30 text-[#2E1F4D] text-[11px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Eco-Nexa AI · Enterprise Admin Panel
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#3B82F6]/25 border border-[#C4B5FD]/40 text-[#2E1F4D] text-[11px] font-semibold">
                Live Backend Connected
              </span>
            </div>
            <h2 className="premium-heading text-2xl sm:text-[30px] font-extrabold tracking-tight text-white leading-tight">
              Your entire campus sustainability command center.
            </h2>
            <p className="text-sm text-[#2E1F4D]/80 mt-2 leading-relaxed">
              Electricity, water, waste, rankings, alerts, live activities &amp; quick actions — unified in one customizable AI workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <StarBorder
              onClick={() => navigate('/ai')}
              color="#2E1F4D"
              trailColor="#3B82F6"
              backgroundColor="#5B21B6"
              textColor="#FFFFFF"
              borderColor="rgba(196,181,253,0.28)"
              duration={4}
              stars={2}
              trailLength={0.3}
              thickness={1.5}
              radius={12}
              glow={0.75}
              sparkle
              hover="lap"
              clickPulse
              className="px-5 py-2.5 text-sm font-bold shadow-lg shadow-black/15"
            >
              <Sparkles className="w-4 h-4 text-[#C4B5FD]" />
              Open AI Assistant
            </StarBorder>
            <Link
              to="/impact"
              className="inline-flex items-center gap-2 rounded-xl border border-[#A78BFA]/35 bg-white/10 hover:bg-white/18 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Impact Calculator
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </SpotlightHero>

      {/* Quick Action Buttons Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {QUICK_ACTIONS.map((qa, i) => {
          const Icon = qa.icon;
          return (
            <motion.div
              key={qa.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
            >
              <Link
                to={qa.to}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold shadow-[0_1px_2px_rgba(124,58,237,0.03)] transition-all ${qa.tone}`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{qa.label}</span>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {error && (
        <Card>
          <EmptyState
            icon={ServerOff}
            title="Could not reach backend API"
            description={error}
            action={
              <button type="button" onClick={loadAll} className={secondaryBtnClass}>
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            }
          />
        </Card>
      )}

      {/* Staggered Animated KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          delay={0}
          label="Total Electricity Consumption"
          value={formatNumber(overview?.electricity?.total_kwh || 0)}
          unit="kWh"
          icon={Zap}
          tone="amber"
          sublabel={`${electricity.length} backend readings`}
          badge={
            (overview?.electricity?.unusual_alerts_count || 0) > 0
              ? `${overview.electricity.unusual_alerts_count} spike alert`
              : 'Normal'
          }
          badgeTone={(overview?.electricity?.unusual_alerts_count || 0) > 0 ? 'warning' : 'success'}
          loading={loading}
        />
        <StatCard
          delay={0.06}
          label="Total Water Consumption"
          value={formatNumber(overview?.water?.total_liters_consumed || 0)}
          unit="L"
          icon={Droplets}
          tone="sky"
          sublabel={`${formatNumber(overview?.water?.total_liters_wasted || 0)} L wasted`}
          badge={
            (overview?.water?.leakage_alerts_count || 0) > 0
              ? `${overview.water.leakage_alerts_count} leakage`
              : 'No leaks'
          }
          badgeTone={(overview?.water?.leakage_alerts_count || 0) > 0 ? 'danger' : 'success'}
          loading={loading}
        />
        <StatCard
          delay={0.12}
          label="Total Waste Generated"
          value={formatNumber(totalWasteKg, 1)}
          unit="kg"
          icon={Trash2}
          tone="emerald"
          sublabel={`${formatNumber(overview?.waste?.recycling_rate_pct || 0, 1)}% recycling rate`}
          badge={`${formatNumber(overview?.waste?.total_recyclable_kg || 0, 1)} kg recycled`}
          badgeTone="success"
          loading={loading}
        />
        <StatCard
          delay={0.18}
          label="Top Green Score"
          value={topScore !== null ? formatNumber(topScore, 1) : '—'}
          unit={topScore !== null ? '/ 100' : ''}
          icon={Award}
          tone="violet"
          sublabel={`${openComplaints.length} open / ${complaints.length} complaints`}
          badge={leaderboard[0]?.department_code || 'Backend'}
          badgeTone="success"
          loading={loading}
        />
      </div>

      {/* Department Admin Workspaces (under Main Admin) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">Department Admin Workspaces</h3>
            <p className="text-xs text-[#94A3B8]">Sub-admins directly under Main Admin</p>
          </div>
          <Link to="/login" className="text-xs font-semibold text-[#7C3AED] hover:underline inline-flex items-center gap-1">
            Switch Role <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {SUB_ROLES.map((role) => {
            const Icon = role.icon;
            const alertCount =
              role.id === 'electricity_admin'
                ? overview?.electricity?.unusual_alerts_count || 0
                : role.id === 'water_admin'
                ? overview?.water?.leakage_alerts_count || 0
                : 0;
            const statText =
              role.id === 'electricity_admin'
                ? `${formatNumber(overview?.electricity?.total_kwh || 0)} kWh`
                : role.id === 'water_admin'
                ? `${formatNumber(overview?.water?.total_liters_consumed || 0)} L`
                : `${formatNumber(totalWasteKg, 1)} kg`;
            return (
              <Link
                key={role.id}
                to={role.defaultRoute}
                className="group bg-white rounded-2xl border border-[#29293E] p-4 shadow-[0_1px_2px_rgba(124,58,237,0.04)] hover:border-[#7C3AED] hover:shadow-[0_6px_18px_rgba(124,58,237,0.08)] transition-all flex items-start justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${role.accentBg}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-[#F8FAFC] truncate">{role.label}</p>
                    <p className="text-xs text-[#94A3B8] tabular-nums">{statText}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  {alertCount > 0 ? (
                    <Badge tone={role.id === 'water_admin' ? 'rose' : 'amber'}>
                      {alertCount} alert{alertCount > 1 ? 's' : ''}
                    </Badge>
                  ) : (
                    <Badge tone="emerald">Healthy</Badge>
                  )}
                  <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#7C3AED]" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Customizable Dashboard Widgets Toolbar */}
      <div className="space-y-3">
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors',
            editingWidgets
              ? 'bg-[#211A35] border-[#C4B5FD]'
              : 'bg-white border-[#29293E] shadow-[0_1px_2px_rgba(124,58,237,0.03)]'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="w-8 h-8 rounded-xl bg-[#211A35] text-[#7C3AED] border border-[#2E1F4D] flex items-center justify-center shrink-0">
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-[#F8FAFC]">Dashboard Widgets</h3>
                <Badge tone={editingWidgets ? 'emerald' : 'slate'} className="!py-0.5 !px-2 !text-[10.5px]">
                  {widgetPrefs.activeIds.length}/{WIDGET_CATALOG.length} active
                </Badge>
              </div>
              <p className="text-xs text-[#94A3B8] leading-snug">
                {editingWidgets
                  ? 'Drag widget bars to rearrange · Pull bottom-right corners to resize · Saved automatically'
                  : 'Personalize this grid — rearrange, resize, add or hide optional widgets'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setCatalogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#34344A] bg-white px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:bg-[#0B0B14] hover:border-[#7C3AED] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add / Remove
            </button>

            <button
              type="button"
              onClick={handleResetLayout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#34344A] bg-white px-3 py-1.5 text-xs font-semibold text-[#94A3B8] hover:bg-[#0B0B14] hover:text-[#7C3AED] transition-colors"
              title="Restore default widget layout"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Layout
            </button>

            <button
              type="button"
              onClick={() => setEditingWidgets((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors border',
                editingWidgets
                  ? 'bg-[#7C3AED] text-white border-[#7C3AED] hover:bg-[#5B21B6]'
                  : 'bg-[#211A35] text-[#7C3AED] border-[#C4B5FD] hover:bg-[#2E1F4D]'
              )}
            >
              {editingWidgets ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Done Customizing
                </>
              ) : (
                <>
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  Customize Layout
                </>
              )}
            </button>
          </div>
        </div>

        {/* Responsive Draggable & Resizable Widget Grid */}
        {activeCatalogItems.length === 0 ? (
          <Card>
            <EmptyState
              icon={LayoutGrid}
              title="All dashboard widgets are hidden"
              description="Add optional widgets back or reset to the default Eco-Nexa AI layout."
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCatalogOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#5B21B6] px-4 py-2 text-xs font-bold text-white transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Widgets
                  </button>
                  <button type="button" onClick={handleResetLayout} className={secondaryBtnClass}>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Layout
                  </button>
                </div>
              }
            />
          </Card>
        ) : (
          <DashboardWidgetGrid
            activeItems={activeCatalogItems}
            layouts={visibleLayouts}
            editing={editingWidgets}
            onPersistLayout={persistBreakpointUpdate}
            onRemoveWidget={handleRemoveWidget}
            renderWidgetContent={renderWidgetContent}
          />
        )}
      </div>

      {/* Add / Remove Optional Widgets Modal */}
      <WidgetCatalogModal
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        catalog={WIDGET_CATALOG}
        activeIds={widgetPrefs.activeIds}
        onToggle={handleToggleWidget}
        onReset={handleResetLayout}
      />
    </div>
  );
}
