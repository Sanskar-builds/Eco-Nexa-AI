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
  ShieldCheck,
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
import { GlassDateReelField } from '../liquid-glass.jsx';
import { Room3DCard, AnimatedKwhValue } from './Room3DCard.jsx';
import { cn } from '../../lib/utils.js';

function getRoomEnergyTheme(ratio) {
  if (ratio >= 1.25) {
    return {
      borderColor: 'rgba(251, 113, 133, 0.56)',
      barGradient: 'linear-gradient(90deg, #9F1239, #E11D48, #FB7185)',
      accentText: '#FDA4AF',
      dotClass: 'bg-rose-400 elec-alert-dot',
      glow: '0 0 12px rgba(251, 113, 133, 0.34)',
      statusLabel: 'Critical',
    };
  }
  if (ratio >= 1.12) {
    return {
      borderColor: 'rgba(249, 115, 22, 0.48)',
      barGradient: 'linear-gradient(90deg, #9A3412, #F97316, #FDBA74)',
      accentText: '#FDBA74',
      dotClass: 'bg-orange-400',
      glow: '0 0 10px rgba(249, 115, 22, 0.28)',
      statusLabel: 'High',
    };
  }
  if (ratio >= 0.95) {
    return {
      borderColor: 'rgba(231, 191, 121, 0.44)',
      barGradient: 'linear-gradient(90deg, #A16207, #D4AF37, #F2DFA8)',
      accentText: '#F2DFA8',
      dotClass: 'bg-amber-300',
      glow: '0 0 10px rgba(212, 175, 55, 0.24)',
      statusLabel: 'Elevated',
    };
  }
  return {
    borderColor: 'rgba(32, 214, 160, 0.36)',
    barGradient: 'linear-gradient(90deg, #047857, #10B981, #5EEAD4)',
    accentText: '#5CF2C4',
    dotClass: 'bg-emerald-400',
    glow: '0 0 10px rgba(32, 214, 160, 0.24)',
    statusLabel: 'Normal',
  };
}

function FanCountRow({ fans }) {
  const total = Number(fans?.total ?? 0);
  const on = Math.max(0, Math.min(total, Number(fans?.on ?? 0)));
  const off = Math.max(0, total - on);
  return (
    <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
      <span className="elec-fan-badge--on inline-flex items-center gap-1 rounded-lg px-2 py-0.5 tabular-nums">
        <Fan className="w-3 h-3 shrink-0" aria-hidden="true" />
        Fans ON: {on}
      </span>
      <span className="elec-fan-badge--off inline-flex items-center gap-1 rounded-lg px-2 py-0.5 tabular-nums">
        Fans OFF: {off}
      </span>
    </div>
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
            className="inline-flex rounded-xl border border-[#34344A] bg-[#0B0B14] p-0.5"
            role="group"
            aria-label="Consumption comparison mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-bold transition-colors',
                viewMode === 'daily'
                  ? 'bg-[#7C3AED] text-white shadow-sm'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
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
                  ? 'bg-[#7C3AED] text-white shadow-sm'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              )}
            >
              Monthly
            </button>
          </div>
        </div>
      </div>

      {/* Filters Row: Department, Floor, Date */}
      <div className="rounded-2xl border border-[#29293E] bg-[#151525] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" aria-hidden="true" />
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Heatmap department filter"
              className="rounded-xl border border-[#34344A] bg-white px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC]"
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
            <Layers className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" aria-hidden="true" />
            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              aria-label="Heatmap floor filter"
              className="rounded-xl border border-[#34344A] bg-white px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC]"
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
            <Calendar className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" aria-hidden="true" />
            <select
              value={HEATMAP_DATE_PRESETS.some((p) => p.value === dateFilter) ? dateFilter : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setDateFilter(e.target.value);
              }}
              aria-label="Heatmap date preset"
              className="rounded-xl border border-[#34344A] bg-white px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC]"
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
            <div className="w-[185px]">
              <GlassDateReelField
                label="Snapshot date"
                mode="date"
                align="right"
                value={dateFilter}
                onChange={(val) => {
                  if (val) setDateFilter(val);
                }}
                presets={[
                  { label: 'Today', value: '2026-12-27', variant: 'orange' },
                  { label: 'Yesterday', value: '2026-12-26', variant: 'liquid' },
                  { label: 'Exam Peak', value: '2026-12-20', variant: 'purple' },
                ]}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetFilters}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#34344A] bg-white hover:bg-[#211A35] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-colors shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Color Intensity Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[#94A3B8]">Intensity (% of Baseline):</span>
          {INTENSITY_LEVELS.map((lvl) => (
            <span key={lvl.id} className="inline-flex items-center gap-1.5 text-[#94A3B8]">
              <span
                className="w-3 h-3 rounded border border-black/10 shrink-0"
                style={{ backgroundColor: lvl.swatchDark }}
              />
              {lvl.label}
            </span>
          ))}
        </div>
        <span className="text-[#94A3B8]">
          {selectedDateMeta ? selectedDateMeta.note : `Simulated snapshot for ${dateFilter}`}
        </span>
      </div>

      {/* Floating 3D High-Consumption Rooms Alert Strip */}
      {highRooms.length > 0 && (
        <div
          className="relative overflow-hidden rounded-2xl border p-4 space-y-3 backdrop-blur-xl"
          style={{
            background:
              'linear-gradient(135deg, rgba(64, 12, 26, 0.72), rgba(20, 11, 20, 0.88))',
            borderColor: 'rgba(251, 113, 133, 0.42)',
            boxShadow:
              '0 14px 30px rgba(0, 0, 0, 0.48), 0 0 22px rgba(251, 113, 133, 0.12), inset 0 1px 0 rgba(254, 205, 211, 0.16)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-rose-100">
              <span className="w-2 h-2 rounded-full bg-rose-400 elec-alert-dot shrink-0" aria-hidden="true" />
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-300" aria-hidden="true" />
              High-Consumption Hotspots ({highRooms.length})
            </span>
            <span className="text-[11px] text-rose-200/80">
              Click any floating alert to inspect room consumption &amp; fan counts
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {highRooms.map((r) => {
              const ratio = viewMode === 'daily' ? r.daily_ratio : r.monthly_ratio;
              const pct = Math.round(ratio * 100);
              const val = viewMode === 'daily' ? r.daily_kwh : r.monthly_kwh;
              const isCritical = ratio >= 1.25;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRoomId(r.id)}
                  className={cn(
                    'elec-hotspot-badge inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#FAF7F0] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/70',
                    isCritical && 'elec-hotspot-badge--critical'
                  )}
                >
                  <span className="w-2 h-2 rounded-full bg-rose-400 elec-alert-dot shrink-0" aria-hidden="true" />
                  <span>
                    {r.department_code} · {r.room_number}
                  </span>
                  <span className="tabular-nums font-extrabold text-rose-200">
                    {formatNumber(val, viewMode === 'daily' ? 1 : 0)} kWh
                  </span>
                  <span className="rounded-md bg-rose-500/25 border border-rose-300/35 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-rose-100">
                    {pct}%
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
                className="rounded-2xl border border-[#29293E] bg-[#151525] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center justify-center rounded-lg bg-[#7C3AED] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {dept.code}
                    </span>
                    <h4 className="text-sm font-bold text-[#F8FAFC]">{dept.name}</h4>
                    <Badge tone="slate">{dept.rooms.length} rooms</Badge>
                    {dept.highCount > 0 && (
                      <Badge tone="rose" dot>
                        {dept.highCount} high usage
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[#94A3B8]">
                      {viewMode === 'daily' ? 'Daily' : 'Monthly'} total:
                    </span>
                    <span className="font-bold tabular-nums text-[#F8FAFC]">
                      {formatNumber(dept.totalKwh, viewMode === 'daily' ? 1 : 0)} kWh
                    </span>
                    <span className="text-[11px] font-semibold tabular-nums text-[#94A3B8]">
                      ({deptPct}% of baseline)
                    </span>
                  </div>
                </div>

                {/* Responsive 3D stage grid of room heatmap glass panels */}
                <div className="elec-3d-stage grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {dept.rooms.map((room) => {
                    const value = viewMode === 'daily' ? room.daily_kwh : room.monthly_kwh;
                    const baseline =
                      viewMode === 'daily' ? room.daily_baseline_kwh : room.monthly_baseline_kwh;
                    const ratio = viewMode === 'daily' ? room.daily_ratio : room.monthly_ratio;
                    const pct = Math.round(ratio * 100);
                    const energyTheme = getRoomEnergyTheme(ratio);
                    const fillWidth = Math.max(8, Math.min(100, (ratio / 1.4) * 100));

                    return (
                      <Room3DCard
                        key={room.id}
                        as="button"
                        type="button"
                        selected={selectedRoomId === room.id}
                        onClick={() => setSelectedRoomId(room.id)}
                        style={{ borderColor: energyTheme.borderColor }}
                        className="group text-left rounded-2xl border p-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold tracking-tight text-[#FAF7F0] truncate">
                              {room.room_number}
                            </p>
                            <p className="text-[10.5px] text-[#9EA6B2] truncate mt-0.5">
                              Floor {room.floor} · {room.room_type}
                            </p>
                          </div>
                          <span
                            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/45 px-2 py-0.5 text-[10px] font-bold tabular-nums shrink-0"
                            style={{ color: energyTheme.accentText }}
                          >
                            <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', energyTheme.dotClass)} aria-hidden="true" />
                            {pct}%
                          </span>
                        </div>

                        <div className="mt-3 flex items-baseline gap-1">
                          <AnimatedKwhValue
                            value={value}
                            decimals={viewMode === 'daily' ? 1 : 0}
                            className="text-[22px] font-extrabold tracking-tight text-white leading-none"
                          />
                          <span className="text-[10.5px] font-semibold text-[#C8CCD4]">
                            kWh/{viewMode === 'daily' ? 'day' : 'mo'}
                          </span>
                        </div>

                        {/* 3D Luminous Energy-Flow Consumption Bar */}
                        <div className="elec-energy-bar-track h-1.5 w-full mt-2.5">
                          <div
                            className="elec-energy-bar-fill"
                            style={{
                              width: `${fillWidth}%`,
                              background: energyTheme.barGradient,
                              boxShadow: energyTheme.glow,
                            }}
                          />
                        </div>

                        <p className="text-[10px] text-[#9BA3AE] tabular-nums mt-1.5 flex items-center justify-between gap-2">
                          <span>Baseline: {formatNumber(baseline, viewMode === 'daily' ? 1 : 0)} kWh</span>
                          <span style={{ color: energyTheme.accentText }} className="font-semibold">
                            {energyTheme.statusLabel}
                          </span>
                        </p>

                        {/* Dimensional glass Fan ON / OFF counts */}
                        <FanCountRow fans={room.devices?.fans} />
                      </Room3DCard>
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
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#F8FAFC]">
                {viewMode === 'daily' ? 'Daily' : 'Monthly'} Room Comparison (Actual vs Previous vs Baseline)
              </h4>
              <p className="text-xs text-[#94A3B8]">
                Simulated comparison showing up to 10 rooms matching current filters
              </p>
            </div>
            <Badge tone="amber">Simulated</Badge>
          </div>
          <div className="w-full h-[265px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} barGap={3} accessibilityLayer>
                <CartesianGrid strokeDasharray="3 3" stroke="#29293E" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  axisLine={{ stroke: '#29293E' }}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
                  contentStyle={{ borderRadius: 12, border: '1px solid #1B2933', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="baseline" name="Baseline (kWh)" fill="#47475D" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar
                  dataKey="previous"
                  name={viewMode === 'daily' ? 'Prev Day (kWh)' : 'Prev Month (kWh)'}
                  fill="#8B5CF6"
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
                          : '#7C3AED'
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
              <span className="inline-flex items-center gap-1 text-[#94A3B8] ml-auto">
                <Users className="w-3.5 h-3.5" /> {selectedRoom.occupancy}
              </span>
              <span className="inline-flex items-center gap-1 text-[#94A3B8]">
                <Clock className="w-3.5 h-3.5" /> Peak: {selectedRoom.peak_hour}
              </span>
            </div>

            {selectedRoom.alert_message && (
              <div className="rounded-xl border border-rose-400/45 bg-rose-950/60 p-3 text-xs text-rose-100 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                <span>{selectedRoom.alert_message}</span>
              </div>
            )}

            {/* Read-only Fan Monitoring Counts (No manual controls) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                  Room Fan Monitoring Summary
                </h5>
                <Badge tone="amber">Simulated Monitoring Data</Badge>
              </div>
              {(() => {
                const total = Number(selectedRoom.devices?.fans?.total ?? 0);
                const on = Math.max(0, Math.min(total, Number(selectedRoom.devices?.fans?.on ?? 0)));
                const off = Math.max(0, total - on);
                return (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-center">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#20D6A0]">Fans ON</p>
                      <p className="text-2xl font-extrabold tabular-nums text-[#F4F7FA] mt-1">{on}</p>
                    </div>
                    <div className="rounded-xl border border-[#1B2933] bg-black/30 p-3.5 text-center">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#82929E]">Fans OFF</p>
                      <p className="text-2xl font-extrabold tabular-nums text-[#F4F7FA] mt-1">{off}</p>
                    </div>
                    <div className="rounded-xl border border-[#1B2933] bg-black/30 p-3.5 text-center">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#82929E]">Total Fans</p>
                      <p className="text-2xl font-extrabold tabular-nums text-[#F4F7FA] mt-1">{total}</p>
                    </div>
                  </div>
                );
              })()}
              <p className="text-[10.5px] text-[#82929E] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#20D6A0] shrink-0" aria-hidden="true" />
                <span>Read-only equipment monitoring — manual ON/OFF controls are disabled.</span>
              </p>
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
                  <div key={stat.title} className="rounded-xl border border-[#29293E] bg-[#151525] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#94A3B8]">{stat.title}</span>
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
                    <p className="text-2xl font-extrabold tabular-nums text-[#F8FAFC] flex items-baseline gap-1">
                      <Zap className="w-4 h-4 text-amber-600 self-center" />
                      {formatNumber(stat.actual, 1)} <span className="text-xs font-semibold text-[#94A3B8]">{stat.unit}</span>
                    </p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums">
                      Baseline: {formatNumber(stat.baseline, 1)} {stat.unit} · Previous: {formatNumber(stat.prev, 1)} {stat.unit}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Dual Mini Charts: Daily & Monthly Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
                <p className="text-xs font-bold text-[#F8FAFC] mb-2">Daily Comparison (kWh)</p>
                <div className="w-full h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={modalComparisonChart} accessibilityLayer>
                      <CartesianGrid strokeDasharray="3 3" stroke="#29293E" vertical={false} />
                      <XAxis dataKey="period" tick={{ fill: '#94A3B8', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 10, fontSize: 11 }} />
                      <Bar dataKey="baseline" name="Baseline" fill="#47475D" radius={[4, 4, 0, 0]} maxBarSize={32} />
                      <Bar dataKey="actual" name="Actual" fill="#7C3AED" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
                <p className="text-xs font-bold text-[#F8FAFC] mb-2">Monthly Comparison (kWh)</p>
                <div className="w-full h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={modalMonthlyChart} accessibilityLayer>
                      <CartesianGrid strokeDasharray="3 3" stroke="#29293E" vertical={false} />
                      <XAxis dataKey="period" tick={{ fill: '#94A3B8', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 10, fontSize: 11 }} />
                      <Bar dataKey="baseline" name="Baseline" fill="#47475D" radius={[4, 4, 0, 0]} maxBarSize={32} />
                      <Bar dataKey="actual" name="Actual" fill="#D97706" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-[#94A3B8] flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#25253A]">
              <span>Last updated: {selectedRoom.last_updated}</span>
              <span>Simulated sensor data — ready for live relay API integration</span>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
