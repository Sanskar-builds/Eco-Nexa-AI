import { useEffect, useState, useMemo, useCallback } from 'react';
import { GlassActionButton } from '../components/liquid-glass.jsx';
import {
  Zap,
  Plus,
  AlertTriangle,
  IndianRupee,
  Filter,
  Building2,
  DoorOpen,
  RefreshCw,
  ServerOff,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../components/ui/SeriesFilterBar.jsx';
import { formatNumber, formatINR, formatMonth, MONTHS_OPTIONS } from '../lib/format.js';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard, RESOURCE_CHART_COLORS } from '../components/ui/ChartCard.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { ElectricityRoomHeatmap } from '../components/electricity/ElectricityRoomHeatmap.jsx';
import { Room3DCard, AnimatedKwhValue } from '../components/electricity/Room3DCard.jsx';
import { GlassDateReelField, toLocalMonthString } from '../components/liquid-glass.jsx';
import { BASE_ROOM_SENSORS } from '../data/electricityHeatmapData.js';
import { DataSourceSwitch } from '../components/DataSourceSwitch.jsx';
import { DepartmentEmptyState } from '../components/DepartmentEmptyState.jsx';
import {
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

const DEPT_SERIES_PALETTE = [
  '#3B82F6', // 1st department: Blue
  '#20D6A0', // 2nd department: Green
  '#F472B6', // 3rd department: Pink
  '#FFB547', // 4th department: Amber
  '#A78BFA', // 5th department: Violet
  '#00E5FF', // 6th department: Cyan
];

const WEEK_DAYS = [
  { id: 'Mon', label: 'Mon', full: 'Monday', factor: 0.96 },
  { id: 'Tue', label: 'Tue', full: 'Tuesday', factor: 1.04 },
  { id: 'Wed', label: 'Wed', full: 'Wednesday', factor: 1.08 },
  { id: 'Thu', label: 'Thu', full: 'Thursday', factor: 1.02 },
  { id: 'Fri', label: 'Fri', full: 'Friday', factor: 0.98 },
  { id: 'Sat', label: 'Sat', full: 'Saturday', factor: 0.72 },
  { id: 'Sun', label: 'Sun', full: 'Sunday', factor: 0.56 },
];

export function ElectricityPage() {
  const {
    departments,
    isDepartmentMode,
    departmentDashboard,
    departmentLoading,
    refreshTick,
    pushToast,
    triggerRefresh,
    liveElectricityRooms,
    socketConnected,
  } = useCampus();

  const { isPulse } = useTheme();
  const [selectedBranch, setSelectedBranch] = useState('');
  const [timeView, setTimeView] = useState('weekly'); // 'monthly' | 'weekly' | 'daily'
  const [selectedDay, setSelectedDay] = useState('Wed');
  const [selectedRoomSeries, setSelectedRoomSeries] = useState('kwh');
  const [records, setRecords] = useState([]);
  const [unusualRecords, setUnusualRecords] = useState([]);
  const [summary, setSummary] = useState({ total_kwh: 0, alerts_count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Backend-supported query filters
  const [deptFilter, setDeptFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');

  // Log reading modal (POST /api/electricity)
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    room_number: '',
    month: '2026-12',
    kwh_used: '',
    baseline_kwh: '1800',
  });

  const loadData = useCallback(() => {
    if (isDepartmentMode) {
      setLoading(departmentLoading);
      setError('');
      let list = departmentDashboard?.hasData ? [...(departmentDashboard.electricity || [])] : [];
      if (deptFilter) {
        list = list.filter((r) => Number(r.department_id) === Number(deptFilter));
      }
      if (monthFilter) {
        list = list.filter((r) => String(r.month || '').includes(monthFilter));
      }
      const totalKwh = +list.reduce((s, r) => s + Number(r.kwh_used || 0), 0).toFixed(2);
      const unusual = list.filter((r) => r.is_unusual);
      setRecords(list);
      setSummary({ total_kwh: totalKwh, alerts_count: unusual.length });
      setUnusualRecords(unusual);
      return;
    }

    setLoading(true);
    setError('');
    const params = { department_id: deptFilter, month: monthFilter };
    Promise.all([
      api.getElectricity(params),
      api.getUnusualElectricity(params),
    ])
      .then(([listRes, unusualRes]) => {
        setRecords(listRes.data || []);
        setSummary(listRes.summary || { total_kwh: 0, alerts_count: 0 });
        setUnusualRecords(unusualRes.data || []);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load electricity records.');
      })
      .finally(() => setLoading(false));
  }, [deptFilter, monthFilter, isDepartmentMode, departmentDashboard, departmentLoading]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const totalCost = useMemo(
    () => records.reduce((s, r) => s + Number(r.cost_inr || 0), 0),
    [records]
  );

  const deptChartData = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      const code = r.department_code || `Dept-${r.department_id}`;
      const existing = map.get(code) || { code, kwh: 0, baseline: 0 };
      existing.kwh = +(existing.kwh + Number(r.kwh_used || 0)).toFixed(1);
      existing.baseline = +(existing.baseline + Number(r.baseline_kwh || 0)).toFixed(1);
      map.set(code, existing);
    });
    return Array.from(map.values());
  }, [records]);

  const allBranchItems = useMemo(() => {
    return deptChartData.map((d, i) => ({
      id: d.code,
      label: d.code,
      color: DEPT_SERIES_PALETTE[i % DEPT_SERIES_PALETTE.length],
    }));
  }, [deptChartData]);

  const allBranchCodes = useMemo(
    () => allBranchItems.map((d) => d.id),
    [allBranchItems]
  );

  // Strictly ONE department selected at all times; persists across Monthly / Weekly / Daily switches
  const activeBranch = resolveSingleSelection(selectedBranch, allBranchCodes);
  const activeBranchMeta = useMemo(
    () => allBranchItems.find((b) => b.id === activeBranch) || allBranchItems[0] || null,
    [allBranchItems, activeBranch]
  );
  const activeBranchColor = activeBranchMeta?.color || (isPulse ? '#3B82F6' : '#D4AF37');

  const handleSelectBranch = (branchId) => {
    setSelectedBranch(resolveSingleSelection(branchId, allBranchCodes));
  };

  // Single-department actual records (never mixes multiple departments together)
  const activeBranchRecords = useMemo(() => {
    if (!activeBranch) return records;
    return records.filter(
      (r) => (r.department_code || `Dept-${r.department_id}`) === activeBranch
    );
  }, [records, activeBranch]);

  // Consumption chart series based on selected view (Monthly / Weekly / Daily) for ONLY the active department
  const electricitySeriesData = useMemo(() => {
    if (!activeBranch) return [];

    if (timeView === 'monthly') {
      const byMonth = new Map();
      activeBranchRecords.forEach((r) => {
        const mKey = String(r.month || 'Unknown');
        const prev = byMonth.get(mKey) || { label: formatMonth(mKey), kwh: 0, baseline: 0, rooms: 0 };
        prev.kwh = +(prev.kwh + Number(r.kwh_used || 0)).toFixed(1);
        prev.baseline = +(prev.baseline + Number(r.baseline_kwh || 0)).toFixed(1);
        prev.rooms += 1;
        byMonth.set(mKey, prev);
      });
      return Array.from(byMonth.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, val]) => val);
    }

    // For Weekly & Daily views: derive day-wise breakdown from active department's rooms
    // (Simulated sensor baseline when backend /api/electricity only stores monthly totals)
    const deptRooms = BASE_ROOM_SENSORS.filter((r) => r.department_code === activeBranch);
    const baseDailyTotal =
      deptRooms.length > 0
        ? deptRooms.reduce((sum, r) => sum + Number(r.daily_kwh || 0), 0)
        : activeBranchRecords.reduce((sum, r) => sum + Number(r.kwh_used || 0), 0) / 30;
    const baseDailyRef =
      deptRooms.length > 0
        ? deptRooms.reduce((sum, r) => sum + Number(r.daily_baseline_kwh || 0), 0)
        : activeBranchRecords.reduce((sum, r) => sum + Number(r.baseline_kwh || 0), 0) / 30;

    if (timeView === 'weekly') {
      return WEEK_DAYS.map((day) => ({
        dayId: day.id,
        label: day.label,
        fullLabel: `${day.full} (${activeBranch})`,
        kwh: +(baseDailyTotal * day.factor).toFixed(1),
        baseline: +baseDailyRef.toFixed(1),
      }));
    }

    // Daily view: inspect individual rooms of ONLY the selected department on the chosen day
    const dayObj = WEEK_DAYS.find((d) => d.id === selectedDay) || WEEK_DAYS[2];
    if (deptRooms.length > 0) {
      return deptRooms.map((r) => ({
        label: r.room_number,
        fullLabel: `${r.department_code} · ${r.room_number} (${dayObj.full})`,
        kwh: +(Number(r.daily_kwh || 0) * dayObj.factor).toFixed(1),
        baseline: +Number(r.daily_baseline_kwh || 0).toFixed(1),
      }));
    }
    return activeBranchRecords.map((r) => ({
      label: r.room_number,
      fullLabel: `${activeBranch} · ${r.room_number} (${dayObj.full})`,
      kwh: +((Number(r.kwh_used || 0) / 30) * dayObj.factor).toFixed(1),
      baseline: +(Number(r.baseline_kwh || 0) / 30).toFixed(1),
    }));
  }, [activeBranch, activeBranchRecords, timeView, selectedDay]);

  const roomChartData = useMemo(
    () =>
      activeBranchRecords.map((r) => ({
        label: `${r.room_number} (${String(r.month).slice(5)})`,
        kwh: Number(r.kwh_used),
        baseline: Number(r.baseline_kwh),
        isUnusual: Boolean(r.is_unusual),
      })),
    [activeBranchRecords]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    const formElement = e.currentTarget?.tagName === 'FORM' ? e.currentTarget : e.currentTarget?.form;
    if (formElement && !formElement.reportValidity()) return false;
    setSubmitting(true);
    try {
      await api.addElectricity({
        department_id: Number(form.department_id),
        room_number: form.room_number.trim(),
        month: form.month,
        kwh_used: Number(form.kwh_used),
        baseline_kwh: Number(form.baseline_kwh || 1800),
      });
      pushToast('Reading Logged', 'Saved to backend & broadcast via Socket.IO.', 'success');
      setModalOpen(false);
      setForm({ department_id: '1', room_number: '', month: '2026-12', kwh_used: '', baseline_kwh: '1800' });
      triggerRefresh();
      return true;
    } catch (err) {
      pushToast('Save Failed', err.message, 'danger');
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Live API Status Bar */}
      <div className="rounded-2xl border border-[#A78BFA] bg-[#211A35] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#7C3AED]">
          <Badge tone="emerald" dot>Live Backend API</Badge>
          <span className="font-medium">
            Powered by <code className="font-mono">/api/electricity</code>,{' '}
            <code className="font-mono">/api/electricity/unusual</code> &amp; Socket.IO <code className="font-mono">iot:electricity</code>.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DataSourceSwitch />
          {!isDepartmentMode && (
            <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
              <Plus className="w-4 h-4" />
              Log Meter Reading
            </button>
          )}
        </div>
      </div>

      {isDepartmentMode && !departmentLoading && !departmentDashboard?.hasData ? (
        <DepartmentEmptyState section="Electricity" />
      ) : (
        <>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Electricity Usage"
          value={formatNumber(summary.total_kwh)}
          unit="kWh"
          icon={Zap}
          tone="amber"
          sublabel={`${records.length} backend meter reading(s)`}
          loading={loading}
        />
        <StatCard
          label="Estimated Tariff Cost"
          value={formatINR(totalCost)}
          icon={IndianRupee}
          tone="emerald"
          sublabel="Sum of backend cost_inr records"
          loading={loading}
        />
        <StatCard
          label="Unusual Spike Alerts"
          value={formatNumber(unusualRecords.length)}
          icon={AlertTriangle}
          tone={unusualRecords.length > 0 ? 'rose' : 'emerald'}
          sublabel="From GET /api/electricity/unusual"
          badge={unusualRecords.length > 0 ? 'Action needed' : 'Healthy'}
          badgeTone={unusualRecords.length > 0 ? 'danger' : 'success'}
          loading={loading}
        />
      </div>

      {/* Live Backend Socket.IO Appliance Stream (electricity-live-data every 10s) */}
      {liveElectricityRooms.length > 0 && (
        <Card>
          <CardHeader
            title="Live Classroom Appliances (Socket.IO Stream)"
            subtitle="Real-time fan/light/AC wattage & schedule check from electricity-live-data (10s ticks)"
            icon={Zap}
            iconTone="emerald"
            action={
              <Badge tone={socketConnected ? 'emerald' : 'slate'} dot>
                {socketConnected ? 'Live 10s Stream' : 'Reconnecting'}
              </Badge>
            }
          />
          <div className="elec-3d-stage grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {liveElectricityRooms.map((rm) => {
              const isAlert = Boolean(rm.schedule_check?.alert_triggered);
              const isOn = rm.appliance_state === 'ON' || Number(rm.watts || 0) > 0;
              const watts = Number(rm.watts || 0);
              const fillWidth = isOn ? Math.max(12, Math.min(100, (watts / 400) * 100)) : 4;
              const borderColor = isAlert
                ? 'rgba(251, 113, 133, 0.56)'
                : isOn
                ? 'rgba(231, 191, 121, 0.42)'
                : 'rgba(32, 214, 160, 0.34)';
              const barGradient = isAlert
                ? 'linear-gradient(90deg, #9F1239, #E11D48, #FB7185)'
                : isOn
                ? 'linear-gradient(90deg, #A16207, #D4AF37, #F2DFA8)'
                : 'linear-gradient(90deg, #047857, #10B981, #5EEAD4)';
              return (
                <Room3DCard
                  key={`${rm.department_code}-${rm.room_number}`}
                  style={{ borderColor }}
                  className="rounded-2xl border p-4 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#FAF7F0] truncate">
                      {rm.department_code} · {rm.room_number}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                        isAlert
                          ? 'border-rose-400/55 bg-rose-950/75 text-rose-100'
                          : isOn
                          ? 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                          : 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'
                      }`}
                    >
                      {isAlert && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 elec-alert-dot" aria-hidden="true" />}
                      {isAlert ? 'After-Hours' : isOn ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="font-extrabold text-base tabular-nums text-white leading-none flex items-baseline gap-1.5 flex-wrap">
                    <span>
                      <AnimatedKwhValue value={watts} decimals={0} /> W
                    </span>
                    <span className="text-[10.5px] font-normal text-[#9EA6B2]">
                      ({formatNumber(rm.kwh_used || 0, 1)} kWh est.)
                    </span>
                  </p>
                  <div className="elec-energy-bar-track h-1.5 w-full">
                    <div
                      className="elec-energy-bar-fill"
                      style={{ width: `${fillWidth}%`, background: barGradient }}
                    />
                  </div>
                  <p className="text-[10.5px] text-[#9EA6B2] truncate">
                    Occupancy: {rm.occupancy ?? 0} · {rm.status || rm.appliance_status || (isOn ? 'Active' : 'Idle')}
                  </p>
                </Room3DCard>
              );
            })}
          </div>
        </Card>
      )}

      {/* Interactive Electricity Room Heatmap (Simulated Sensor Data) */}
      <ElectricityRoomHeatmap />

      {/* Backend-Supported Filters */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7C3AED]">
              <Filter className="w-3.5 h-3.5" /> Filters
            </span>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter by department"
              className="rounded-xl border border-[#34344A] bg-[#151525] px-3 py-1.5 text-xs font-medium text-[#F8FAFC]"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by month"
              className="rounded-xl border border-[#34344A] bg-[#151525] px-3 py-1.5 text-xs font-medium text-[#F8FAFC]"
            >
              {MONTHS_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeptFilter('');
              setMonthFilter('');
            }}
            className="rounded-xl border border-[#34344A] bg-[#151525] hover:bg-[#211A35] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1]"
          >
            Reset Filters
          </button>
        </div>
      </Card>

      {error ? (
        <Card>
          <EmptyState
            icon={ServerOff}
            title="Could not load electricity data"
            description={error}
            action={
              <button type="button" onClick={loadData} className={secondaryBtnClass}>
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ChartCard
              title={`Electricity Consumption (${activeBranch || 'Department'})`}
              subtitle={
                timeView === 'monthly'
                  ? 'Actual monthly kWh from GET /api/electricity · One department at a time'
                  : timeView === 'weekly'
                  ? 'Simulated day-wise breakdown (Mon–Sun) · Click a bar to inspect that day'
                  : `Simulated ${WEEK_DAYS.find((d) => d.id === selectedDay)?.full || selectedDay} room usage for ${activeBranch}`
              }
              icon={Building2}
              iconTone="emerald"
              height={280}
              loading={loading}
              isEmpty={electricitySeriesData.length === 0}
              emptyTitle="No electricity records"
              emptyDescription="Try clearing filters or log a meter reading."
              action={
                <div
                  className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-black/30 p-0.5"
                  role="tablist"
                  aria-label="Electricity time range"
                >
                  {[
                    { id: 'monthly', label: 'Monthly' },
                    { id: 'weekly', label: 'Weekly' },
                    { id: 'daily', label: 'Daily' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={timeView === item.id}
                      onClick={() => setTimeView(item.id)}
                      className={`rounded-md px-2.5 py-1 text-[10.5px] font-bold transition-colors cursor-pointer ${
                        timeView === item.id
                          ? 'bg-[var(--accent)] text-[#05090D]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              }
              footer={
                <div className="space-y-2.5">
                  {allBranchItems.length > 0 && (
                    <SeriesFilterBar
                      items={allBranchItems}
                      selectedId={activeBranch}
                      onSelect={handleSelectBranch}
                      ariaLabel="Select single electricity department"
                    />
                  )}
                  {(timeView === 'weekly' || timeView === 'daily') && (
                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select day of week">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mr-1">
                        Day:
                      </span>
                      {WEEK_DAYS.map((day) => {
                        const isDayActive = timeView === 'daily' && selectedDay === day.id;
                        return (
                          <button
                            key={day.id}
                            type="button"
                            onClick={() => {
                              setSelectedDay(day.id);
                              setTimeView('daily');
                            }}
                            className={`rounded-md border px-2 py-0.5 text-[10.5px] font-semibold transition-all cursor-pointer ${
                              isDayActive
                                ? 'border-[var(--accent)] bg-[var(--bg-accent-soft)] text-[var(--accent)]'
                                : 'border-[var(--border-subtle)] bg-black/20 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                      <span className="ml-auto text-[10px] font-semibold text-amber-300/90">
                        Simulated daily split
                      </span>
                    </div>
                  )}
                </div>
              }
            >
              <BarChart
                data={electricitySeriesData}
                accessibilityLayer
                margin={{ top: 14, right: 12, left: -8, bottom: 4 }}
                onClick={(state) => {
                  if (timeView === 'weekly' && state?.activePayload?.[0]?.payload?.dayId) {
                    setSelectedDay(state.activePayload[0].payload.dayId);
                    setTimeView('daily');
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#82929E', fontSize: 11.5, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
                <YAxis tick={{ fill: '#82929E', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: `${activeBranchColor}18` }}
                  contentStyle={{ borderRadius: 12, border: `1px solid ${activeBranchColor}66`, fontSize: 12 }}
                  formatter={(v) => [`${formatNumber(v, 1)} kWh`, `${activeBranch} (${timeView === 'monthly' ? 'Actual' : 'Est. Daily'})`]}
                  labelFormatter={(lbl, payload) => payload?.[0]?.payload?.fullLabel || lbl}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="kwh"
                  name={`${activeBranch || 'Department'} (kWh)`}
                  fill={activeBranchColor}
                  radius={[7, 7, 0, 0]}
                  maxBarSize={42}
                  style={{ cursor: timeView === 'weekly' ? 'pointer' : 'default' }}
                  animationDuration={550}
                />
              </BarChart>
            </ChartCard>

            <ChartCard
              title={`Room-wise Usage vs Baseline (${activeBranch || 'All'})`}
              subtitle="Filtered to selected department · Spikes >120% baseline highlighted in red"
              icon={DoorOpen}
              iconTone="amber"
              height={275}
              loading={loading}
              isEmpty={roomChartData.length === 0}
              emptyTitle="No room readings match"
              emptyDescription="Adjust filters or log a new room meter reading."
              footer={
                <SeriesFilterBar
                  items={[
                    { id: 'kwh', label: 'Actual (kWh)', color: RESOURCE_CHART_COLORS.electricity },
                    { id: 'baseline', label: 'Baseline (kWh)', color: '#94A3B8' },
                  ]}
                  selectedId={selectedRoomSeries}
                  onSelect={(id) => setSelectedRoomSeries(resolveSingleSelection(id, ['kwh', 'baseline']))}
                  ariaLabel="Select room electricity series"
                />
              }
            >
              <BarChart data={roomChartData} barGap={4} accessibilityLayer>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#82929E', fontSize: 10.5 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
                <YAxis tick={{ fill: '#82929E', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
                  contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {selectedRoomSeries === 'baseline' && (
                  <Bar dataKey="baseline" name="Baseline (kWh)" fill="#94A3B8" radius={[6, 6, 0, 0]} maxBarSize={36} />
                )}
                {selectedRoomSeries === 'kwh' && (
                  <Bar dataKey="kwh" name="Actual (kWh)" fill={RESOURCE_CHART_COLORS.electricity} radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {roomChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.isUnusual ? '#DC2626' : RESOURCE_CHART_COLORS.electricity} />
                    ))}
                  </Bar>
                )}
              </BarChart>
            </ChartCard>
          </div>

          {/* Unusual Consumption Alerts */}
          <Card>
            <CardHeader
              title="Unusual Consumption Alerts"
              subtitle="Returned live by GET /api/electricity/unusual"
              icon={AlertTriangle}
              iconTone="rose"
              action={<Badge tone={unusualRecords.length > 0 ? 'rose' : 'emerald'}>{unusualRecords.length}</Badge>}
            />
            {unusualRecords.length === 0 ? (
              <EmptyState
                icon={Zap}
                title="No unusual spikes"
                description="All rooms matching the current filters are within baseline."
              />
            ) : (
              <div className="elec-3d-stage grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {unusualRecords.map((a) => {
                  const pct = a.baseline_kwh > 0 ? Math.round((Number(a.kwh_used || 0) / Number(a.baseline_kwh)) * 100) : 0;
                  return (
                    <Room3DCard
                      key={a.id}
                      style={{
                        borderColor: 'rgba(251, 113, 133, 0.48)',
                        backgroundImage:
                          'linear-gradient(145deg, rgba(64, 14, 28, 0.78), rgba(18, 12, 20, 0.92))',
                      }}
                      className="rounded-2xl border p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#FAF7F0] min-w-0">
                          <span className="w-2 h-2 rounded-full bg-rose-400 elec-alert-dot shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {a.department_code} · {a.room_number} ({formatMonth(a.month)})
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/55 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-100 shrink-0 tabular-nums">
                          Spike{pct > 0 ? ` · ${pct}%` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-rose-100/85 leading-relaxed">
                        {a.alert_message || `High usage: ${formatNumber(a.kwh_used)} kWh (baseline: ${formatNumber(a.baseline_kwh)} kWh)`}
                      </p>
                      <div className="elec-energy-bar-track h-1.5 w-full">
                        <div
                          className="elec-energy-bar-fill"
                          style={{
                            width: `${Math.max(20, Math.min(100, pct || 80))}%`,
                            background: 'linear-gradient(90deg, #9F1239, #E11D48, #FB7185)',
                          }}
                        />
                      </div>
                    </Room3DCard>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Records Table */}
          <DataTable
            title="Electricity Meter Log"
            subtitle="Live room-by-room records from backend database / store"
            icon={Zap}
            iconTone="emerald"
            rows={records}
            loading={loading}
            rowClassName={(r) => (r.is_unusual ? 'bg-rose-950/35 hover:bg-rose-950/50' : 'hover:bg-[#151525]')}
            emptyTitle="No electricity records found"
            emptyDescription="Adjust filters or log a new room meter reading."
            columns={[
              {
                key: 'department_code',
                header: 'Department',
                render: (r) => (
                  <>
                    <span className="font-bold text-[#F8FAFC]">{r.department_code}</span>
                    <span className="hidden md:inline text-xs text-[#94A3B8] ml-2">{r.department_name}</span>
                  </>
                ),
              },
              { key: 'room_number', header: 'Room / Lab', cellClassName: 'font-semibold text-[#CBD5E1]' },
              { key: 'month', header: 'Month', cellClassName: 'text-xs text-[#94A3B8]', render: (r) => formatMonth(r.month) },
              { key: 'kwh_used', header: 'Usage', align: 'right', cellClassName: 'font-bold tabular-nums text-[#F8FAFC]', render: (r) => `${formatNumber(r.kwh_used)} kWh` },
              { key: 'baseline_kwh', header: 'Baseline', align: 'right', cellClassName: 'tabular-nums text-[#94A3B8]', render: (r) => `${formatNumber(r.baseline_kwh)} kWh` },
              { key: 'cost_inr', header: 'Cost', align: 'right', cellClassName: 'tabular-nums text-[#94A3B8]', render: (r) => formatINR(r.cost_inr) },
              {
                key: 'status',
                header: 'Status',
                render: (r) =>
                  r.is_unusual ? (
                    <Badge tone="rose" dot>Unusual Spike</Badge>
                  ) : (
                    <Badge tone="emerald" dot>Normal</Badge>
                  ),
              },
            ]}
          />
        </>
      )}

      {/* Log Reading Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Electricity Reading"
        subtitle="Posts to POST /api/electricity and emits Socket.IO iot:electricity."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Department" required>
            <select
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              className={inputClass}
              required
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Room / Lab Number" required>
              <input
                type="text"
                placeholder="e.g. Lab-102"
                value={form.room_number}
                onChange={(e) => setForm({ ...form, room_number: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
            <FormField label="Month" required>
              <GlassDateReelField
                label="Billing month"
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="kWh Used" required hint="Spikes >120% baseline auto-flag">
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="e.g. 2400"
                value={form.kwh_used}
                onChange={(e) => setForm({ ...form, kwh_used: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
            <FormField label="Baseline (kWh)">
              <input
                type="number"
                min="1"
                step="1"
                value={form.baseline_kwh}
                onChange={(e) => setForm({ ...form, baseline_kwh: e.target.value })}
                className={inputClass}
              />
            </FormField>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <GlassActionButton
              type="button"
              disabled={submitting}
              onAction={handleSubmit}
              pendingLabel="Saving"
              successLabel="Reading saved"
              errorLabel="Save failed · Retry"
              sweep={{ from: 'center' }}
              className={primaryBtnClass}
            >Save Reading</GlassActionButton>
          </div>
        </form>
      </Modal>
        </>
      )}
    </div>
  );
}
