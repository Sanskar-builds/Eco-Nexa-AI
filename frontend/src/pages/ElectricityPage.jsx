import { useEffect, useState, useMemo } from 'react';
import {
  Zap,
  Plus,
  AlertTriangle,
  IndianRupee,
  Filter,
  Fan,
  Lightbulb,
  Monitor,
  AirVent,
  FlaskConical,
  Building2,
  GraduationCap,
  TrendingUp,
  Power,
  DoorOpen,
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
  Cell,
  Legend,
} from 'recharts';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { formatNumber, formatINR } from '../lib/format.js';
import {
  DEMO_DEPARTMENTS,
  DEMO_ELECTRICITY_UNITS,
  ELECTRICITY_PERIODS,
  HISTORICAL_SERIES,
  PERIOD_SCALE,
} from '../data/electricityDemoData.js';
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

export function ElectricityPage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();

  // Live backend records (keeps UI wired to backend API)
  const [liveCount, setLiveCount] = useState(0);
  const [backendLive, setBackendLive] = useState(false);

  // Filters
  const [period, setPeriod] = useState('monthly');
  const [deptFilter, setDeptFilter] = useState('');
  const [roomFilter, setRoomFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedDate, setSelectedDate] = useState('2026-12-27');

  // Local device relay overrides (so users can interactively test ON/OFF status)
  const [deviceStates, setDeviceStates] = useState(() => {
    const map = {};
    DEMO_ELECTRICITY_UNITS.forEach((u) => {
      map[u.id] = {
        fan: u.devices.fans_on > 0,
        light: u.devices.lights_on > 0,
        ac: u.devices.ac_on > 0,
        device: u.devices.pcs_on > 0,
      };
    });
    return map;
  });

  // Log reading modal (wired to real POST /api/electricity)
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    room_number: '',
    month: '2026-12',
    kwh_used: '',
    baseline_kwh: '1800',
  });

  useEffect(() => {
    let active = true;
    api
      .getElectricity()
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

  const scale = PERIOD_SCALE[period] || PERIOD_SCALE.monthly;

  // Compute scaled units for selected period
  const scaledUnits = useMemo(
    () =>
      DEMO_ELECTRICITY_UNITS.map((u) => {
        const kwh = +(u.monthly_kwh * scale.factor).toFixed(1);
        const baseline = +(u.baseline_kwh * scale.factor).toFixed(1);
        const isUnusual = kwh > baseline * 1.2;
        const pctOver = baseline > 0 ? Math.round(((kwh - baseline) / baseline) * 100) : 0;
        return { ...u, kwh, baseline, cost_inr: +(kwh * scale.tariffPerKwh).toFixed(0), isUnusual, pctOver };
      }),
    [scale]
  );

  // Dynamic filter dropdown options
  const roomOptions = useMemo(() => {
    const base = deptFilter
      ? scaledUnits.filter((u) => u.department_code === deptFilter)
      : scaledUnits;
    return Array.from(new Set(base.map((u) => u.room_number)));
  }, [scaledUnits, deptFilter]);

  const classOptions = useMemo(() => {
    const base = deptFilter
      ? scaledUnits.filter((u) => u.department_code === deptFilter)
      : scaledUnits;
    return Array.from(new Set(base.map((u) => u.class_section)));
  }, [scaledUnits, deptFilter]);

  // Filtered records
  const filteredUnits = useMemo(
    () =>
      scaledUnits.filter((u) => {
        if (deptFilter && u.department_code !== deptFilter) return false;
        if (roomFilter && u.room_number !== roomFilter) return false;
        if (classFilter && u.class_section !== classFilter) return false;
        if (typeFilter !== 'All' && u.room_type !== typeFilter) return false;
        return true;
      }),
    [scaledUnits, deptFilter, roomFilter, classFilter, typeFilter]
  );

  // KPIs
  const totalKwh = useMemo(
    () => filteredUnits.reduce((sum, u) => sum + u.kwh, 0),
    [filteredUnits]
  );
  const totalCost = useMemo(
    () => filteredUnits.reduce((sum, u) => sum + u.cost_inr, 0),
    [filteredUnits]
  );
  const highAlerts = useMemo(
    () => filteredUnits.filter((u) => u.isUnusual),
    [filteredUnits]
  );
  const activeDevicesCount = useMemo(() => {
    return filteredUnits.reduce((sum, u) => {
      const s = deviceStates[u.id];
      if (!s) return sum;
      return sum + (s.fan ? 1 : 0) + (s.light ? 1 : 0) + (s.ac ? 1 : 0) + (s.device ? 1 : 0);
    }, 0);
  }, [filteredUnits, deviceStates]);

  // BTech CSIT Sections A, B, C, D breakdown
  const csitSections = useMemo(
    () =>
      scaledUnits.filter(
        (u) => u.department_code === 'CSIT' && u.room_type === 'Classroom'
      ),
    [scaledUnits]
  );

  // Department-wise bar chart data (responds to active filters)
  const deptChartData = useMemo(() => {
    const map = new Map();
    const activeDepts = deptFilter
      ? DEMO_DEPARTMENTS.filter((d) => d.code === deptFilter)
      : DEMO_DEPARTMENTS;
    activeDepts.forEach((d) => map.set(d.code, { code: d.code, kwh: 0, baseline: 0 }));
    filteredUnits.forEach((u) => {
      const entry = map.get(u.department_code);
      if (entry) {
        entry.kwh = +(entry.kwh + u.kwh).toFixed(1);
        entry.baseline = +(entry.baseline + u.baseline).toFixed(1);
      }
    });
    return Array.from(map.values());
  }, [filteredUnits, deptFilter]);

  // Room-wise bar chart data
  const roomChartData = useMemo(
    () =>
      filteredUnits.map((u) => ({
        room: u.room_number,
        kwh: u.kwh,
        baseline: u.baseline,
        isUnusual: u.isUnusual,
      })),
    [filteredUnits]
  );

  const historySeries = useMemo(() => {
    const baseSeries = HISTORICAL_SERIES[period] || HISTORICAL_SERIES.monthly;
    const totalScaled = scaledUnits.reduce((s, u) => s + u.kwh, 0) || 1;
    const ratio = totalKwh / totalScaled;
    const dateDay = Number((selectedDate || '2026-12-27').split('-')[2] || 27);
    const dateFactor = 0.92 + ((dateDay % 7) * 0.025);
    return baseSeries.map((pt) => ({
      ...pt,
      kwh: +(pt.kwh * ratio * dateFactor).toFixed(1),
      baseline: +(pt.baseline * ratio).toFixed(1),
    }));
  }, [period, scaledUnits, totalKwh, selectedDate]);

  function toggleDevice(unitId, key) {
    setDeviceStates((prev) => ({
      ...prev,
      [unitId]: {
        ...prev[unitId],
        [key]: !prev[unitId]?.[key],
      },
    }));
  }

  function resetFilters() {
    setPeriod('monthly');
    setDeptFilter('');
    setRoomFilter('');
    setClassFilter('');
    setTypeFilter('All');
    setSelectedDate('2026-12-27');
  }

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
      pushToast('Reading Logged', 'Electricity reading sent to backend API & Socket.IO.', 'success');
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
                Simulated Smart-Meter &amp; Relay Sensor Telemetry
              </p>
            </div>
            <p className="text-[11.5px] text-[#4B5D55] mt-0.5">
              Room, lab, BTech CSIT section &amp; ON/OFF device statuses are simulated.{' '}
              {backendLive ? (
                <strong className="text-[#1B4332]">
                  Backend API ready ({liveCount} live reading{liveCount !== 1 ? 's' : ''} connected).
                </strong>
              ) : (
                <span>Start backend API to sync live meter logs.</span>
              )}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
          <Plus className="w-4 h-4" />
          Log Meter Reading
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Electricity Consumption"
          value={formatNumber(totalKwh, period === 'daily' ? 1 : 0)}
          unit="kWh"
          icon={Zap}
          tone="amber"
          sublabel={`${scale.unitLabel} · ${filteredUnits.length} monitored unit${filteredUnits.length !== 1 ? 's' : ''}`}
          badge="DEMO"
          badgeTone="neutral"
        />
        <StatCard
          label="Estimated Tariff Cost"
          value={formatINR(totalCost)}
          icon={IndianRupee}
          tone="emerald"
          sublabel="At ₹8.00 / kWh campus rate"
          badge={period.toUpperCase()}
          badgeTone="success"
        />
        <StatCard
          label="High Consumption Alerts"
          value={formatNumber(highAlerts.length)}
          icon={AlertTriangle}
          tone={highAlerts.length > 0 ? 'rose' : 'emerald'}
          sublabel="Triggered when usage >120% baseline"
          badge={highAlerts.length > 0 ? 'Action needed' : 'Healthy'}
          badgeTone={highAlerts.length > 0 ? 'danger' : 'success'}
        />
        <StatCard
          label="Active Device Groups"
          value={formatNumber(activeDevicesCount)}
          unit={`/ ${filteredUnits.length * 4}`}
          icon={Power}
          tone="sky"
          sublabel="Fans, lights, ACs & devices ON"
          badge="Relay Sim"
          badgeTone="info"
        />
      </div>

      {/* Filters Toolbar */}
      <Card padding="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Daily / Weekly / Monthly */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332]">
                <Filter className="w-3.5 h-3.5" /> Period
              </span>
              <div className="inline-flex p-1 rounded-xl bg-[#F2F5F3] border border-[#E3E8E5] gap-1" role="group" aria-label="Usage period">
                {ELECTRICITY_PERIODS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPeriod(p.id)}
                    aria-pressed={period === p.id}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      period === p.id
                        ? 'bg-[#1B4332] text-white shadow-xs'
                        : 'text-[#4B5D55] hover:text-[#1B4332] hover:bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Lab vs Classroom Toggle */}
            <div className="inline-flex p-1 rounded-xl bg-[#F2F5F3] border border-[#E3E8E5] gap-1" role="group" aria-label="Space type">
              {['All', 'Lab', 'Classroom'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  aria-pressed={typeFilter === t}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    typeFilter === t
                      ? 'bg-[#2D6A4F] text-white shadow-xs'
                      : 'text-[#4B5D55] hover:text-[#1B4332] hover:bg-white'
                  }`}
                >
                  {t === 'All' ? 'All Spaces' : `${t}s`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-[#EDF1EF]">
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setRoomFilter('');
                setClassFilter('');
              }}
              aria-label="Filter by department"
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-2 text-xs font-medium text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25"
            >
              <option value="">All Departments</option>
              {DEMO_DEPARTMENTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>

            <select
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
              aria-label="Filter by room"
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-2 text-xs font-medium text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25"
            >
              <option value="">All Rooms &amp; Labs</option>
              {roomOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Filter by class and section"
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-2 text-xs font-medium text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25"
            >
              <option value="">All Classes &amp; Sections</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Select monitoring date"
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-2 text-xs font-medium text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25"
            />

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-[#D4DDD8] bg-[#F8FAF9] hover:bg-[#EEF9F0] hover:border-[#B7E4C7] px-3 py-2 text-xs font-semibold text-[#2E4038] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </Card>

      {/* BTech CSIT Sections A, B, C & D Spotlight */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#EEF9F0] border border-[#D8F3DC] text-[#1B4332] flex items-center justify-center">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#12211B]">BTech CSIT — Sections A, B, C &amp; D</h2>
              <p className="text-[11.5px] text-[#61736B]">
                Section-wise electricity usage ({scale.unitLabel}) · Click any section to filter
              </p>
            </div>
          </div>
          <Badge tone="amber">DEMO</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {csitSections.map((sec) => {
            const isSelected = classFilter === sec.class_section;
            const s = deviceStates[sec.id] || {};
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setDeptFilter('CSIT');
                  setClassFilter(isSelected ? '' : sec.class_section);
                }}
                className={`text-left rounded-2xl border p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50 ${
                  isSelected
                    ? 'bg-[#EEF9F0] border-[#1B4332] ring-1 ring-[#1B4332]/25 shadow-sm'
                    : sec.isUnusual
                    ? 'bg-white border-rose-300 shadow-[0_1px_2px_rgba(27,67,50,0.04)] hover:border-rose-400'
                    : 'bg-white border-[#E3E8E5] shadow-[0_1px_2px_rgba(27,67,50,0.04)] hover:border-[#2D6A4F]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="text-[13.5px] font-bold text-[#12211B]">{sec.class_section}</p>
                    <p className="text-[11px] text-[#61736B]">{sec.room_number} · {sec.room_type}</p>
                  </div>
                  {sec.isUnusual ? (
                    <Badge tone="rose" dot>+{sec.pctOver}%</Badge>
                  ) : (
                    <Badge tone="emerald">Normal</Badge>
                  )}
                </div>

                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-[#12211B] tabular-nums">
                    {formatNumber(sec.kwh, period === 'daily' ? 1 : 0)}
                  </span>
                  <span className="text-xs text-[#61736B]">kWh</span>
                  <span className="ml-auto text-[11px] text-[#73857D] tabular-nums">
                    Base: {formatNumber(sec.baseline, period === 'daily' ? 1 : 0)}
                  </span>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#EDF1EF] flex items-center gap-1.5 flex-wrap">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${s.fan ? 'bg-[#D8F3DC] text-[#1B4332]' : 'bg-[#F2F5F3] text-[#73857D]'}`}>
                    Fan {s.fan ? 'ON' : 'OFF'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${s.light ? 'bg-amber-100 text-amber-800' : 'bg-[#F2F5F3] text-[#73857D]'}`}>
                    Light {s.light ? 'ON' : 'OFF'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${s.ac ? 'bg-sky-100 text-sky-800' : 'bg-[#F2F5F3] text-[#73857D]'}`}>
                    AC {s.ac ? 'ON' : 'OFF'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Charts Row 1: Historical Consumption + Department-wise */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Historical Consumption Chart"
          subtitle={`${period.charAt(0).toUpperCase() + period.slice(1)} trend vs baseline (${selectedDate} · DEMO)`}
          icon={TrendingUp}
          iconTone="amber"
          height={270}
        >
          <AreaChart data={historySeries}>
            <defs>
              <linearGradient id="histElecGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1B4332" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#52B788" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#4B5D55', fontSize: 11.5 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="baseline" name="Baseline (kWh)" stroke="#94A3B8" strokeDasharray="5 4" fill="none" strokeWidth={2} />
            <Area type="monotone" dataKey="kwh" name="Actual (kWh)" stroke="#1B4332" strokeWidth={2.5} fill="url(#histElecGrad)" />
          </AreaChart>
        </ChartCard>

        <ChartCard
          title="Department-wise Consumption"
          subtitle={`Comparing CSIT, CSE, MECH, ECE & CIVIL (${scale.unitLabel})`}
          icon={Building2}
          iconTone="emerald"
          height={270}
        >
          <BarChart data={deptChartData} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="code" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="baseline" name="Baseline (kWh)" fill="#CBD8D1" radius={[6, 6, 0, 0]} maxBarSize={30} />
            <Bar dataKey="kwh" name="Actual (kWh)" fill="#2D6A4F" radius={[6, 6, 0, 0]} maxBarSize={30} />
          </BarChart>
        </ChartCard>
      </div>

      {/* Room-wise Chart + High Consumption Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ChartCard
          className="lg:col-span-2"
          title="Room & Lab-wise Consumption"
          subtitle="Spikes >120% baseline highlighted in red"
          icon={DoorOpen}
          iconTone="emerald"
          height={280}
          isEmpty={roomChartData.length === 0}
          emptyTitle="No matching rooms"
          emptyDescription="Adjust or reset filters to see room-level charts."
        >
          <BarChart data={roomChartData} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="room" tick={{ fill: '#4B5D55', fontSize: 10.5 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="baseline" name="Baseline" fill="#CBD8D1" radius={[5, 5, 0, 0]} maxBarSize={28} />
            <Bar dataKey="kwh" name="Actual (kWh)" radius={[5, 5, 0, 0]} maxBarSize={28}>
              {roomChartData.map((entry, idx) => (
                <Cell key={idx} fill={entry.isUnusual ? '#DC2626' : '#2D6A4F'} />
              ))}
            </Bar>
          </BarChart>
        </ChartCard>

        <Card>
          <CardHeader
            title="High Consumption Alerts"
            subtitle="Rooms exceeding 120% baseline"
            icon={AlertTriangle}
            iconTone="rose"
            action={<Badge tone={highAlerts.length > 0 ? 'rose' : 'emerald'}>{highAlerts.length}</Badge>}
          />
          {highAlerts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D3E0D8] bg-[#F8FAF9] py-10 px-4 text-center">
              <p className="text-sm font-semibold text-[#12211B]">No spikes detected</p>
              <p className="text-xs text-[#61736B] mt-1">All filtered rooms are operating within baseline.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {highAlerts.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-[#12211B]">
                      {a.department_code} · {a.room_number}
                    </span>
                    <Badge tone="rose" dot>+{a.pctOver}%</Badge>
                  </div>
                  <p className="text-[11px] font-medium text-[#54675F]">{a.class_section}</p>
                  <p className="text-xs text-rose-800 mt-1 leading-snug">
                    {a.alert_message || `High load: ${formatNumber(a.kwh, 1)} kWh vs ${formatNumber(a.baseline, 1)} kWh`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Fan, Light & Device ON/OFF Monitoring Grid */}
      <Card>
        <CardHeader
          title="Lab & Classroom Device Control Status"
          subtitle="Simulated relay status for Fans, Lights, ACs & Devices (click pills to toggle DEMO state)"
          icon={Power}
          iconTone="emerald"
          action={<Badge tone="amber">DEMO Relays</Badge>}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredUnits.map((u) => {
            const state = deviceStates[u.id] || {};
            const controls = [
              { key: 'fan', label: 'Fans', icon: Fan, count: `${state.fan ? u.devices.fans_on : 0}/${u.devices.fans_total}`, activeCls: 'bg-[#D8F3DC] text-[#1B4332] border-[#95D5B2]' },
              { key: 'light', label: 'Lights', icon: Lightbulb, count: `${state.light ? u.devices.lights_on : 0}/${u.devices.lights_total}`, activeCls: 'bg-amber-50 text-amber-800 border-amber-300' },
              ...(u.devices.ac_total > 0
                ? [{ key: 'ac', label: 'ACs', icon: AirVent, count: `${state.ac ? u.devices.ac_on : 0}/${u.devices.ac_total}`, activeCls: 'bg-sky-50 text-sky-800 border-sky-300' }]
                : []),
              { key: 'device', label: u.room_type === 'Lab' ? 'PCs' : 'Projector', icon: Monitor, count: `${state.device ? u.devices.pcs_on : 0}/${u.devices.pcs_total}`, activeCls: 'bg-violet-50 text-violet-800 border-violet-300' },
            ];
            return (
              <div
                key={u.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  u.isUnusual ? 'border-rose-200 bg-rose-50/25' : 'border-[#E3E8E5] bg-[#FAFBFB]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#12211B]">{u.room_number}</span>
                      <Badge tone={u.room_type === 'Lab' ? 'sky' : 'slate'}>{u.room_type}</Badge>
                    </div>
                    <p className="text-[11.5px] text-[#61736B] mt-0.5">
                      {u.class_section} · {u.last_updated}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-[#12211B]">
                    {formatNumber(u.kwh, period === 'daily' ? 1 : 0)} kWh
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {controls.map((ctrl) => {
                    const Icon = ctrl.icon;
                    const isOn = Boolean(state[ctrl.key]);
                    return (
                      <button
                        key={ctrl.key}
                        type="button"
                        onClick={() => toggleDevice(u.id, ctrl.key)}
                        aria-pressed={isOn}
                        className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-all ${
                          isOn
                            ? ctrl.activeCls
                            : 'bg-white text-[#73857D] border-[#DCE4DF] hover:bg-[#F2F5F3]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="text-[11px] font-bold truncate">{ctrl.label}</span>
                        </span>
                        <span className="text-[10px] font-extrabold uppercase shrink-0">
                          {isOn ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Complete Room & Section Table */}
      <DataTable
        title="Detailed Electricity Monitoring Log"
        subtitle={`Department, room, class/section & usage breakdown (${scale.unitLabel} · DEMO)`}
        icon={Zap}
        iconTone="emerald"
        rows={filteredUnits}
        rowClassName={(r) => (r.isUnusual ? 'bg-rose-50/45 hover:bg-rose-50/70' : 'hover:bg-[#F8FAF9]')}
        emptyTitle="No matching units"
        emptyDescription="Clear filters to view all rooms and CSIT sections."
        columns={[
          {
            key: 'department_code',
            header: 'Department',
            render: (r) => (
              <>
                <span className="font-bold text-[#12211B]">{r.department_code}</span>
                <p className="text-[11px] text-[#61736B]">{r.department_name}</p>
              </>
            ),
          },
          {
            key: 'room_number',
            header: 'Room / Lab',
            render: (r) => (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#12211B]">{r.room_number}</span>
                <Badge tone={r.room_type === 'Lab' ? 'sky' : 'slate'}>{r.room_type}</Badge>
              </div>
            ),
          },
          { key: 'class_section', header: 'Class / Section', cellClassName: 'text-xs font-medium text-[#374840]' },
          {
            key: 'kwh',
            header: 'Usage',
            align: 'right',
            cellClassName: 'font-bold tabular-nums text-[#12211B]',
            render: (r) => `${formatNumber(r.kwh, period === 'daily' ? 1 : 0)} kWh`,
          },
          {
            key: 'baseline',
            header: 'Baseline',
            align: 'right',
            cellClassName: 'tabular-nums text-[#61736B]',
            render: (r) => `${formatNumber(r.baseline, period === 'daily' ? 1 : 0)} kWh`,
          },
          {
            key: 'cost_inr',
            header: 'Est. Cost',
            align: 'right',
            cellClassName: 'tabular-nums text-[#4B5D55]',
            render: (r) => formatINR(r.cost_inr),
          },
          {
            key: 'status',
            header: 'Alert Status',
            render: (r) =>
              r.isUnusual ? (
                <Badge tone="rose" dot>Spike (+{r.pctOver}%)</Badge>
              ) : (
                <Badge tone="emerald" dot>Normal</Badge>
              ),
          },
        ]}
      />

      {/* Live Backend Log Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Live Electricity Reading"
        subtitle="Posts directly to POST /api/electricity and broadcasts via Socket.IO."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Department" required>
            <select
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              className={inputClass}
              required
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Room / Lab Number" required>
              <input
                type="text"
                placeholder="e.g. CSIT-202"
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
              {submitting ? 'Saving...' : 'Save Live Reading'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
