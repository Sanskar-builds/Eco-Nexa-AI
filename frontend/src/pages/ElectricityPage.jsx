import { useEffect, useState, useMemo, useCallback } from 'react';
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
  AreaChart,
  Area,
  BarChart,
  Bar,
  Line,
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
import {
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

export function ElectricityPage() {
  const {
    departments,
    refreshTick,
    pushToast,
    triggerRefresh,
    liveElectricityRooms,
    socketConnected,
  } = useCampus();

  const { isPulse } = useTheme();
  const [selectedBranch, setSelectedBranch] = useState('');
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
  }, [deptFilter, monthFilter]);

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

  const allBranchCodes = useMemo(
    () => deptChartData.map((d) => d.code),
    [deptChartData]
  );

  const activeBranch = resolveSingleSelection(selectedBranch, allBranchCodes);

  const visibleDeptChartData = useMemo(() => {
    if (!activeBranch) return deptChartData;
    return deptChartData.filter((d) => d.code === activeBranch);
  }, [deptChartData, activeBranch]);

  const handleSelectBranch = (branchId) => {
    setSelectedBranch(resolveSingleSelection(branchId, allBranchCodes));
  };

  const elecPrimary = isPulse ? '#00E5FF' : '#D4AF37';
  const elecSecondary = isPulse ? '#00B8D4' : '#F2DFA8';

  const roomChartData = useMemo(
    () =>
      records.map((r) => ({
        label: `${r.department_code || 'D'} · ${r.room_number} (${String(r.month).slice(5)})`,
        kwh: Number(r.kwh_used),
        baseline: Number(r.baseline_kwh),
        isUnusual: Boolean(r.is_unusual),
      })),
    [records]
  );

  async function handleSubmit(e) {
    e.preventDefault();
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
    } catch (err) {
      pushToast('Save Failed', err.message, 'danger');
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
        <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
          <Plus className="w-4 h-4" />
          Log Meter Reading
        </button>
      </div>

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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {liveElectricityRooms.map((rm) => {
              const isAlert = Boolean(rm.schedule_check?.alert_triggered);
              const isOn = rm.appliance_state === 'ON' || Number(rm.watts || 0) > 0;
              return (
                <div
                  key={`${rm.department_code}-${rm.room_number}`}
                  className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                    isAlert
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-[#151525] border-[#29293E]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#F8FAFC] truncate">
                      {rm.department_code} · {rm.room_number}
                    </span>
                    <Badge tone={isAlert ? 'rose' : isOn ? 'amber' : 'emerald'}>
                      {isAlert ? 'After-Hours' : isOn ? 'ON' : 'OFF'}
                    </Badge>
                  </div>
                  <p className="font-extrabold text-sm tabular-nums text-[#F8FAFC]">
                    {formatNumber(rm.watts || 0)} W{' '}
                    <span className="text-[10.5px] font-normal text-[#94A3B8]">
                      ({formatNumber(rm.kwh_used || 0, 1)} kWh est.)
                    </span>
                  </p>
                  <p className="text-[10.5px] text-[#94A3B8] truncate">
                    Occupancy: {rm.occupancy ?? 0} · {rm.status || rm.appliance_status || (isOn ? 'Active' : 'Idle')}
                  </p>
                </div>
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
              className="rounded-xl border border-[#34344A] bg-white px-3 py-1.5 text-xs font-medium text-[#F8FAFC]"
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
              className="rounded-xl border border-[#34344A] bg-white px-3 py-1.5 text-xs font-medium text-[#F8FAFC]"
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
              title="Electricity Consumption (3D Trend)"
              subtitle="Independent branch selection — click a branch pill below to isolate it"
              icon={Building2}
              iconTone="emerald"
              height={280}
              loading={loading}
              isEmpty={visibleDeptChartData.length === 0}
              emptyTitle="No electricity records"
              emptyDescription="Try clearing filters or log a meter reading."
              footer={
                allBranchCodes.length > 0 ? (
                  <SeriesFilterBar
                    items={allBranchCodes.map((code, i) => ({
                      id: code,
                      label: code,
                      color: i % 2 === 0 ? elecPrimary : elecSecondary,
                    }))}
                    selectedId={activeBranch}
                    onSelect={handleSelectBranch}
                    ariaLabel="Select electricity branch"
                  />
                ) : undefined
              }
            >
              <AreaChart data={visibleDeptChartData} accessibilityLayer margin={{ top: 14, right: 12, left: -8, bottom: 4 }}>
                <defs>
                  <linearGradient id="elec3DAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={elecPrimary} stopOpacity={0.44} />
                    <stop offset="60%" stopColor={elecSecondary} stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#05090D" stopOpacity={0.01} />
                  </linearGradient>
                  <filter id="elec3DGlow" x="-20%" y="-20%" width="140%" height="160%">
                    <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor={elecPrimary} floodOpacity="0.42" />
                  </filter>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
                <XAxis dataKey="code" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
                <YAxis tick={{ fill: '#82929E', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ stroke: elecPrimary, strokeWidth: 1, strokeDasharray: '4 4' }}
                  contentStyle={{ borderRadius: 12, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="kwh"
                  name="Actual (kWh)"
                  stroke={elecPrimary}
                  strokeWidth={3}
                  fill="url(#elec3DAreaFill)"
                  style={{ filter: 'url(#elec3DGlow)' }}
                  dot={{ r: 4.5, fill: '#0B1720', stroke: elecPrimary, strokeWidth: 2.2 }}
                  activeDot={{ r: 7, fill: elecPrimary, stroke: '#F4F7FA', strokeWidth: 2 }}
                  animationDuration={750}
                />
                <Line
                  type="monotone"
                  dataKey="baseline"
                  name="Baseline (kWh)"
                  stroke="#82929E"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={{ r: 3, fill: '#82929E' }}
                  animationDuration={800}
                />
              </AreaChart>
            </ChartCard>

            <ChartCard
              title="Room-wise Usage vs Baseline"
              subtitle="Spikes >120% baseline highlighted in red"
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {unusualRecords.map((a) => (
                  <div key={a.id} className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-[#F8FAFC]">
                        {a.department_code} · {a.room_number} ({formatMonth(a.month)})
                      </span>
                      <Badge tone="rose" dot>Spike</Badge>
                    </div>
                    <p className="text-xs text-rose-800">
                      {a.alert_message || `High usage: ${formatNumber(a.kwh_used)} kWh (baseline: ${formatNumber(a.baseline_kwh)} kWh)`}
                    </p>
                  </div>
                ))}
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
            rowClassName={(r) => (r.is_unusual ? 'bg-rose-50/45 hover:bg-rose-50/70' : 'hover:bg-[#151525]')}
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
              <input
                type="month"
                value={form.month}
                onChange={(e) => setForm({ ...form, month: e.target.value })}
                className={inputClass}
                required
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
            <button type="submit" disabled={submitting} className={primaryBtnClass}>
              {submitting ? 'Saving...' : 'Save Reading'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
