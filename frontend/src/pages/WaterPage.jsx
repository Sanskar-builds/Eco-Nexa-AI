import { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { GlassActionButton } from '../components/liquid-glass.jsx';
import {
  Droplets,
  Plus,
  AlertOctagon,
  Waves,
  Filter,
  Building2,
  RefreshCw,
  ServerOff,
  FlaskConical,
  Radio,
  RotateCcw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { formatNumber, formatDate } from '../lib/format.js';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard, RESOURCE_CHART_COLORS } from '../components/ui/ChartCard.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../components/ui/SeriesFilterBar.jsx';
import { ResourceTrendChart } from '../components/ui/ResourceTrendChart.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { AnimatedWaterTankCard } from '../components/water/AnimatedWaterTankCard.jsx';
import { DepartmentWaterBarChart } from '../components/water/DepartmentWaterBarChart.jsx';
import { TankHistoryModal } from '../components/water/TankHistoryModal.jsx';
import { LOW_LEVEL_THRESHOLD } from '../lib/waterTankMeta.js';
import { DataSourceSwitch } from '../components/DataSourceSwitch.jsx';
import { DepartmentEmptyState } from '../components/DepartmentEmptyState.jsx';
import {
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

export function WaterPage() {
  const {
    departments,
    isDepartmentMode,
    departmentDashboard,
    departmentLoading,
    refreshTick,
    pushToast,
    triggerRefresh,
    liveWaterTanks,
    socketConnected,
  } = useCampus();
  const reducedMotion = useReducedMotion();
  const [streamMode, setStreamMode] = useState(false);
  const [selectedWaterSeries, setSelectedWaterSeries] = useState('consumed');
  const [selectedTankName, setSelectedTankName] = useState(null);

  const [records, setRecords] = useState([]);
  const [tanks, setTanks] = useState([]);
  const [leakages, setLeakages] = useState([]);
  const [summary, setSummary] = useState({
    total_liters_consumed: 0,
    total_liters_wasted: 0,
    leakages_count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Backend-supported query filters
  const [deptFilter, setDeptFilter] = useState('');
  const [leakageOnly, setLeakageOnly] = useState(false);

  // Local simulation overrides (never mutate backend; clearly labelled SIM)
  const [simLevels, setSimLevels] = useState({});
  const [historyTank, setHistoryTank] = useState(null);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    tank_name: '',
    tank_level_percent: '75',
    liters_consumed: '',
    liters_wasted: '100',
  });

  const loadData = useCallback(() => {
    if (isDepartmentMode) {
      setLoading(departmentLoading);
      setError('');
      let allRecords = departmentDashboard?.hasData ? [...(departmentDashboard.water || [])] : [];
      if (deptFilter) {
        allRecords = allRecords.filter((r) => Number(r.department_id) === Number(deptFilter));
      }
      if (leakageOnly) {
        allRecords = allRecords.filter((r) => r.leakage_detected);
      }
      const totalConsumed = +allRecords.reduce((s, r) => s + Number(r.liters_consumed || 0), 0).toFixed(2);
      const totalWasted = +allRecords.reduce((s, r) => s + Number(r.liters_wasted || 0), 0).toFixed(2);
      const allLeakages = allRecords.filter((r) => r.leakage_detected);
      setRecords(allRecords);
      setSummary({
        total_liters_consumed: totalConsumed,
        total_liters_wasted: totalWasted,
        leakages_count: allLeakages.length,
      });
      setTanks(allRecords);
      setLeakages(allLeakages);
      return;
    }

    setLoading(true);
    setError('');
    Promise.all([
      api.getWater({ department_id: deptFilter, leakage_only: leakageOnly ? 'true' : '' }),
      api.getWaterTanks(),
      api.getWaterLeakages({ department_id: deptFilter }),
    ])
      .then(([wRes, tRes, lRes]) => {
        setRecords(wRes.data || []);
        setSummary(
          wRes.summary || {
            total_liters_consumed: 0,
            total_liters_wasted: 0,
            leakages_count: 0,
          }
        );
        const allTanks = tRes.data || [];
        const allRecords = wRes.data || [];
        const allLeakages = lRes.data || [];

        // Enrich each tank with its latest reading by record_date & active leakage alert
        const latestByTank = new Map();
        allRecords.forEach((rec) => {
          const prev = latestByTank.get(rec.tank_name);
          if (!prev || String(rec.record_date) > String(prev.record_date)) {
            latestByTank.set(rec.tank_name, rec);
          }
        });
        const leakByTank = new Map();
        allLeakages.forEach((lk) => {
          const prev = leakByTank.get(lk.tank_name);
          if (!prev || String(lk.record_date) >= String(prev.record_date)) {
            leakByTank.set(lk.tank_name, lk);
          }
        });

        const mergedTanks = allTanks.map((t) => {
          const latest = latestByTank.get(t.tank_name);
          const leak = leakByTank.get(t.tank_name);
          const base =
            latest && String(latest.record_date) > String(t.record_date)
              ? { ...t, ...latest }
              : t;
          if (leak && !base.leakage_detected) {
            return {
              ...base,
              leakage_detected: true,
              liters_wasted: Math.max(Number(base.liters_wasted || 0), Number(leak.liters_wasted || 0)),
            };
          }
          return base;
        });

        setTanks(
          deptFilter
            ? mergedTanks.filter((t) => String(t.department_id) === String(deptFilter))
            : mergedTanks
        );
        setLeakages(allLeakages);
      })
      .catch((err) => setError(err.message || 'Failed to load water telemetry.'))
      .finally(() => setLoading(false));
  }, [deptFilter, leakageOnly, isDepartmentMode, departmentDashboard, departmentLoading]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const displayedTanks = useMemo(() => {
    let source = tanks;
    if (!isDepartmentMode && streamMode && liveWaterTanks.length > 0) {
      source = liveWaterTanks.map((lt) => ({
        ...lt,
        record_date: lt.timestamp ? lt.timestamp.slice(0, 10) : new Date().toISOString().slice(0, 10),
      }));
      if (deptFilter) {
        source = source.filter((t) => String(t.department_id) === String(deptFilter));
      }
    }
    return leakageOnly ? source.filter((t) => t.leakage_detected) : source;
  }, [tanks, liveWaterTanks, streamMode, deptFilter, leakageOnly, isDepartmentMode]);

  const lowLevelTanks = useMemo(
    () =>
      displayedTanks.filter((t) => {
        const eff = simLevels[t.tank_name] ?? Number(t.tank_level_percent || 0);
        return eff < LOW_LEVEL_THRESHOLD;
      }),
    [displayedTanks, simLevels]
  );

  const hasSimOverrides = Object.keys(simLevels).length > 0;

  const handleSimulateDelta = useCallback((tankName, currentPct, delta) => {
    const next = Math.max(0, Math.min(100, Math.round(currentPct + delta)));
    setSimLevels((prev) => ({ ...prev, [tankName]: next }));
  }, []);

  const handleResetSimulated = useCallback((tankName) => {
    setSimLevels((prev) => {
      const next = { ...prev };
      delete next[tankName];
      return next;
    });
  }, []);

  const deptChartData = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      const code = r.department_code || `Dept-${r.department_id}`;
      const existing = map.get(code) || { code, consumed: 0, wasted: 0 };
      existing.consumed += Number(r.liters_consumed || 0);
      existing.wasted += Number(r.liters_wasted || 0);
      map.set(code, existing);
    });
    return Array.from(map.values());
  }, [records]);

  const wastagePct =
    summary.total_liters_consumed > 0
      ? (summary.total_liters_wasted / summary.total_liters_consumed) * 100
      : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    const formElement = e.currentTarget?.tagName === 'FORM' ? e.currentTarget : e.currentTarget?.form;
    if (formElement && !formElement.reportValidity()) return false;
    setSubmitting(true);
    try {
      await api.addWater({
        department_id: Number(form.department_id),
        tank_name: form.tank_name.trim() || 'Main-Tank',
        tank_level_percent: Number(form.tank_level_percent || 0),
        liters_consumed: Number(form.liters_consumed),
        liters_wasted: Number(form.liters_wasted || 0),
      });
      pushToast('Tank Reading Logged', 'Saved to backend & broadcast via Socket.IO.', 'success');
      setModalOpen(false);
      setForm({ department_id: '1', tank_name: '', tank_level_percent: '75', liters_consumed: '', liters_wasted: '100' });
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
            Powered by <code className="font-mono">/api/water</code>, <code className="font-mono">/api/water/tanks</code>, <code className="font-mono">/api/water/leakages</code> &amp; Socket.IO <code className="font-mono">iot:water</code>.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DataSourceSwitch />
          {!isDepartmentMode && (
            <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
              <Plus className="w-4 h-4" />
              Log Tank Reading
            </button>
          )}
        </div>
      </div>

      {isDepartmentMode && !departmentLoading && !departmentDashboard?.hasData ? (
        <DepartmentEmptyState section="Water" />
      ) : (
        <>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Water Consumed"
          value={formatNumber(summary.total_liters_consumed)}
          unit="L"
          icon={Droplets}
          tone="sky"
          sublabel={`${records.length} backend reading(s)`}
          loading={loading}
        />
        <StatCard
          label="Total Water Wasted"
          value={formatNumber(summary.total_liters_wasted)}
          unit="L"
          icon={Waves}
          tone="amber"
          sublabel={`${formatNumber(wastagePct, 1)}% wastage ratio`}
          loading={loading}
        />
        <StatCard
          label="Leakage Alerts"
          value={formatNumber(leakages.length)}
          icon={AlertOctagon}
          tone={leakages.length > 0 ? 'rose' : 'emerald'}
          sublabel="From GET /api/water/leakages"
          badge={leakages.length > 0 ? 'Inspect valve' : 'All clear'}
          badgeTone={leakages.length > 0 ? 'danger' : 'success'}
          loading={loading}
        />
      </div>

      {/* Filters */}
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
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#34344A] bg-white text-xs font-semibold text-[#CBD5E1] cursor-pointer hover:bg-[#151525]">
              <input
                type="checkbox"
                checked={leakageOnly}
                onChange={(e) => setLeakageOnly(e.target.checked)}
                className="accent-rose-600 rounded"
              />
              Leakage Alerts Only
            </label>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeptFilter('');
              setLeakageOnly(false);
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
            title="Could not load water data"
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
          <ResourceTrendChart
            title="Water Usage Trend"
            subtitle="Timestamped backend readings · compare matching previous intervals"
            icon={Droplets}
            rows={records}
            metrics={[
              { key: 'liters_consumed', label: 'Consumed (L)', color: '#3B82F6', previousColor: '#93C5FD' },
              { key: 'liters_wasted', label: 'Wasted (L)', color: '#E11D48', previousColor: '#FDA4AF' },
            ]}
            loading={loading}
            emptyDescription="Daily, weekly and monthly trends appear when dated water readings are available."
          />

          {/* Animated Multi-Tank Monitoring Grid (animates ONLY on data change) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  Animated Water Tank Monitoring
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Animates only when level data changes — click <span className="font-semibold">−10% / +10%</span> to preview transitions or <span className="font-semibold">History</span> for trends
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!isDepartmentMode && (
                  <button
                    type="button"
                    onClick={() => setStreamMode((v) => !v)}
                    disabled={!socketConnected && liveWaterTanks.length === 0}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold border transition-colors ${
                      streamMode
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                        : 'bg-white text-[#7C3AED] border-[#A78BFA] hover:bg-[#211A35]'
                    }`}
                    title="Switch between REST API snapshot and live 10s Socket.IO water-live-data stream"
                  >
                    <Radio className={`w-3 h-3 ${streamMode ? 'animate-pulse text-[#C4B5FD]' : ''}`} />
                    {streamMode ? '10s Live Stream ON' : 'Use 10s Live Stream'}
                  </button>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-[#211A35] border border-[#A78BFA] px-2.5 py-1 text-[10.5px] font-bold text-[#7C3AED]">
                  <Radio className="w-3 h-3" />
                  LIVE: Level, Used &amp; Leaks
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-1 text-[10.5px] font-bold text-amber-800">
                  <FlaskConical className="w-3 h-3" />
                  SIM: Capacity, Stored L &amp; Flow
                </span>
                {lowLevelTanks.length > 0 && (
                  <Badge tone="amber" dot>
                    {lowLevelTanks.length} Low Level
                  </Badge>
                )}
                {hasSimOverrides && (
                  <button
                    type="button"
                    onClick={() => setSimLevels({})}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Sim Preview
                  </button>
                )}
              </div>
            </div>

            {displayedTanks.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Droplets}
                  title="No tanks match filters"
                  description="Clear filters or log a new water tank reading."
                />
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-4">
                {displayedTanks.map((tank, idx) => (
                  <AnimatedWaterTankCard
                    key={tank.id || `${tank.tank_name}-${idx}`}
                    tank={tank}
                    simulatedLevel={
                      Object.prototype.hasOwnProperty.call(simLevels, tank.tank_name)
                        ? simLevels[tank.tank_name]
                        : null
                    }
                    isSelected={selectedTankName === tank.tank_name}
                    onSelect={() =>
                      setSelectedTankName((prev) =>
                        prev === tank.tank_name ? null : tank.tank_name
                      )
                    }
                    onSimulateDelta={handleSimulateDelta}
                    onResetSimulated={handleResetSimulated}
                    onOpenHistory={(t) => setHistoryTank(t)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Charts & Active Leakage Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <DepartmentWaterBarChart
              data={deptChartData}
              departments={departments}
              selectedSeries={selectedWaterSeries}
              onSelectSeries={setSelectedWaterSeries}
              loading={loading}
            />

            <Card>
              <CardHeader
                title="Active Leakage Alerts"
                subtitle="Returned live by GET /api/water/leakages"
                icon={AlertOctagon}
                iconTone="rose"
                action={
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      leakages.length > 0
                        ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                        : 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'
                    }`}
                  >
                    {leakages.length > 0 && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-rose-400 water-leak-dot"
                        aria-hidden="true"
                      />
                    )}
                    {leakages.length}
                  </span>
                }
              />
              {leakages.length === 0 ? (
                <EmptyState
                  icon={Droplets}
                  title="No leakage alerts"
                  description="All monitored tanks are operating normally."
                />
              ) : (
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                    {leakages.map((a, idx) => {
                      const wasted = Number(a.liters_wasted || 0);
                      const level = Number(a.tank_level_percent || 0);
                      const isCritical = wasted >= 500 || level < 25;
                      return (
                        <motion.div
                          key={a.id}
                          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                          transition={{
                            duration: reducedMotion ? 0 : 0.35,
                            delay: reducedMotion ? 0 : Math.min(idx * 0.08, 0.3),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="relative overflow-hidden rounded-xl border p-4 backdrop-blur-xl transition-colors"
                          style={{
                            background: isCritical
                              ? 'linear-gradient(135deg, rgba(69, 10, 26, 0.72), rgba(24, 10, 18, 0.88))'
                              : 'linear-gradient(135deg, rgba(62, 34, 10, 0.62), rgba(22, 16, 14, 0.86))',
                            borderColor: isCritical
                              ? 'rgba(255, 92, 108, 0.45)'
                              : 'rgba(251, 191, 36, 0.4)',
                            boxShadow: isCritical
                              ? '0 0 22px rgba(255, 92, 108, 0.14), inset 0 1px 0 rgba(254, 205, 211, 0.14)'
                              : '0 0 18px rgba(251, 191, 36, 0.10), inset 0 1px 0 rgba(254, 243, 199, 0.12)',
                          }}
                        >
                          <div className="flex items-start justify-between gap-3 mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  isCritical ? 'bg-rose-400 water-leak-dot' : 'bg-amber-400'
                                }`}
                                aria-hidden="true"
                              />
                              <span className="text-xs font-bold text-[#FAF7F0] truncate">
                                {a.department_code} · {a.tank_name}
                              </span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                                isCritical
                                  ? 'border-rose-400/55 bg-rose-500/20 text-rose-100'
                                  : 'border-amber-400/50 bg-amber-500/18 text-amber-100'
                              }`}
                            >
                              {isCritical ? 'Critical Leak' : 'Warning'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pl-4">
                            <span className="text-rose-200/95 font-semibold tabular-nums">
                              {formatNumber(wasted)} L wasted
                            </span>
                            <span className="text-cyan-200/90 tabular-nums">
                              Level: {level}%
                            </span>
                            <span className="text-[#A8B0BA] tabular-nums ml-auto text-[11px]">
                              {formatDate(a.record_date)}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </Card>
          </div>

          {/* History Table */}
          <DataTable
            title="Water Usage History"
            subtitle="Live readings from GET /api/water"
            icon={Droplets}
            iconTone="sky"
            rows={records}
            loading={loading}
            rowClassName={(r) => (r.leakage_detected ? 'bg-rose-50/45 hover:bg-rose-50/70' : 'hover:bg-[#151525]')}
            emptyTitle="No water readings found"
            emptyDescription="Clear filters or log a new tank reading."
            columns={[
              { key: 'tank_name', header: 'Tank', cellClassName: 'font-semibold text-[#F8FAFC]' },
              { key: 'department_code', header: 'Department', cellClassName: 'text-xs text-[#94A3B8]', render: (r) => `${r.department_code} — ${r.department_name}` },
              { key: 'record_date', header: 'Date', cellClassName: 'text-xs text-[#94A3B8]', render: (r) => formatDate(r.record_date) },
              { key: 'tank_level_percent', header: 'Level', align: 'right', cellClassName: 'font-semibold tabular-nums', render: (r) => `${r.tank_level_percent}%` },
              { key: 'liters_consumed', header: 'Consumed', align: 'right', cellClassName: 'font-bold tabular-nums text-[#F8FAFC]', render: (r) => `${formatNumber(r.liters_consumed)} L` },
              { key: 'liters_wasted', header: 'Wasted', align: 'right', render: (r) => <span className={`tabular-nums font-semibold ${r.leakage_detected ? 'text-rose-600' : 'text-[#94A3B8]'}`}>{formatNumber(r.liters_wasted)} L</span> },
              { key: 'status', header: 'Status', render: (r) => r.leakage_detected ? <Badge tone="rose" dot>Leakage</Badge> : <Badge tone="emerald" dot>Normal</Badge> },
            ]}
          />
        </>
      )}

      {/* Tank History Modal (Live API + clearly labelled Simulated trend fallback) */}
      <TankHistoryModal
        tank={historyTank}
        liveRecords={records}
        onClose={() => setHistoryTank(null)}
      />

      {/* Log Reading Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Water Tank Reading"
        subtitle="Posts to POST /api/water and emits Socket.IO iot:water."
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
            <FormField label="Tank Name" required>
              <input
                type="text"
                placeholder="e.g. Tank-A2"
                value={form.tank_name}
                onChange={(e) => setForm({ ...form, tank_name: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
          </div>

          <FormField label={`Tank Level (${form.tank_level_percent}%)`} required>
            <input
              type="range"
              min="0"
              max="100"
              value={form.tank_level_percent}
              onChange={(e) => setForm({ ...form, tank_level_percent: e.target.value })}
              className="w-full accent-[#7C3AED]"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Liters Consumed" required>
              <input
                type="number"
                min="0"
                placeholder="e.g. 3400"
                value={form.liters_consumed}
                onChange={(e) => setForm({ ...form, liters_consumed: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
            <FormField label="Liters Wasted">
              <input
                type="number"
                min="0"
                value={form.liters_wasted}
                onChange={(e) => setForm({ ...form, liters_wasted: e.target.value })}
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
