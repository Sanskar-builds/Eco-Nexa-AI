import { useEffect, useState, useMemo } from 'react';
import {
  Recycle,
  Plus,
  Leaf,
  Package,
  Filter,
  Trash2,
  AlertTriangle,
  FlaskConical,
  CheckCircle2,
  TrendingUp,
  Building2,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { formatNumber, formatDate } from '../lib/format.js';
import {
  WASTE_PERIODS,
  WASTE_DEPARTMENTS,
  INITIAL_SMART_BINS,
  ROOM_WASTE_RECORDS,
  WASTE_PERIOD_SERIES,
} from '../data/wasteDemoData.js';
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

const PIE_COLORS = ['#1B4332', '#73857D', '#52B788', '#0284C7'];

export function WastePage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();

  // Live backend status
  const [liveCount, setLiveCount] = useState(0);
  const [backendLive, setBackendLive] = useState(false);

  // Interactive simulated smart-bins
  const [bins, setBins] = useState(INITIAL_SMART_BINS);

  // Filters
  const [period, setPeriod] = useState('daily');
  const [deptFilter, setDeptFilter] = useState('');
  const [binTypeFilter, setBinTypeFilter] = useState('All');
  const [pickupOnly, setPickupOnly] = useState(false);

  // Log waste modal (real POST /api/waste)
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    wet_waste_kg: '',
    dry_waste_kg: '',
    recyclable_kg: '',
    notes: '',
  });

  useEffect(() => {
    let active = true;
    api
      .getWaste()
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

  // Filtered smart bins
  const filteredBins = useMemo(
    () =>
      bins.filter((b) => {
        if (deptFilter && b.department_code !== deptFilter) return false;
        if (binTypeFilter !== 'All' && b.bin_type !== binTypeFilter) return false;
        if (pickupOnly && b.fill_percent < 85) return false;
        return true;
      }),
    [bins, deptFilter, binTypeFilter, pickupOnly]
  );

  // Filtered room/history records
  const filteredRecords = useMemo(
    () =>
      ROOM_WASTE_RECORDS.filter((r) => {
        if (deptFilter && r.department_code !== deptFilter) return false;
        return true;
      }),
    [deptFilter]
  );

  // Totals & Recycling/Reuse stats
  const totals = useMemo(() => {
    return filteredRecords.reduce(
      (acc, r) => {
        acc.wet += r.wet_kg;
        acc.dry += r.dry_kg;
        acc.recyclable += r.recyclable_kg;
        acc.reused += r.reused_kg;
        return acc;
      },
      { wet: 0, dry: 0, recyclable: 0, reused: 0 }
    );
  }, [filteredRecords]);

  const totalGenerated = totals.wet + totals.dry;
  const recyclingRate = totalGenerated > 0 ? (totals.recyclable / totalGenerated) * 100 : 0;
  const reuseRate = totalGenerated > 0 ? (totals.reused / totalGenerated) * 100 : 0;

  // Collection alerts (bins >= 85%)
  const collectionAlerts = useMemo(
    () => bins.filter((b) => b.fill_percent >= 85 && (!deptFilter || b.department_code === deptFilter)),
    [bins, deptFilter]
  );

  // Department-wise chart
  const deptChartData = useMemo(() => {
    const map = new Map();
    WASTE_DEPARTMENTS.forEach((d) =>
      map.set(d.code, { dept: d.code, wet: 0, dry: 0, recyclable: 0 })
    );
    ROOM_WASTE_RECORDS.forEach((r) => {
      const entry = map.get(r.department_code);
      if (entry) {
        entry.wet = +(entry.wet + r.wet_kg).toFixed(1);
        entry.dry = +(entry.dry + r.dry_kg).toFixed(1);
        entry.recyclable = +(entry.recyclable + r.recyclable_kg).toFixed(1);
      }
    });
    return Array.from(map.values());
  }, []);

  const pieData = useMemo(
    () => [
      { name: 'Wet Waste', value: +totals.wet.toFixed(1) },
      { name: 'Dry Waste', value: +totals.dry.toFixed(1) },
      { name: 'Recycled', value: +totals.recyclable.toFixed(1) },
      { name: 'Reused', value: +totals.reused.toFixed(1) },
    ].filter((d) => d.value > 0),
    [totals]
  );

  const trendSeries = WASTE_PERIOD_SERIES[period] || WASTE_PERIOD_SERIES.daily;

  function markCollected(binId) {
    setBins((prev) =>
      prev.map((b) =>
        b.id === binId
          ? {
              ...b,
              fill_percent: 8,
              last_emptied: 'Just now (DEMO)',
              alert_note: null,
            }
          : b
      )
    );
    pushToast('Bin Marked Collected', 'DEMO smart-bin fill level reset to 8%.', 'success');
  }

  function resetFilters() {
    setDeptFilter('');
    setBinTypeFilter('All');
    setPickupOnly(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.addWaste({
        department_id: Number(form.department_id),
        wet_waste_kg: Number(form.wet_waste_kg || 0),
        dry_waste_kg: Number(form.dry_waste_kg || 0),
        recyclable_kg: form.recyclable_kg !== '' ? Number(form.recyclable_kg) : undefined,
        notes: form.notes.trim() || undefined,
      });
      pushToast('Waste Entry Logged', 'Sent to backend API & broadcast via Socket.IO.', 'success');
      setModalOpen(false);
      setForm({ department_id: '1', wet_waste_kg: '', dry_waste_kg: '', recyclable_kg: '', notes: '' });
      triggerRefresh();
    } catch (err) {
      pushToast('Save Failed', err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* DEMO Smart-Bin Banner */}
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
                Simulated Smart-Bin Fill Levels &amp; Waste Segregation Telemetry
              </p>
            </div>
            <p className="text-[11.5px] text-[#4B5D55] mt-0.5">
              Smart dustbin sensors &amp; pickup actions are simulated.{' '}
              {backendLive ? (
                <strong className="text-[#1B4332]">
                  Backend API ready ({liveCount} live waste log{liveCount !== 1 ? 's' : ''} connected).
                </strong>
              ) : (
                <span>Start backend API to sync live waste entries.</span>
              )}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
          <Plus className="w-4 h-4" />
          Log Waste Entry
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Waste Generated"
          value={formatNumber(totalGenerated, 1)}
          unit="kg"
          icon={Trash2}
          tone="emerald"
          sublabel={`${filteredRecords.length} room / zone records`}
          badge="DEMO"
          badgeTone="neutral"
        />
        <StatCard
          label="Wet / Organic Waste"
          value={formatNumber(totals.wet, 1)}
          unit="kg"
          icon={Leaf}
          tone="emerald"
          sublabel="Compostable food & garden waste"
          badge="Segregated"
          badgeTone="success"
        />
        <StatCard
          label="Dry Waste"
          value={formatNumber(totals.dry, 1)}
          unit="kg"
          icon={Package}
          tone="amber"
          sublabel="Paper, plastic & workshop scrap"
          badge={`${collectionAlerts.length} pickup alert${collectionAlerts.length !== 1 ? 's' : ''}`}
          badgeTone={collectionAlerts.length > 0 ? 'danger' : 'success'}
        />
        <StatCard
          label="Recycling & Reuse Rate"
          value={formatNumber(recyclingRate, 1)}
          unit="%"
          icon={Recycle}
          tone="sky"
          sublabel={`Recycled ${formatNumber(totals.recyclable, 1)} kg · Reused ${formatNumber(totals.reused, 1)} kg (${formatNumber(reuseRate, 1)}%)`}
          badge={recyclingRate >= 40 ? 'Strong' : 'Improve'}
          badgeTone={recyclingRate >= 40 ? 'success' : 'warning'}
        />
      </div>

      {/* Filters Toolbar */}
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
              {WASTE_DEPARTMENTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>

            <div className="inline-flex p-0.5 rounded-xl bg-[#F2F5F3] border border-[#E3E8E5] gap-0.5" role="group" aria-label="Bin type filter">
              {['All', 'Wet', 'Dry', 'Recyclable'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setBinTypeFilter(t)}
                  aria-pressed={binTypeFilter === t}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    binTypeFilter === t
                      ? 'bg-[#1B4332] text-white shadow-xs'
                      : 'text-[#4B5D55] hover:text-[#1B4332]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#D4DDD8] bg-white text-xs font-semibold text-[#2E4038] cursor-pointer hover:bg-[#F8FAF9]">
              <input
                type="checkbox"
                checked={pickupOnly}
                onChange={(e) => setPickupOnly(e.target.checked)}
                className="accent-rose-600 rounded"
              />
              Pickup Needed (≥85%)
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

      {/* Collection Alerts Banner */}
      <Card>
        <CardHeader
          title="Dustbin Collection Alerts"
          subtitle="Smart bins at or above 85% capacity requiring immediate pickup"
          icon={AlertTriangle}
          iconTone="rose"
          action={<Badge tone={collectionAlerts.length > 0 ? 'rose' : 'emerald'}>{collectionAlerts.length} urgent</Badge>}
        />
        {collectionAlerts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#B7E4C7] bg-[#EEF9F0]/60 py-6 px-4 text-center flex flex-col items-center">
            <CheckCircle2 className="w-6 h-6 text-[#1B4332] mb-1.5" />
            <p className="text-sm font-semibold text-[#12211B]">All smart bins below alert threshold</p>
            <p className="text-xs text-[#54675F] mt-0.5">No immediate pickup required.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {collectionAlerts.map((bin) => (
              <div
                key={bin.id}
                className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-[#12211B]">{bin.bin_code}</span>
                    <Badge tone="rose" dot>{bin.fill_percent}% Full</Badge>
                  </div>
                  <p className="text-xs font-semibold text-[#2E4038]">
                    {bin.department_code} · {bin.room_or_zone}
                  </p>
                  <p className="text-[11.5px] text-rose-800 mt-1 leading-snug">
                    {bin.alert_note || `${bin.bin_type} bin needs collection soon.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => markCollected(bin.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white border border-rose-200 hover:bg-[#EEF9F0] hover:border-[#B7E4C7] hover:text-[#1B4332] px-3 py-1.5 text-xs font-bold text-rose-700 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Mark Collected (DEMO)
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Smart Dustbin Fill-Level Monitoring Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#12211B]">Smart Dustbin Fill-Level Monitoring</h2>
            <p className="text-[11.5px] text-[#61736B]">
              Simulated ultrasonic bin fill sensors across campus zones
            </p>
          </div>
          <Badge tone="amber">DEMO Bins</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBins.map((bin) => {
            const pct = Math.max(0, Math.min(100, bin.fill_percent));
            const needsPickup = pct >= 85;
            const warning = pct >= 60 && pct < 85;
            const barColor = needsPickup
              ? 'bg-rose-500'
              : warning
              ? 'bg-amber-500'
              : 'bg-[#2D6A4F]';
            const typeTone =
              bin.bin_type === 'Wet' ? 'emerald' : bin.bin_type === 'Recyclable' ? 'sky' : 'slate';

            return (
              <Card
                key={bin.id}
                className={needsPickup ? '!border-rose-300 ring-1 ring-rose-100' : ''}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#12211B]">{bin.bin_code}</span>
                      <Badge tone={typeTone}>{bin.bin_type}</Badge>
                    </div>
                    <p className="text-[11.5px] text-[#61736B] mt-0.5 truncate">
                      {bin.department_code} · {bin.room_or_zone}
                    </p>
                  </div>
                  <span
                    className={`text-lg font-extrabold tabular-nums ${
                      needsPickup ? 'text-rose-600' : warning ? 'text-amber-700' : 'text-[#1B4332]'
                    }`}
                  >
                    {pct}%
                  </span>
                </div>

                {/* Progress bar fill level */}
                <div className="h-3.5 rounded-full bg-[#EDF1EF] overflow-hidden mb-3">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#54675F]">
                  <span>Capacity: <strong className="text-[#12211B]">{bin.capacity_kg} kg</strong></span>
                  <span className="truncate">{bin.last_emptied}</span>
                </div>

                {needsPickup && (
                  <button
                    type="button"
                    onClick={() => markCollected(bin.id)}
                    className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Dispatch Pickup &amp; Empty
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Charts Row 1: Daily/Weekly/Monthly Trend + Recycling & Reuse Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ChartCard
          className="lg:col-span-2"
          title="Waste Generation Trend"
          subtitle={`${period.charAt(0).toUpperCase() + period.slice(1)} wet, dry & recyclable chart (kg · DEMO)`}
          icon={TrendingUp}
          iconTone="emerald"
          height={275}
          action={
            <div className="inline-flex p-0.5 rounded-lg bg-[#F2F5F3] border border-[#E3E8E5]" role="group" aria-label="Waste chart period">
              {WASTE_PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  aria-pressed={period === p.id}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    period === p.id
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#4B5D55] hover:text-[#1B4332]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          }
        >
          <AreaChart data={trendSeries}>
            <defs>
              <linearGradient id="wetAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1B4332" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#1B4332" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#4B5D55', fontSize: 11.5 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} formatter={(v, n) => [`${formatNumber(v)} kg`, n]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="wet" name="Wet (kg)" stroke="#1B4332" strokeWidth={2.5} fill="url(#wetAreaGrad)" />
            <Area type="monotone" dataKey="dry" name="Dry (kg)" stroke="#73857D" strokeWidth={2} fill="rgba(115,133,125,0.12)" />
            <Area type="monotone" dataKey="recyclable" name="Recyclable (kg)" stroke="#52B788" strokeWidth={2} fill="rgba(82,183,136,0.16)" />
          </AreaChart>
        </ChartCard>

        <ChartCard
          title="Recycling & Reuse Split"
          subtitle="Distribution across waste streams (kg)"
          icon={Recycle}
          iconTone="sky"
          height={200}
          footer={
            <div className="grid grid-cols-2 gap-2">
              {pieData.map((d, i) => (
                <div key={d.name} className="flex items-center justify-between rounded-lg bg-[#F6F8F7] border border-[#E3E8E5] px-2.5 py-1.5 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-[#4B5D55] truncate">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: PIE_COLORS[i] }} />
                    {d.name.replace(' Waste', '')}
                  </span>
                  <span className="font-bold text-[#12211B] tabular-nums">{formatNumber(d.value, 1)}</span>
                </div>
              ))}
            </div>
          }
        >
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={78}
              paddingAngle={3}
            >
              {pieData.map((_, i) => (
                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => [`${formatNumber(v, 1)} kg`, 'Weight']} />
          </PieChart>
        </ChartCard>
      </div>

      {/* Department-wise Waste Generation BarChart */}
      <ChartCard
        title="Department-wise Waste Generation"
        subtitle="Wet, dry & recyclable output across campus departments (kg · DEMO)"
        icon={Building2}
        iconTone="emerald"
        height={270}
      >
        <BarChart data={deptChartData} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
          <XAxis dataKey="dept" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
          <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} formatter={(v, n) => [`${formatNumber(v, 1)} kg`, n]} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="wet" name="Wet (kg)" stackId="a" fill="#1B4332" maxBarSize={42} />
          <Bar dataKey="dry" name="Dry (kg)" stackId="a" fill="#73857D" maxBarSize={42} />
          <Bar dataKey="recyclable" name="Recyclable (kg)" fill="#52B788" radius={[6, 6, 0, 0]} maxBarSize={34} />
        </BarChart>
      </ChartCard>

      {/* Room-wise Waste History Table */}
      <DataTable
        title="Room-wise Waste History Table"
        subtitle="Daily wet, dry, recyclable & reused records by room/zone (DEMO)"
        icon={Trash2}
        iconTone="emerald"
        rows={filteredRecords}
        emptyTitle="No waste records match"
        emptyDescription="Clear your department filter to see all room records."
        columns={[
          { key: 'department_code', header: 'Dept', cellClassName: 'font-bold text-[#12211B]' },
          { key: 'room_or_zone', header: 'Room / Zone', cellClassName: 'font-medium text-[#2E4038]' },
          {
            key: 'date',
            header: 'Date',
            cellClassName: 'text-xs text-[#54675F] whitespace-nowrap',
            render: (r) => formatDate(r.date),
          },
          {
            key: 'wet_kg',
            header: 'Wet (kg)',
            align: 'right',
            cellClassName: 'tabular-nums font-semibold text-[#1B4332]',
            render: (r) => formatNumber(r.wet_kg, 1),
          },
          {
            key: 'dry_kg',
            header: 'Dry (kg)',
            align: 'right',
            cellClassName: 'tabular-nums font-semibold text-[#4B5D55]',
            render: (r) => formatNumber(r.dry_kg, 1),
          },
          {
            key: 'recyclable_kg',
            header: 'Recycled (kg)',
            align: 'right',
            cellClassName: 'tabular-nums font-bold text-[#2D6A4F]',
            render: (r) => formatNumber(r.recyclable_kg, 1),
          },
          {
            key: 'reused_kg',
            header: 'Reused (kg)',
            align: 'right',
            cellClassName: 'tabular-nums font-semibold text-sky-700',
            render: (r) => formatNumber(r.reused_kg, 1),
          },
          {
            key: 'notes',
            header: 'Notes',
            cellClassName: 'text-xs text-[#54675F]',
            render: (r) => r.notes || '—',
          },
        ]}
      />

      {/* Live Backend Log Waste Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Live Waste Entry"
        subtitle="Posts to POST /api/waste. Leave recyclable blank to auto-estimate at 65% of dry waste."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Wet (kg)" required>
              <input
                type="number"
                min="0"
                step="0.1"
                value={form.wet_waste_kg}
                onChange={(e) => setForm({ ...form, wet_waste_kg: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
            <FormField label="Dry (kg)" required>
              <input
                type="number"
                min="0"
                step="0.1"
                value={form.dry_waste_kg}
                onChange={(e) => setForm({ ...form, dry_waste_kg: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
            <FormField label="Recyclable (kg)">
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="Auto"
                value={form.recyclable_kg}
                onChange={(e) => setForm({ ...form, recyclable_kg: e.target.value })}
                className={inputClass}
              />
            </FormField>
          </div>

          <FormField label="Notes">
            <input
              type="text"
              placeholder="e.g. Canteen organic batch sorted"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </FormField>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={primaryBtnClass}>
              {submitting ? 'Saving...' : 'Save Live Waste Log'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
