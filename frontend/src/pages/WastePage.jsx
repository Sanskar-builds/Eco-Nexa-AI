import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Recycle,
  Plus,
  Leaf,
  Package,
  Filter,
  Trash2,
  Lightbulb,
  Building2,
  RefreshCw,
  ServerOff,
  Search,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FlaskConical,
  Radio,
  RotateCcw,
  Truck,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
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
import { useTheme } from '../context/ThemeContext.jsx';
import { formatNumber, formatDate } from '../lib/format.js';
import {
  INITIAL_SMART_BINS,
  WASTE_PERIODS,
  WASTE_PERIOD_SERIES,
  WASTE_DEPARTMENTS,
} from '../data/wasteDemoData.js';
import {
  OVERFLOW_THRESHOLD,
  BIN_TYPE_OPTIONS,
  INITIAL_COLLECTION_SCHEDULE,
  INITIAL_SIM_COLLECTION_HISTORY,
} from '../data/wasteSmartData.js';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard } from '../components/ui/ChartCard.jsx';
import { ResourceTrendChart } from '../components/ui/ResourceTrendChart.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { SmartBinCard } from '../components/waste/SmartBinCard.jsx';
import {
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';
import { cn } from '../lib/utils.js';

const PIE_COLORS_LIGHT = ['#1B4332', '#73857D', '#52B788'];
const PIE_COLORS_DARK = ['#2D9C6F', '#849B91', '#95D5B2'];

const SCHEDULE_STATUS_TONE = {
  Priority: 'rose',
  'In Progress': 'sky',
  Scheduled: 'amber',
  Completed: 'emerald',
};

export function WastePage() {
  const {
    departments,
    refreshTick,
    pushToast,
    triggerRefresh,
    liveBins,
    socketConnected,
  } = useCampus();
  const { isDark } = useTheme();
  const pieColors = isDark ? PIE_COLORS_DARK : PIE_COLORS_LIGHT;

  // Live backend state
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    total_wet_kg: 0,
    total_dry_kg: 0,
    total_recyclable_kg: 0,
    recycling_opportunities: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Unified search & filters
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState(''); // department code ('' = All)
  const [binTypeFilter, setBinTypeFilter] = useState('');
  const [overflowOnly, setOverflowOnly] = useState(false);

  // Simulated smart-bin & schedule state (clearly labelled SIM)
  const [bins, setBins] = useState(() => INITIAL_SMART_BINS.map((b) => ({ ...b })));
  const [schedule, setSchedule] = useState(() => INITIAL_COLLECTION_SCHEDULE.map((s) => ({ ...s })));
  const [simHistory, setSimHistory] = useState(() => [...INITIAL_SIM_COLLECTION_HISTORY]);
  const [period, setPeriod] = useState('weekly');
  const [comparePeriod, setComparePeriod] = useState(false);
  const [historyTab, setHistoryTab] = useState('live'); // 'live' | 'pickups'

  // Log waste modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    wet_waste_kg: '',
    dry_waste_kg: '',
    recyclable_kg: '',
    notes: '',
  });

  // Resolve department_id when backend filter matches an actual backend department
  const backendDeptId = useMemo(() => {
    if (!deptFilter) return '';
    const match = departments.find((d) => d.code === deptFilter);
    return match ? String(match.id) : '';
  }, [deptFilter, departments]);

  const loadData = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .getWaste({ department_id: backendDeptId })
      .then((res) => {
        setRecords(res.data || []);
        setSummary(
          res.summary || {
            total_wet_kg: 0,
            total_dry_kg: 0,
            total_recyclable_kg: 0,
            recycling_opportunities: [],
          }
        );
      })
      .catch((err) => setError(err.message || 'Failed to load waste records.'))
      .finally(() => setLoading(false));
  }, [backendDeptId]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  // Combined department options (backend + simulated CANTEEN)
  const deptOptions = useMemo(() => {
    const map = new Map();
    departments.forEach((d) => map.set(d.code, d.name));
    WASTE_DEPARTMENTS.forEach((d) => {
      if (!map.has(d.code)) map.set(d.code, d.name);
    });
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [departments]);

  const normalizedQuery = search.trim().toLowerCase();

  // Filtered simulated smart bins
  const filteredBins = useMemo(() => {
    return bins.filter((b) => {
      if (deptFilter && b.department_code !== deptFilter) return false;
      if (binTypeFilter && b.bin_type !== binTypeFilter) return false;
      if (overflowOnly && Number(b.fill_percent) < OVERFLOW_THRESHOLD) return false;
      if (normalizedQuery) {
        const hay = `${b.bin_code} ${b.department_code} ${b.room_or_zone} ${b.bin_type}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [bins, deptFilter, binTypeFilter, overflowOnly, normalizedQuery]);

  const overflowBins = useMemo(
    () => bins.filter((b) => Number(b.fill_percent) >= OVERFLOW_THRESHOLD),
    [bins]
  );

  // Filtered live backend records (client-side search & dept code fallback)
  const filteredLiveRecords = useMemo(() => {
    return records.filter((r) => {
      if (deptFilter && r.department_code !== deptFilter) return false;
      if (normalizedQuery) {
        const hay = `${r.department_code} ${r.department_name} ${r.notes || ''} ${r.record_date}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [records, deptFilter, normalizedQuery]);

  const filteredSimHistory = useMemo(() => {
    return simHistory.filter((h) => {
      if (deptFilter && h.department_code !== deptFilter) return false;
      if (binTypeFilter && h.bin_type !== binTypeFilter) return false;
      if (normalizedQuery) {
        const hay = `${h.bin_code} ${h.department_code} ${h.zone} ${h.team} ${h.bin_type}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [simHistory, deptFilter, binTypeFilter, normalizedQuery]);

  const totalGenerated = summary.total_wet_kg + summary.total_dry_kg;
  const recyclingRate =
    totalGenerated > 0 ? (summary.total_recyclable_kg / totalGenerated) * 100 : 0;

  const pieData = useMemo(
    () =>
      [
        { name: 'Wet Waste', value: Number(summary.total_wet_kg || 0) },
        { name: 'Dry Waste', value: Number(summary.total_dry_kg || 0) },
        { name: 'Recyclable', value: Number(summary.total_recyclable_kg || 0) },
      ].filter((d) => d.value > 0),
    [summary]
  );

  const deptChartData = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      const key = r.department_code || `Dept-${r.department_id}`;
      const existing = map.get(key) || { dept: key, wet: 0, dry: 0, recyclable: 0 };
      existing.wet = +(existing.wet + Number(r.wet_waste_kg || 0)).toFixed(1);
      existing.dry = +(existing.dry + Number(r.dry_waste_kg || 0)).toFixed(1);
      existing.recyclable = +(existing.recyclable + Number(r.recyclable_kg || 0)).toFixed(1);
      map.set(key, existing);
    });
    return Array.from(map.values());
  }, [records]);

  const periodSeries = useMemo(() => {
    const source = WASTE_PERIOD_SERIES[period] || WASTE_PERIOD_SERIES.weekly;
    return source.map((point, index) => ({
      ...point,
      ...(comparePeriod && index > 0
        ? {
            wetPrevious: source[index - 1].wet,
            dryPrevious: source[index - 1].dry,
            recyclablePrevious: source[index - 1].recyclable,
          }
        : {}),
    }));
  }, [period, comparePeriod]);

  const handleCollectBin = useCallback(
    (targetBin) => {
      const estKg = +((Number(targetBin.capacity_kg || 40) * Number(targetBin.fill_percent || 0)) / 100).toFixed(1);
      setBins((prev) =>
        prev.map((b) =>
          b.id === targetBin.id
            ? { ...b, fill_percent: 6, last_emptied: 'Just now', alert_note: null }
            : b
        )
      );
      setSimHistory((prev) => [
        {
          id: `col-${Date.now()}`,
          bin_code: targetBin.bin_code,
          department_code: targetBin.department_code,
          zone: targetBin.room_or_zone,
          bin_type: targetBin.bin_type,
          collected_kg: estKg,
          collected_at: '2026-12-27 · Just now',
          team: targetBin.bin_type === 'Wet' ? 'Compost Unit' : targetBin.bin_type === 'Recyclable' ? 'MRF Team-2' : 'Squad Dry-1',
          source: 'Simulated',
        },
        ...prev,
      ]);
      pushToast(
        'Smart Bin Collected (SIM)',
        `${targetBin.bin_code} emptied (~${formatNumber(estKg, 1)} kg logged in pickup history).`,
        'success'
      );
    },
    [pushToast]
  );

  const handleToggleScheduleStatus = useCallback((id) => {
    setSchedule((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status: s.status === 'Completed' ? 'Scheduled' : 'Completed' }
          : s
      )
    );
  }, []);

  const handleResetFilters = () => {
    setSearch('');
    setDeptFilter('');
    setBinTypeFilter('');
    setOverflowOnly(false);
  };

  const handleResetBins = () => {
    setBins(INITIAL_SMART_BINS.map((b) => ({ ...b })));
    setSimHistory([...INITIAL_SIM_COLLECTION_HISTORY]);
    setSchedule(INITIAL_COLLECTION_SCHEDULE.map((s) => ({ ...s })));
    pushToast('Smart Bins Reset', 'Simulated bin fill levels & schedule restored.', 'info');
  };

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
      pushToast('Waste Entry Logged', 'Saved to backend & broadcast via Socket.IO.', 'success');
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
    <div className="space-y-6 min-w-0 max-w-full overflow-x-clip">
      {/* Live API & Simulated Provenance Bar */}
      <div className="rounded-2xl border border-[#B7E4C7] bg-[#EEF9F0] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#1B4332]">
          <Badge tone="emerald" dot>
            <Radio className="w-3 h-3" /> Live Backend API
          </Badge>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            <FlaskConical className="w-3 h-3" /> Simulated Smart Bins &amp; Schedule
          </span>
          <span className="font-medium">
            Backend totals from <code className="font-mono">/api/waste</code>; smart bins, pickup schedule &amp; period trends are clearly labelled simulated data.
          </span>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
          <Plus className="w-4 h-4" />
          Log Waste Entry
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Waste Generated"
          value={formatNumber(totalGenerated, 1)}
          unit="kg"
          icon={Trash2}
          tone="emerald"
          sublabel={`${records.length} backend log(s)`}
          loading={loading}
        />
        <StatCard
          label="Wet / Organic Waste"
          value={formatNumber(summary.total_wet_kg, 1)}
          unit="kg"
          icon={Leaf}
          tone="emerald"
          sublabel="Compostable waste stream"
          loading={loading}
        />
        <StatCard
          label="Dry Waste"
          value={formatNumber(summary.total_dry_kg, 1)}
          unit="kg"
          icon={Package}
          tone="amber"
          sublabel="Paper, plastic & scrap"
          loading={loading}
        />
        <StatCard
          label="Recycling Rate"
          value={formatNumber(recyclingRate, 1)}
          unit="%"
          icon={Recycle}
          tone="sky"
          sublabel={`${formatNumber(summary.total_recyclable_kg, 1)} kg recyclable recovered`}
          badge={overflowBins.length > 0 ? `${overflowBins.length} overflow` : recyclingRate >= 40 ? 'Strong' : 'Needs focus'}
          badgeTone={overflowBins.length > 0 ? 'danger' : recyclingRate >= 40 ? 'success' : 'warning'}
          loading={loading}
        />
      </div>

      {/* Search & Filters Toolbar */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332]">
              <Filter className="w-3.5 h-3.5" /> Search &amp; Filters
            </span>
            <div className="relative flex-1 min-w-[180px] max-w-[260px]">
              <Search className="w-3.5 h-3.5 text-[#73857D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bin, zone, dept..."
                aria-label="Search waste bins and logs"
                className="w-full rounded-xl border border-[#D4DDD8] bg-white pl-8 pr-3 py-1.5 text-xs text-[#12211B] placeholder:text-[#8A9B93]"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter by department"
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-1.5 text-xs font-medium text-[#12211B]"
            >
              <option value="">All Departments</option>
              {deptOptions.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
            <select
              value={binTypeFilter}
              onChange={(e) => setBinTypeFilter(e.target.value)}
              aria-label="Filter by bin stream"
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-1.5 text-xs font-medium text-[#12211B]"
            >
              <option value="">All Bin Types</option>
              {BIN_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t} Waste
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#D4DDD8] bg-white text-xs font-semibold text-[#2E4038] cursor-pointer hover:bg-[#F8FAF9]">
              <input
                type="checkbox"
                checked={overflowOnly}
                onChange={(e) => setOverflowOnly(e.target.checked)}
                className="accent-rose-600 rounded"
              />
              Overflow Only (≥{OVERFLOW_THRESHOLD}%)
            </label>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="rounded-xl border border-[#D4DDD8] bg-[#F8FAF9] hover:bg-[#EEF9F0] px-3 py-1.5 text-xs font-semibold text-[#2E4038] shrink-0"
          >
            Reset Filters
          </button>
        </div>
      </Card>

      {/* Overflow Warnings Banner */}
      {overflowBins.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-rose-800">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Overflow Warnings ({overflowBins.length} Smart Bins ≥ {OVERFLOW_THRESHOLD}%)
            </span>
            <Badge tone="amber">Simulated Alerts</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {overflowBins.map((b) => (
              <div
                key={b.id}
                className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs max-w-full"
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-eco-pulse shrink-0" />
                <span className="font-bold text-[#12211B]">{b.bin_code}</span>
                <span className="text-[#61736B]">{b.room_or_zone}</span>
                <span className="font-extrabold tabular-nums text-rose-700">{b.fill_percent}%</span>
                <button
                  type="button"
                  onClick={() => handleCollectBin(b)}
                  className="ml-1 inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-2 py-0.5 text-[10.5px] font-bold text-white transition-colors"
                >
                  <Truck className="w-3 h-3" />
                  Collect
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Backend Socket.IO Smart Dustbins Stream (waste-live-data every 10s) */}
      {liveBins.length > 0 && (
        <Card>
          <CardHeader
            title="Live Backend Smart-Bin Stream (5 Dustbins)"
            subtitle="Real-time fill, wet & dry telemetry from Socket.IO waste-live-data (10s ticks)"
            icon={Radio}
            iconTone="emerald"
            action={
              <Badge tone={socketConnected ? 'emerald' : 'slate'} dot>
                {socketConnected ? 'Live 10s Stream' : 'Reconnecting'}
              </Badge>
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {liveBins.map((bin) => (
              <div
                key={bin.dustbinId}
                className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                  bin.isFull
                    ? 'bg-rose-50/70 border-rose-200'
                    : 'bg-[#F8FAF9] border-[#E3E8E5]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-bold text-[#12211B] truncate">{bin.dustbinId}</span>
                  <Badge tone={bin.isFull ? 'rose' : 'emerald'} className="!py-0 !px-1.5 !text-[10px]">
                    {bin.fillLevel}%
                  </Badge>
                </div>
                <p className="text-[10.5px] text-[#61736B] truncate">{bin.name}</p>
                <div className="h-1.5 rounded-full bg-[#E3E8E5] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      bin.isFull ? 'bg-rose-500' : bin.fillLevel >= 70 ? 'bg-amber-500' : 'bg-[#2D6A4F]'
                    }`}
                    style={{ width: `${Math.max(2, Math.min(100, bin.fillLevel || 0))}%` }}
                  />
                </div>
                <p className="text-[10px] text-[#54675F] tabular-nums">
                  W: {formatNumber(bin.wetWaste, 1)} · D: {formatNumber(bin.dryWaste, 1)} kg
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Animated Smart Bin Cards Section */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#12211B] flex items-center gap-2">
              Smart Dustbin Fill-Level Monitoring
              <Badge tone="amber">Simulated Data</Badge>
            </h2>
            <p className="text-xs text-[#61736B]">
              Animated fill gauges — click <span className="font-semibold">Mark Collected</span> to empty a bin and log pickup history
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetBins}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4DDD8] bg-white hover:bg-[#EEF9F0] px-3 py-1.5 text-xs font-semibold text-[#2E4038] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Bins
          </button>
        </div>

        {filteredBins.length === 0 ? (
          <Card>
            <EmptyState
              icon={Trash2}
              title="No smart bins match filters"
              description="Try clearing your search query, department, bin type, or overflow toggle."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredBins.map((bin) => (
              <SmartBinCard key={bin.id} bin={bin} onCollect={handleCollectBin} />
            ))}
          </div>
        )}
      </div>

      <ResourceTrendChart
        title="Recorded Waste Trend"
        subtitle="Timestamped backend logs · compare matching previous intervals"
        icon={TrendingUp}
        rows={filteredLiveRecords}
        metrics={[
          { key: 'wet_waste_kg', label: 'Wet (kg)', color: '#2D6A4F' },
          { key: 'dry_waste_kg', label: 'Dry (kg)', color: '#73857D' },
          { key: 'recyclable_kg', label: 'Recyclable (kg)', color: '#52B788' },
        ]}
        loading={loading}
        emptyDescription="Daily, weekly and monthly trends appear when dated backend waste logs are available."
      />

      {/* Wet & Dry Analytics (Simulated Period Series) + Collection Schedule */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <ChartCard
          className="xl:col-span-3"
          title="Wet & Dry Waste Analytics"
          subtitle={`Simulated ${period} generation trend (kg)`}
          icon={TrendingUp}
          iconTone="emerald"
          height={270}
          action={
            <div className="inline-flex rounded-xl border border-[#D4DDD8] bg-[#F5F7F6] p-0.5">
              {WASTE_PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors',
                    period === p.id
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#4B5D55] hover:text-[#12211B]'
                  )}
                >
                  {p.label}
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 px-2 text-[10px] font-semibold text-[#54675F] whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={comparePeriod}
                  onChange={(event) => setComparePeriod(event.target.checked)}
                  className="accent-[#1B4332]"
                  aria-label="Compare with previous interval"
                />
                Compare
              </label>
            </div>
          }
        >
          <BarChart data={periodSeries} barGap={4} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#4B5D55', fontSize: 11.5 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="wet" name="Wet (kg)" fill={isDark ? '#2D9C6F' : '#2D6A4F'} radius={[4, 4, 0, 0]} maxBarSize={26} />
            <Bar dataKey="dry" name="Dry (kg)" fill={isDark ? '#AAB8B1' : '#73857D'} radius={[4, 4, 0, 0]} maxBarSize={26} />
            <Bar dataKey="recyclable" name="Recyclable (kg)" fill={isDark ? '#95D5B2' : '#52B788'} radius={[4, 4, 0, 0]} maxBarSize={26} />
            {comparePeriod && <Bar dataKey="wetPrevious" name="Previous wet (kg)" fill="#A8B8AF" fillOpacity={0.7} radius={[4, 4, 0, 0]} maxBarSize={18} />}
            {comparePeriod && <Bar dataKey="dryPrevious" name="Previous dry (kg)" fill="#C3CDC7" fillOpacity={0.8} radius={[4, 4, 0, 0]} maxBarSize={18} />}
            {comparePeriod && <Bar dataKey="recyclablePrevious" name="Previous recyclable (kg)" fill="#D4DDD8" radius={[4, 4, 0, 0]} maxBarSize={18} />}
          </BarChart>
        </ChartCard>

        <Card className="xl:col-span-2 flex flex-col">
          <CardHeader
            title="Collection Schedule"
            subtitle="Daily pickup rounds (Simulated)"
            icon={CalendarClock}
            iconTone="sky"
            action={<Badge tone="amber">Simulated</Badge>}
          />
          <div className="space-y-2.5 flex-1 overflow-y-auto pr-0.5">
            {schedule.map((slot) => (
              <div
                key={slot.id}
                className={cn(
                  'rounded-xl border p-3 transition-colors',
                  slot.status === 'Completed'
                    ? 'bg-[#EEF9F0]/55 border-[#B7E4C7]'
                    : slot.status === 'Priority'
                    ? 'bg-rose-50/60 border-rose-200'
                    : 'bg-[#F8FAF9] border-[#E3E8E5]'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-extrabold tabular-nums text-[#1B4332]">
                        {slot.time}
                      </span>
                      <span className="text-xs font-bold text-[#12211B] truncate">
                        {slot.route}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#61736B] mt-0.5 truncate">{slot.zones}</p>
                  </div>
                  <Badge tone={SCHEDULE_STATUS_TONE[slot.status] || 'slate'} className="shrink-0">
                    {slot.status}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="text-[#54675F]">
                    {slot.stream} · <span className="font-semibold">{slot.team}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleScheduleStatus(slot.id)}
                    className="inline-flex items-center gap-1 font-bold text-[#1B4332] hover:underline"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {slot.status === 'Completed' ? 'Reopen' : 'Mark Done'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Live Backend Charts & Recycling Opportunities */}
      {error ? (
        <Card>
          <EmptyState
            icon={ServerOff}
            title="Could not load waste records"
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
          {summary.recycling_opportunities?.length > 0 && (
            <div className="rounded-2xl border border-[#B7E4C7] bg-[#EEF9F0] p-4 flex flex-col sm:flex-row sm:items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#1B4332] text-[#D8F3DC] flex items-center justify-center shrink-0">
                <Lightbulb className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#1B4332]">
                  Recycling Opportunities (Live Backend)
                </p>
                <ul className="space-y-0.5 text-xs text-[#2E4038] list-disc list-inside">
                  {summary.recycling_opportunities.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <ChartCard
              className="lg:col-span-2"
              title="Department-wise Waste Generation"
              subtitle="Live wet, dry & recyclable volumes (kg) from GET /api/waste"
              icon={Building2}
              iconTone="emerald"
              height={275}
              loading={loading}
              isEmpty={deptChartData.length === 0}
              emptyTitle="No waste records"
              emptyDescription="Log a waste entry or clear filters."
            >
              <BarChart data={deptChartData} barGap={4} accessibilityLayer>
                <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                <XAxis dataKey="dept" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
                <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="wet" name="Wet (kg)" stackId="a" fill={isDark ? '#2D9C6F' : '#1B4332'} maxBarSize={42} />
                <Bar dataKey="dry" name="Dry (kg)" stackId="a" fill={isDark ? '#849B91' : '#73857D'} maxBarSize={42} />
                <Bar dataKey="recyclable" name="Recyclable (kg)" fill={isDark ? '#95D5B2' : '#52B788'} radius={[6, 6, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ChartCard>

            <ChartCard
              title="Stream Split"
              subtitle="Live weight breakdown across streams (kg)"
              icon={Recycle}
              iconTone="sky"
              height={210}
              loading={loading}
              isEmpty={pieData.length === 0}
              emptyTitle="No data"
              emptyDescription="No waste logs found."
              footer={
                <div className="space-y-1.5">
                  {pieData.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between text-xs px-2">
                      <span className="inline-flex items-center gap-2 text-[#4B5D55]">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: pieColors[i] }} />
                        {d.name}
                      </span>
                      <span className="font-bold text-[#12211B] tabular-nums">{formatNumber(d.value, 1)} kg</span>
                    </div>
                  ))}
                </div>
              }
            >
              <PieChart accessibilityLayer>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={54} outerRadius={80} paddingAngle={3}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={pieColors[i % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [`${formatNumber(v, 1)} kg`, 'Weight']} />
              </PieChart>
            </ChartCard>
          </div>

          {/* Waste Collection History Tabs (Live Backend vs Simulated Smart-Bin Pickups) */}
          <div className="space-y-2.5 min-w-0 max-w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-[#D4DDD8] bg-[#F5F7F6] p-0.5">
                <button
                  type="button"
                  onClick={() => setHistoryTab('live')}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                    historyTab === 'live'
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#4B5D55] hover:text-[#12211B]'
                  )}
                >
                  Live Waste Logs ({filteredLiveRecords.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryTab('pickups')}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                    historyTab === 'pickups'
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#4B5D55] hover:text-[#12211B]'
                  )}
                >
                  Smart-Bin Pickups ({filteredSimHistory.length})
                </button>
              </div>
              <Badge tone={historyTab === 'live' ? 'emerald' : 'amber'}>
                {historyTab === 'live' ? 'Live Backend API' : 'Simulated Pickup History'}
              </Badge>
            </div>

            {historyTab === 'live' ? (
              <DataTable
                title="Waste Collection History (Live)"
                subtitle="Segregation records from GET /api/waste"
                icon={Trash2}
                iconTone="emerald"
                rows={filteredLiveRecords}
                loading={loading}
                emptyTitle="No waste logs match"
                emptyDescription="Clear search/filters or log a new waste entry."
                columns={[
                  {
                    key: 'department_code',
                    header: 'Department',
                    render: (r) => (
                      <>
                        <span className="font-bold text-[#12211B]">{r.department_code}</span>
                        <span className="hidden md:inline text-xs text-[#61736B] ml-2">{r.department_name}</span>
                      </>
                    ),
                  },
                  { key: 'record_date', header: 'Date', cellClassName: 'text-xs text-[#54675F]', render: (r) => formatDate(r.record_date) },
                  { key: 'wet_waste_kg', header: 'Wet (kg)', align: 'right', cellClassName: 'tabular-nums text-[#1B4332] font-semibold', render: (r) => formatNumber(r.wet_waste_kg, 1) },
                  { key: 'dry_waste_kg', header: 'Dry (kg)', align: 'right', cellClassName: 'tabular-nums text-[#4B5D55] font-semibold', render: (r) => formatNumber(r.dry_waste_kg, 1) },
                  { key: 'recyclable_kg', header: 'Recyclable (kg)', align: 'right', cellClassName: 'tabular-nums text-[#2D6A4F] font-bold', render: (r) => formatNumber(r.recyclable_kg, 1) },
                  { key: 'notes', header: 'Notes', cellClassName: 'text-xs text-[#54675F]', render: (r) => r.notes || '—' },
                ]}
              />
            ) : (
              <DataTable
                title="Smart-Bin Pickup History (Simulated)"
                subtitle="Updated live whenever you click Mark Collected on a smart bin"
                icon={Truck}
                iconTone="amber"
                rows={filteredSimHistory}
                emptyTitle="No pickup records match"
                emptyDescription="Clear search/filters or collect a smart bin above."
                columns={[
                  { key: 'bin_code', header: 'Bin Code', cellClassName: 'font-bold text-[#12211B]' },
                  { key: 'department_code', header: 'Dept', cellClassName: 'font-semibold text-[#2E4038]' },
                  { key: 'zone', header: 'Zone / Location', cellClassName: 'text-xs text-[#54675F]' },
                  {
                    key: 'bin_type',
                    header: 'Stream',
                    render: (h) => (
                      <Badge tone={h.bin_type === 'Wet' ? 'emerald' : h.bin_type === 'Recyclable' ? 'sky' : 'slate'}>
                        {h.bin_type}
                      </Badge>
                    ),
                  },
                  { key: 'collected_kg', header: 'Weight', align: 'right', cellClassName: 'font-bold tabular-nums text-[#12211B]', render: (h) => `${formatNumber(h.collected_kg, 1)} kg` },
                  { key: 'team', header: 'Team', cellClassName: 'text-xs text-[#4B5D55]' },
                  { key: 'collected_at', header: 'Collected At', cellClassName: 'text-xs text-[#61736B] whitespace-nowrap' },
                ]}
              />
            )}
          </div>
        </>
      )}

      {/* Log Waste Entry Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Waste Entry"
        subtitle="Posts to POST /api/waste and emits Socket.IO iot:waste."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Wet (kg)" required>
              <input type="number" min="0" step="0.1" value={form.wet_waste_kg} onChange={(e) => setForm({ ...form, wet_waste_kg: e.target.value })} className={inputClass} required />
            </FormField>
            <FormField label="Dry (kg)" required>
              <input type="number" min="0" step="0.1" value={form.dry_waste_kg} onChange={(e) => setForm({ ...form, dry_waste_kg: e.target.value })} className={inputClass} required />
            </FormField>
            <FormField label="Recyclable (kg)">
              <input type="number" min="0" step="0.1" placeholder="Auto" value={form.recyclable_kg} onChange={(e) => setForm({ ...form, recyclable_kg: e.target.value })} className={inputClass} />
            </FormField>
          </div>

          <FormField label="Notes">
            <input type="text" placeholder="e.g. Canteen organic batch sorted" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputClass} />
          </FormField>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={submitting} className={primaryBtnClass}>{submitting ? 'Saving...' : 'Save Waste Log'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
