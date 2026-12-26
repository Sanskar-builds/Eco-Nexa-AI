import { useEffect, useState, useMemo } from 'react';
import {
  Droplets,
  Plus,
  AlertOctagon,
  Waves,
  Filter,
  FlaskConical,
  Clock,
  Building2,
  TrendingUp,
  ArrowUpCircle,
} from 'lucide-react';
import {
  AreaChart,
  Area,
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
import {
  WATER_DEMO_DEPARTMENTS,
  DEMO_WATER_TANKS,
  DEMO_WATER_HISTORY,
  DAILY_WATER_SERIES,
  MONTHLY_WATER_SERIES,
  formatWaterAge,
} from '../data/waterDemoData.js';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard } from '../components/ui/ChartCard.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import {
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

const STATUS_BADGE_MAP = {
  Filling: { tone: 'sky', label: 'Filling' },
  Full: { tone: 'emerald', label: 'Full' },
  Normal: { tone: 'emerald', label: 'Normal' },
  Low: { tone: 'amber', label: 'Low' },
  Empty: { tone: 'slate', label: 'Empty' },
  Leakage: { tone: 'rose', label: 'Leakage' },
};

export function WaterPage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();

  // Live backend status (keeps dashboard wired to backend API)
  const [liveCount, setLiveCount] = useState(0);
  const [backendLive, setBackendLive] = useState(false);

  // Filters
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [leakageOnly, setLeakageOnly] = useState(false);
  const [chartPeriod, setChartPeriod] = useState('daily');

  // Log tank reading modal (real POST /api/water)
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    tank_name: '',
    tank_level_percent: '75',
    liters_consumed: '',
    liters_wasted: '100',
  });

  useEffect(() => {
    let active = true;
    api
      .getWater()
      .then((res) => {
        if (!active) return;
        setLiveCount((res.data || []).length);
        setBackendLive(true);
      })
      .catch(() => {
        if (active) setBackendLive(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  // Filtered tanks
  const filteredTanks = useMemo(
    () =>
      DEMO_WATER_TANKS.filter((t) => {
        if (deptFilter && t.department_code !== deptFilter) return false;
        if (statusFilter && t.tank_status !== statusFilter) return false;
        if (leakageOnly && !t.leakage_detected) return false;
        return true;
      }),
    [deptFilter, statusFilter, leakageOnly]
  );

  // Filtered history
  const filteredHistory = useMemo(
    () =>
      DEMO_WATER_HISTORY.filter((r) => {
        if (deptFilter && r.department_code !== deptFilter) return false;
        if (statusFilter && r.tank_status !== statusFilter) return false;
        if (leakageOnly && !r.leakage_detected) return false;
        return true;
      }),
    [deptFilter, statusFilter, leakageOnly]
  );

  // KPIs
  const totalDailyConsumed = useMemo(
    () => filteredTanks.reduce((s, t) => s + t.daily_consumed_liters, 0),
    [filteredTanks]
  );
  const totalWasted = useMemo(
    () => filteredTanks.reduce((s, t) => s + t.liters_wasted, 0),
    [filteredTanks]
  );
  const leakageAlerts = useMemo(
    () => filteredTanks.filter((t) => t.leakage_detected),
    [filteredTanks]
  );
  const fillingCount = useMemo(
    () => filteredTanks.filter((t) => t.tank_status === 'Filling').length,
    [filteredTanks]
  );
  const emptyOrLowCount = useMemo(
    () => filteredTanks.filter((t) => t.tank_status === 'Empty' || t.tank_status === 'Low').length,
    [filteredTanks]
  );
  const wastagePct =
    totalDailyConsumed > 0 ? (totalWasted / totalDailyConsumed) * 100 : 0;

  // Department-wise bar chart data
  const deptUsageData = useMemo(() => {
    const map = new Map();
    WATER_DEMO_DEPARTMENTS.forEach((d) =>
      map.set(d.code, { code: d.code, consumed: 0, wasted: 0 })
    );
    DEMO_WATER_TANKS.forEach((t) => {
      const entry = map.get(t.department_code);
      if (entry) {
        entry.consumed += t.daily_consumed_liters;
        entry.wasted += t.liters_wasted;
      }
    });
    return Array.from(map.values());
  }, []);

  const periodSeries = chartPeriod === 'daily' ? DAILY_WATER_SERIES : MONTHLY_WATER_SERIES;

  function resetFilters() {
    setDeptFilter('');
    setStatusFilter('');
    setLeakageOnly(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.addWater({
        department_id: Number(form.department_id),
        tank_name: form.tank_name.trim() || 'Main-Tank',
        tank_level_percent: Number(form.tank_level_percent || 0),
        liters_consumed: Number(form.liters_consumed),
        liters_wasted: Number(form.liters_wasted || 0),
      });
      pushToast('Tank Reading Logged', 'Water reading sent to backend API & Socket.IO.', 'success');
      setModalOpen(false);
      setForm({
        department_id: '1',
        tank_name: '',
        tank_level_percent: '75',
        liters_consumed: '',
        liters_wasted: '100',
      });
      triggerRefresh();
    } catch (err) {
      pushToast('Save Failed', err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* DEMO + Live Backend Status Banner */}
      <div className="rounded-2xl border border-[#B7E4C7] bg-[#EEF9F0] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-[#1B4332] text-[#D8F3DC] flex items-center justify-center shrink-0">
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-[#1B4332] text-[#D8F3DC] text-[10px] font-bold uppercase tracking-wider">
                DEMO
              </span>
              <p className="text-xs font-bold text-[#12211B]">
                Simulated Tank Level, Flow &amp; Stored Water Age Telemetry
              </p>
            </div>
            <p className="text-[11.5px] text-[#4B5D55] mt-0.5">
              Tank filling/empty statuses &amp; water age are simulated for preview.{' '}
              {backendLive ? (
                <strong className="text-[#1B4332]">
                  Backend API ready ({liveCount} live reading{liveCount !== 1 ? 's' : ''} connected).
                </strong>
              ) : (
                <span>Start backend API to sync live tank logs.</span>
              )}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
          <Plus className="w-4 h-4" />
          Log Tank Reading
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Water Consumption"
          value={formatNumber(totalDailyConsumed)}
          unit="L"
          icon={Droplets}
          tone="sky"
          sublabel={`Daily usage · ${filteredTanks.length} tank${filteredTanks.length !== 1 ? 's' : ''}`}
          badge="DEMO"
          badgeTone="neutral"
        />
        <StatCard
          label="Water Wastage Monitoring"
          value={formatNumber(totalWasted)}
          unit="L"
          icon={Waves}
          tone="amber"
          sublabel={`${formatNumber(wastagePct, 1)}% wastage ratio today`}
          badge={wastagePct > 10 ? 'High loss' : 'Controlled'}
          badgeTone={wastagePct > 10 ? 'warning' : 'success'}
        />
        <StatCard
          label="Leakage Alerts"
          value={formatNumber(leakageAlerts.length)}
          icon={AlertOctagon}
          tone={leakageAlerts.length > 0 ? 'rose' : 'emerald'}
          sublabel="Auto-flags waste >500 L or drain drop"
          badge={leakageAlerts.length > 0 ? 'Inspect valve' : 'All clear'}
          badgeTone={leakageAlerts.length > 0 ? 'danger' : 'success'}
        />
        <StatCard
          label="Tank Status Summary"
          value={`${fillingCount}`}
          unit="Filling"
          icon={ArrowUpCircle}
          tone="emerald"
          sublabel={`${emptyOrLowCount} tank${emptyOrLowCount !== 1 ? 's' : ''} Low / Empty`}
          badge={emptyOrLowCount > 0 ? 'Refill watch' : 'Optimal'}
          badgeTone={emptyOrLowCount > 0 ? 'warning' : 'success'}
        />
      </div>

      {/* Filter Toolbar */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332]">
              <Filter className="w-3.5 h-3.5" /> Filters
            </span>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter by department"
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-1.5 text-xs font-medium text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25"
            >
              <option value="">All Departments</option>
              {WATER_DEMO_DEPARTMENTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by tank status"
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-1.5 text-xs font-medium text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25"
            >
              <option value="">All Tank Statuses</option>
              {Object.keys(STATUS_BADGE_MAP).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#D4DDD8] bg-white text-xs font-semibold text-[#2E4038] cursor-pointer hover:bg-[#F8FAF9]">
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
            onClick={resetFilters}
            className="rounded-xl border border-[#D4DDD8] bg-[#F8FAF9] hover:bg-[#EEF9F0] hover:border-[#B7E4C7] px-3 py-1.5 text-xs font-semibold text-[#2E4038] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      </Card>

      {/* Water Tank Level Monitoring Grid (with Filling/Empty status & Stored Water Age) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#12211B]">
              Overhead &amp; Underground Tank Levels
            </h2>
            <p className="text-[11.5px] text-[#61736B]">
              Live simulated level %, filling / empty state, capacity &amp; stored water age
            </p>
          </div>
          <Badge tone="amber">DEMO Sensors</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTanks.map((tank) => {
            const pct = Math.max(0, Math.min(100, Number(tank.tank_level_percent || 0)));
            const currentLiters = Math.round((tank.capacity_liters * pct) / 100);
            const statusMeta = STATUS_BADGE_MAP[tank.tank_status] || STATUS_BADGE_MAP.Normal;
            const fillClass = tank.leakage_detected
              ? 'from-rose-500 to-rose-400'
              : tank.tank_status === 'Empty' || pct < 20
              ? 'from-amber-500 to-amber-400'
              : tank.tank_status === 'Filling'
              ? 'from-[#1B4332] to-[#52B788]'
              : 'from-sky-600 to-cyan-400';

            const ageText = formatWaterAge(tank.stored_age_hours);
            const ageStale = tank.stored_age_hours !== null && tank.stored_age_hours >= 48;

            return (
              <Card
                key={tank.id}
                className={
                  tank.leakage_detected
                    ? '!border-rose-300 ring-1 ring-rose-100'
                    : tank.tank_status === 'Empty'
                    ? '!border-slate-300'
                    : ''
                }
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#12211B] truncate">{tank.tank_name}</p>
                    <p className="text-[11px] text-[#61736B] truncate">
                      {tank.department_code} · {tank.location}
                    </p>
                  </div>
                  <Badge tone={statusMeta.tone} dot>
                    {statusMeta.label}
                  </Badge>
                </div>

                <div className="flex items-end gap-4">
                  {/* Animated vertical tank gauge */}
                  <div className="relative w-[72px] h-[118px] rounded-xl border-2 border-[#D4DDD8] bg-[#F2F5F3] overflow-hidden shrink-0">
                    <div
                      className={`absolute inset-x-0 bottom-0 bg-gradient-to-t ${fillClass} transition-all duration-700`}
                      style={{ height: `${Math.max(pct, 2)}%` }}
                    >
                      {pct > 8 && (
                        <div className="water-surface absolute -top-1.5 left-0 w-[160%] h-3 rounded-full bg-white/30" />
                      )}
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span
                        className={`text-base font-extrabold tabular-nums drop-shadow-xs ${
                          pct > 48 ? 'text-white' : 'text-[#12211B]'
                        }`}
                      >
                        {pct}%
                      </span>
                      {tank.pump_active && (
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider mt-0.5 ${
                            pct > 48 ? 'text-white/90' : 'text-[#1B4332]'
                          }`}
                        >
                          Pump ON
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tank telemetry */}
                  <div className="flex-1 min-w-0 space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] uppercase font-semibold text-[#73857D]">Stored</p>
                        <p className="font-bold text-[#12211B] tabular-nums">
                          {formatNumber(currentLiters)} L
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-semibold text-[#73857D]">Capacity</p>
                        <p className="font-semibold text-[#4B5D55] tabular-nums">
                          {formatNumber(tank.capacity_liters)} L
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] uppercase font-semibold text-[#73857D]">Daily Used</p>
                        <p className="font-bold text-sky-700 tabular-nums">
                          {formatNumber(tank.daily_consumed_liters)} L
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-semibold text-[#73857D]">Wasted</p>
                        <p
                          className={`font-bold tabular-nums ${
                            tank.leakage_detected ? 'text-rose-600' : 'text-[#4B5D55]'
                          }`}
                        >
                          {formatNumber(tank.liters_wasted)} L
                        </p>
                      </div>
                    </div>

                    {/* Stored Water Age */}
                    <div
                      className={`rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-1 border text-[11px] ${
                        tank.stored_age_hours === null
                          ? 'bg-[#F5F7F6] border-[#E3E8E5] text-[#61736B]'
                          : ageStale
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : 'bg-[#EEF9F0] border-[#D8F3DC] text-[#1B4332]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                        Water Age
                      </span>
                      <span className="font-bold tabular-nums">{ageText}</span>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Charts Row: Daily/Monthly Usage + Department-wise */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Water Usage Trend (Daily & Monthly)"
          subtitle={
            chartPeriod === 'daily'
              ? 'Hourly campus consumption vs wastage (L · DEMO)'
              : '6-month consumption vs wastage history (L · DEMO)'
          }
          icon={TrendingUp}
          iconTone="sky"
          height={275}
          action={
            <div className="inline-flex p-0.5 rounded-lg bg-[#F2F5F3] border border-[#E3E8E5]" role="group" aria-label="Chart period">
              {['daily', 'monthly'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setChartPeriod(p)}
                  aria-pressed={chartPeriod === p}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize transition-colors ${
                    chartPeriod === p
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#4B5D55] hover:text-[#1B4332]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          }
        >
          <AreaChart data={periodSeries}>
            <defs>
              <linearGradient id="waterTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#4B5D55', fontSize: 11.5 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }}
              formatter={(v, name) => [`${formatNumber(v)} L`, name]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="consumed" name="Consumed (L)" stroke="#0284C7" strokeWidth={2.5} fill="url(#waterTrendGrad)" />
            <Area type="monotone" dataKey="wasted" name="Wasted (L)" stroke="#E11D48" strokeWidth={2} fill="rgba(225,29,72,0.1)" />
          </AreaChart>
        </ChartCard>

        <ChartCard
          title="Department-wise Water Usage"
          subtitle="Daily consumed vs wasted water across departments (L · DEMO)"
          icon={Building2}
          iconTone="emerald"
          height={275}
        >
          <BarChart data={deptUsageData} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="code" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }}
              formatter={(v, name) => [`${formatNumber(v)} L`, name]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="consumed" name="Consumed (L)" fill="#2D6A4F" radius={[6, 6, 0, 0]} maxBarSize={34} />
            <Bar dataKey="wasted" name="Wasted (L)" fill="#E11D48" radius={[6, 6, 0, 0]} maxBarSize={34} />
          </BarChart>
        </ChartCard>
      </div>

      {/* Leakage Alerts Panel */}
      <Card>
        <CardHeader
          title="Active Leakage Alerts"
          subtitle="Automated pipe leak & wastage anomalies requiring plumbing inspection"
          icon={AlertOctagon}
          iconTone="rose"
          action={<Badge tone={leakageAlerts.length > 0 ? 'rose' : 'emerald'}>{leakageAlerts.length} active</Badge>}
        />
        {leakageAlerts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D3E0D8] bg-[#F8FAF9] py-8 px-4 text-center">
            <p className="text-sm font-semibold text-[#12211B]">No active leakage alerts</p>
            <p className="text-xs text-[#61736B] mt-1">All filtered tanks show normal flow profiles.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {leakageAlerts.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-sm font-bold text-[#12211B]">{a.tank_name}</span>
                    <span className="text-xs text-[#54675F]">
                      {a.department_code} · {a.location}
                    </span>
                  </div>
                  <p className="text-xs text-rose-800 leading-relaxed">
                    {a.leak_note || `Abnormal wastage detected: ${formatNumber(a.liters_wasted)} L lost.`}
                  </p>
                  <p className="text-[11px] font-semibold text-rose-700 mt-1.5 tabular-nums">
                    Wasted: {formatNumber(a.liters_wasted)} L · Level: {a.tank_level_percent}% · Water Age: {formatWaterAge(a.stored_age_hours)}
                  </p>
                </div>
                <Badge tone="rose" dot>Leakage</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Water Usage History Table */}
      <DataTable
        title="Water Usage History"
        subtitle="Tank levels, filling/empty statuses, wastage & stored water age (DEMO)"
        icon={Droplets}
        iconTone="sky"
        rows={filteredHistory}
        rowClassName={(r) => (r.leakage_detected ? 'bg-rose-50/45 hover:bg-rose-50/70' : 'hover:bg-[#F8FAF9]')}
        emptyTitle="No water history matches"
        emptyDescription="Clear filters to inspect all simulated water records."
        columns={[
          { key: 'tank_name', header: 'Tank', cellClassName: 'font-semibold text-[#12211B]' },
          { key: 'department_code', header: 'Dept', cellClassName: 'text-xs font-semibold text-[#4B5D55]' },
          {
            key: 'record_date',
            header: 'Date',
            cellClassName: 'text-xs text-[#54675F] whitespace-nowrap',
            render: (r) => formatDate(r.record_date),
          },
          {
            key: 'tank_status',
            header: 'Tank Status',
            render: (r) => {
              const m = STATUS_BADGE_MAP[r.tank_status] || STATUS_BADGE_MAP.Normal;
              return <Badge tone={m.tone} dot>{m.label}</Badge>;
            },
          },
          {
            key: 'tank_level_percent',
            header: 'Level',
            align: 'right',
            cellClassName: 'font-semibold tabular-nums',
            render: (r) => `${r.tank_level_percent}%`,
          },
          {
            key: 'liters_consumed',
            header: 'Consumed',
            align: 'right',
            cellClassName: 'font-bold tabular-nums text-[#12211B]',
            render: (r) => `${formatNumber(r.liters_consumed)} L`,
          },
          {
            key: 'liters_wasted',
            header: 'Wasted',
            align: 'right',
            render: (r) => (
              <span className={`tabular-nums font-semibold ${r.leakage_detected ? 'text-rose-600' : 'text-[#54675F]'}`}>
                {formatNumber(r.liters_wasted)} L
              </span>
            ),
          },
          {
            key: 'stored_age_hours',
            header: 'Water Age',
            align: 'right',
            render: (r) =>
              r.stored_age_hours === null ? (
                <span className="text-xs text-[#73857D] italic">N/A</span>
              ) : (
                <span className={`text-xs font-semibold tabular-nums ${r.stored_age_hours >= 48 ? 'text-amber-700' : 'text-[#1B4332]'}`}>
                  {formatWaterAge(r.stored_age_hours)}
                </span>
              ),
          },
        ]}
      />

      {/* Live Backend Log Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Live Water Tank Reading"
        subtitle="Posts directly to POST /api/water and broadcasts via Socket.IO."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Department" required>
              <select
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                className={inputClass}
              >
                {(departments.length
                  ? departments
                  : [
                      { id: 1, code: 'CSE', name: 'Computer Science & Engineering' },
                      { id: 2, code: 'MECH', name: 'Mechanical Engineering' },
                      { id: 3, code: 'ECE', name: 'Electronics & Communication' },
                      { id: 4, code: 'CIVIL', name: 'Civil Engineering' },
                    ]
                ).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Tank Name" required>
              <input
                type="text"
                placeholder="e.g. Tank-CS1"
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
              className="w-full accent-[#1B4332]"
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
            <button type="submit" disabled={submitting} className={primaryBtnClass}>
              {submitting ? 'Saving...' : 'Save Live Reading'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
