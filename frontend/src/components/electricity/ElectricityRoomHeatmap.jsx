import { useMemo, useState } from 'react';
import {
  Flame,
  Fan,
  Lightbulb,
  Monitor,
  Calendar,
  Layers,
  Building2,
  AlertTriangle,
  RotateCcw,
  Users,
  Clock,
  TrendingUp,
  TrendingDown,
  Zap,
  FlaskConical,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  HEATMAP_DATE_PRESETS,
  HEATMAP_DEPARTMENTS,
  HEATMAP_FLOORS,
  INTENSITY_LEVELS,
  buildHeatmapSnapshot,
  getIntensityLevel,
} from '../../data/electricityHeatmapData.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { formatNumber } from '../../lib/format.js';
import { Card, CardHeader } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { Modal } from '../ui/Modal.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { cn } from '../../lib/utils.js';

function DevicePill({ icon: Icon, label, active, countText, isDark }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold border',
        active
          ? isDark
            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
            : 'bg-white/80 border-black/10 text-[#12211B]'
          : isDark
          ? 'bg-black/25 border-white/10 text-[#8FA89C]'
          : 'bg-black/5 border-black/5 text-[#61736B]'
      )}
      title={`${label}: ${countText} (${active ? 'ON' : 'OFF'})`}
    >
      <Icon className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      <span>{active ? 'ON' : 'OFF'}</span>
    </span>
  );
}

export function ElectricityRoomHeatmap() {
  const { isDark } = useTheme();

  const [deptFilter, setDeptFilter] = useState('');
  const [floorFilter, setFloorFilter] = useState('');
  const [dateFilter, setDateFilter] = useState(HEATMAP_DATE_PRESETS[0].value);
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'monthly'
  const [selectedRoomId, setSelectedRoomId] = useState(null);

  const snapshotRooms = useMemo(() => buildHeatmapSnapshot(dateFilter), [dateFilter]);

  const filteredRooms = useMemo(() => {
    return snapshotRooms.filter((r) => {
      if (deptFilter && r.department_code !== deptFilter) return false;
      if (floorFilter && String(r.floor) !== floorFilter) return false;
      return true;
    });
  }, [snapshotRooms, deptFilter, floorFilter]);

  // Group rooms by department
  const groupedByDept = useMemo(() => {
    const map = new Map();
    filteredRooms.forEach((r) => {
      if (!map.has(r.department_code)) {
        map.set(r.department_code, {
          code: r.department_code,
          name: r.department_name,
          rooms: [],
          totalKwh: 0,
          baselineKwh: 0,
          highCount: 0,
        });
      }
      const g = map.get(r.department_code);
      const val = viewMode === 'daily' ? r.daily_kwh : r.monthly_kwh;
      const base = viewMode === 'daily' ? r.daily_baseline_kwh : r.monthly_baseline_kwh;
      const ratio = viewMode === 'daily' ? r.daily_ratio : r.monthly_ratio;
      g.rooms.push(r);
      g.totalKwh = +(g.totalKwh + val).toFixed(1);
      g.baselineKwh = +(g.baselineKwh + base).toFixed(1);
      if (ratio >= 1.12) g.highCount += 1;
    });
    return Array.from(map.values());
  }, [filteredRooms, viewMode]);

  const highRooms = useMemo(() => {
    return [...filteredRooms]
      .filter((r) => (viewMode === 'daily' ? r.daily_ratio : r.monthly_ratio) >= 1.12)
      .sort((a, b) =>
        viewMode === 'daily' ? b.daily_ratio - a.daily_ratio : b.monthly_ratio - a.monthly_ratio
      );
  }, [filteredRooms, viewMode]);

  const comparisonData = useMemo(() => {
    return filteredRooms.slice(0, 10).map((r) => ({
      name: `${r.department_code} ${r.room_number}`,
      actual: viewMode === 'daily' ? r.daily_kwh : r.monthly_kwh,
      baseline: viewMode === 'daily' ? r.daily_baseline_kwh : r.monthly_baseline_kwh,
      previous: viewMode === 'daily' ? r.daily_prev_kwh : r.monthly_prev_kwh,
      ratio: viewMode === 'daily' ? r.daily_ratio : r.monthly_ratio,
    }));
  }, [filteredRooms, viewMode]);

  const selectedRoom = useMemo(
    () => snapshotRooms.find((r) => r.id === selectedRoomId) || null,
    [snapshotRooms, selectedRoomId]
  );

  const selectedDateMeta = HEATMAP_DATE_PRESETS.find((d) => d.value === dateFilter);

  const handleResetFilters = () => {
    setDeptFilter('');
    setFloorFilter('');
    setDateFilter(HEATMAP_DATE_PRESETS[0].value);
    setViewMode('daily');
  };

  const modalComparisonChart = selectedRoom
    ? [
        {
          period: 'Prev Day',
          actual: selectedRoom.daily_prev_kwh,
          baseline: selectedRoom.daily_baseline_kwh,
        },
        {
          period: 'Selected Day',
          actual: selectedRoom.daily_kwh,
          baseline: selectedRoom.daily_baseline_kwh,
        },
      ]
    : [];

  const modalMonthlyChart = selectedRoom
    ? [
        {
          period: 'Prev Month',
          actual: selectedRoom.monthly_prev_kwh,
          baseline: selectedRoom.monthly_baseline_kwh,
        },
        {
          period: 'This Month',
          actual: selectedRoom.monthly_kwh,
          baseline: selectedRoom.monthly_baseline_kwh,
        },
      ]
    : [];

  return (
    <Card className="space-y-5">
      {/* Header + Simulated Data Banner */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-[240px]">
          <CardHeader
            title="Electricity Room Heatmap"
            subtitle="Click any room to inspect Fan, Light & Device states plus Daily/Monthly trends"
            icon={Flame}
            iconTone="amber"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">
            <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            SIMULATED SENSOR DATA
          </span>
          {/* Daily / Monthly toggle */}
          <div
            className="inline-flex rounded-xl border border-[#D4DDD8] bg-[#F5F7F6] p-0.5"
            role="group"
            aria-label="Consumption comparison mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-bold transition-colors',
                viewMode === 'daily'
                  ? 'bg-[#1B4332] text-white shadow-sm'
                  : 'text-[#4B5D55] hover:text-[#12211B]'
              )}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-bold transition-colors',
                viewMode === 'monthly'
                  ? 'bg-[#1B4332] text-white shadow-sm'
                  : 'text-[#4B5D55] hover:text-[#12211B]'
              )}
            >
              Monthly
            </button>
          </div>
        </div>
      </div>

      {/* Filters Row: Department, Floor, Date */}
      <div className="rounded-2xl border border-[#E3E8E5] bg-[#F8FAF9] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" aria-hidden="true" />
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Heatmap department filter"
              className="rounded-xl border border-[#D4DDD8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#12211B]"
            >
              <option value="">All Departments</option>
              {HEATMAP_DEPARTMENTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" aria-hidden="true" />
            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              aria-label="Heatmap floor filter"
              className="rounded-xl border border-[#D4DDD8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#12211B]"
            >
              <option value="">All Floors</option>
              {HEATMAP_FLOORS.map((fl) => (
                <option key={fl} value={String(fl)}>
                  Floor {fl}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" aria-hidden="true" />
            <select
              value={HEATMAP_DATE_PRESETS.some((p) => p.value === dateFilter) ? dateFilter : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setDateFilter(e.target.value);
              }}
              aria-label="Heatmap date preset"
              className="rounded-xl border border-[#D4DDD8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#12211B]"
            >
              {HEATMAP_DATE_PRESETS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
              {!HEATMAP_DATE_PRESETS.some((p) => p.value === dateFilter) && (
                <option value="custom">Custom ({dateFilter})</option>
              )}
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                if (e.target.value) setDateFilter(e.target.value);
              }}
              aria-label="Heatmap custom date"
              className="rounded-xl border border-[#D4DDD8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#12211B]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetFilters}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4DDD8] bg-white hover:bg-[#EEF9F0] px-3 py-1.5 text-xs font-semibold text-[#2E4038] transition-colors shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Color Intensity Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[#4B5D55]">Intensity (% of Baseline):</span>
          {INTENSITY_LEVELS.map((lvl) => (
            <span key={lvl.id} className="inline-flex items-center gap-1.5 text-[#54675F]">
              <span
                className="w-3 h-3 rounded border border-black/10 shrink-0"
                style={{ backgroundColor: isDark ? lvl.swatchDark : lvl.swatch }}
              />
              {lvl.label}
            </span>
          ))}
        </div>
        <span className="text-[#73857D]">
          {selectedDateMeta ? selectedDateMeta.note : `Simulated snapshot for ${dateFilter}`}
        </span>
      </div>

      {/* High-Consumption Rooms Alert Strip */}
      {highRooms.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              High-Consumption Hotspots ({highRooms.length})
            </span>
            <span className="text-[11px] text-rose-700">Click any hotspot to inspect ON/OFF states</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {highRooms.map((r) => {
              const ratio = viewMode === 'daily' ? r.daily_ratio : r.monthly_ratio;
              const pct = Math.round(ratio * 100);
              const val = viewMode === 'daily' ? r.daily_kwh : r.monthly_kwh;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRoomId(r.id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#12211B] hover:border-rose-400 hover:shadow-sm transition-all"
                >
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-eco-pulse shrink-0" />
                  <span>
                    {r.department_code} · {r.room_number}
                  </span>
                  <span className="tabular-nums font-bold text-rose-700">
                    {formatNumber(val, viewMode === 'daily' ? 1 : 0)} kWh ({pct}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Department-wise Interactive Heatmap Matrix */}
      {groupedByDept.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No rooms match selected filters"
          description="Try clearing the department or floor filter to view all campus rooms."
        />
      ) : (
        <div className="space-y-4">
          {groupedByDept.map((dept) => {
            const deptRatio = dept.baselineKwh > 0 ? dept.totalKwh / dept.baselineKwh : 1;
            const deptPct = Math.round(deptRatio * 100);
            return (
              <div
                key={dept.code}
                className="rounded-2xl border border-[#E3E8E5] bg-[#FAFBFB] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center justify-center rounded-lg bg-[#1B4332] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {dept.code}
                    </span>
                    <h4 className="text-sm font-bold text-[#12211B]">{dept.name}</h4>
                    <Badge tone="slate">{dept.rooms.length} rooms</Badge>
                    {dept.highCount > 0 && (
                      <Badge tone="rose" dot>
                        {dept.highCount} high usage
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[#61736B]">
                      {viewMode === 'daily' ? 'Daily' : 'Monthly'} total:
                    </span>
                    <span className="font-bold tabular-nums text-[#12211B]">
                      {formatNumber(dept.totalKwh, viewMode === 'daily' ? 1 : 0)} kWh
                    </span>
                    <span className="text-[11px] font-semibold tabular-nums text-[#4B5D55]">
                      ({deptPct}% of baseline)
                    </span>
                  </div>
                </div>

                {/* Responsive grid of room heatmap tiles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {dept.rooms.map((room) => {
                    const value = viewMode === 'daily' ? room.daily_kwh : room.monthly_kwh;
                    const baseline =
                      viewMode === 'daily' ? room.daily_baseline_kwh : room.monthly_baseline_kwh;
                    const ratio = viewMode === 'daily' ? room.daily_ratio : room.monthly_ratio;
                    const pct = Math.round(ratio * 100);
                    const lvl = getIntensityLevel(ratio);
                    const tileStyle = isDark ? lvl.darkStyle : lvl.lightStyle;

                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setSelectedRoomId(room.id)}
                        style={tileStyle}
                        className="group text-left rounded-2xl border p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold tracking-tight truncate">
                              {room.room_number}
                            </p>
                            <p className="text-[10.5px] opacity-80 truncate">
                              Floor {room.floor} · {room.room_type}
                            </p>
                          </div>
                          {ratio >= 1.25 ? (
                            <span
                              className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-eco-pulse shrink-0 mt-0.5"
                              title="Critical consumption spike"
                            />
                          ) : (
                            <span className="text-[10.5px] font-bold tabular-nums opacity-85 shrink-0">
                              {pct}%
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 flex items-baseline gap-1">
                          <span className="text-xl font-extrabold tabular-nums">
                            {formatNumber(value, viewMode === 'daily' ? 1 : 0)}
                          </span>
                          <span className="text-[10.5px] font-semibold opacity-75">
                            kWh/{viewMode === 'daily' ? 'day' : 'mo'}
                          </span>
                        </div>
                        <p className="text-[10px] opacity-75 tabular-nums mt-0.5">
                          Baseline: {formatNumber(baseline, viewMode === 'daily' ? 1 : 0)} kWh · {pct}%
                        </p>

                        {/* Fan / Light / Device ON-OFF indicators */}
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          <DevicePill
                            icon={Fan}
                            label="Fans"
                            active={room.devices.fans.state === 'ON'}
                            countText={`${room.devices.fans.on}/${room.devices.fans.total}`}
                            isDark={isDark}
                          />
                          <DevicePill
                            icon={Lightbulb}
                            label="Lights"
                            active={room.devices.lights.state === 'ON'}
                            countText={`${room.devices.lights.on}/${room.devices.lights.total}`}
                            isDark={isDark}
                          />
                          <DevicePill
                            icon={Monitor}
                            label={room.devices.other.label}
                            active={room.devices.other.state === 'ON'}
                            countText={`${room.devices.other.on}/${room.devices.other.total}`}
                            isDark={isDark}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily / Monthly Comparison BarChart */}
      {comparisonData.length > 0 && (
        <div className="rounded-2xl border border-[#E3E8E5] bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#12211B]">
                {viewMode === 'daily' ? 'Daily' : 'Monthly'} Room Comparison (Actual vs Previous vs Baseline)
              </h4>
              <p className="text-xs text-[#61736B]">
                Simulated comparison showing up to 10 rooms matching current filters
              </p>
            </div>
            <Badge tone="amber">Simulated</Badge>
          </div>
          <div className="w-full h-[265px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} barGap={3} accessibilityLayer>
                <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#4B5D55', fontSize: 10 }}
                  axisLine={{ stroke: '#E3E8E5' }}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#61736B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="baseline" name="Baseline (kWh)" fill="#CBD8D1" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar
                  dataKey="previous"
                  name={viewMode === 'daily' ? 'Prev Day (kWh)' : 'Prev Month (kWh)'}
                  fill="#74C69D"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                />
                <Bar
                  dataKey="actual"
                  name={viewMode === 'daily' ? 'Selected Day (kWh)' : 'This Month (kWh)'}
                  fill="#D97706"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                >
                  {comparisonData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        entry.ratio >= 1.25
                          ? '#DC2626'
                          : entry.ratio >= 1.12
                          ? '#EA580C'
                          : '#2D6A4F'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Room Detail Modal */}
      <Modal
        open={Boolean(selectedRoom)}
        onClose={() => setSelectedRoomId(null)}
        title={selectedRoom ? `${selectedRoom.department_code} · ${selectedRoom.room_number} — ${selectedRoom.room_name}` : ''}
        subtitle={
          selectedRoom
            ? `Floor ${selectedRoom.floor} · ${selectedRoom.room_type} · Snapshot: ${dateFilter} (Simulated sensor data)`
            : ''
        }
        size="lg"
      >
        {selectedRoom && (
          <div className="space-y-5">
            {/* Meta badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone={getIntensityLevel(viewMode === 'daily' ? selectedRoom.daily_ratio : selectedRoom.monthly_ratio).badgeTone} dot>
                {getIntensityLevel(viewMode === 'daily' ? selectedRoom.daily_ratio : selectedRoom.monthly_ratio).label}
              </Badge>
              <Badge tone="amber">Simulated Telemetry</Badge>
              <span className="inline-flex items-center gap-1 text-[#54675F] ml-auto">
                <Users className="w-3.5 h-3.5" /> {selectedRoom.occupancy}
              </span>
              <span className="inline-flex items-center gap-1 text-[#54675F]">
                <Clock className="w-3.5 h-3.5" /> Peak: {selectedRoom.peak_hour}
              </span>
            </div>

            {selectedRoom.alert_message && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{selectedRoom.alert_message}</span>
              </div>
            )}

            {/* Fan, Light & Device ON/OFF State Cards */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-[#54675F] mb-2.5">
                Live Relay States (Fan, Light &amp; Devices)
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { key: 'fans', label: 'Fans', icon: Fan, data: selectedRoom.devices.fans },
                  { key: 'lights', label: 'Lights', icon: Lightbulb, data: selectedRoom.devices.lights },
                  { key: 'other', label: selectedRoom.devices.other.label, icon: Monitor, data: selectedRoom.devices.other },
                ].map((item) => {
                  const Icon = item.icon;
                  const isOn = item.data.state === 'ON';
                  return (
                    <div
                      key={item.key}
                      className={cn(
                        'rounded-xl border p-3.5 flex flex-col gap-2',
                        isOn
                          ? 'bg-[#EEF9F0]/70 border-[#B7E4C7]'
                          : 'bg-[#F8FAF9] border-[#E3E8E5]'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#12211B] min-w-0">
                          <Icon className={cn('w-4 h-4 shrink-0', isOn ? 'text-[#2D6A4F]' : 'text-[#73857D]')} />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <Badge tone={isOn ? 'emerald' : 'slate'}>{item.data.state}</Badge>
                      </div>
                      <p className="text-lg font-extrabold tabular-nums text-[#12211B]">
                        {item.data.on} <span className="text-xs font-semibold text-[#61736B]">/ {item.data.total} active</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Daily vs Monthly Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  title: 'Daily Consumption',
                  actual: selectedRoom.daily_kwh,
                  baseline: selectedRoom.daily_baseline_kwh,
                  prev: selectedRoom.daily_prev_kwh,
                  unit: 'kWh',
                },
                {
                  title: 'Monthly Consumption',
                  actual: selectedRoom.monthly_kwh,
                  baseline: selectedRoom.monthly_baseline_kwh,
                  prev: selectedRoom.monthly_prev_kwh,
                  unit: 'kWh',
                },
              ].map((stat) => {
                const deltaPct = stat.prev > 0 ? ((stat.actual - stat.prev) / stat.prev) * 100 : 0;
                const up = deltaPct > 0;
                return (
                  <div key={stat.title} className="rounded-xl border border-[#E3E8E5] bg-[#F8FAF9] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#4B5D55]">{stat.title}</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums',
                          up ? 'text-rose-700' : 'text-emerald-700'
                        )}
                      >
                        {up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                        {up ? '+' : ''}
                        {deltaPct.toFixed(1)}% vs prev
                      </span>
                    </div>
                    <p className="text-2xl font-extrabold tabular-nums text-[#12211B] flex items-baseline gap-1">
                      <Zap className="w-4 h-4 text-amber-600 self-center" />
                      {formatNumber(stat.actual, 1)} <span className="text-xs font-semibold text-[#61736B]">{stat.unit}</span>
                    </p>
                    <p className="text-[11px] text-[#61736B] tabular-nums">
                      Baseline: {formatNumber(stat.baseline, 1)} {stat.unit} · Previous: {formatNumber(stat.prev, 1)} {stat.unit}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Dual Mini Charts: Daily & Monthly Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#E3E8E5] bg-white p-3">
                <p className="text-xs font-bold text-[#12211B] mb-2">Daily Comparison (kWh)</p>
                <div className="w-full h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={modalComparisonChart} accessibilityLayer>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                      <XAxis dataKey="period" tick={{ fill: '#4B5D55', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#61736B', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 10, fontSize: 11 }} />
                      <Bar dataKey="baseline" name="Baseline" fill="#CBD8D1" radius={[4, 4, 0, 0]} maxBarSize={32} />
                      <Bar dataKey="actual" name="Actual" fill="#2D6A4F" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-[#E3E8E5] bg-white p-3">
                <p className="text-xs font-bold text-[#12211B] mb-2">Monthly Comparison (kWh)</p>
                <div className="w-full h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={modalMonthlyChart} accessibilityLayer>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                      <XAxis dataKey="period" tick={{ fill: '#4B5D55', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#61736B', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 10, fontSize: 11 }} />
                      <Bar dataKey="baseline" name="Baseline" fill="#CBD8D1" radius={[4, 4, 0, 0]} maxBarSize={32} />
                      <Bar dataKey="actual" name="Actual" fill="#D97706" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-[#73857D] flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EDF1EF]">
              <span>Last updated: {selectedRoom.last_updated}</span>
              <span>Simulated sensor data — ready for live relay API integration</span>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
