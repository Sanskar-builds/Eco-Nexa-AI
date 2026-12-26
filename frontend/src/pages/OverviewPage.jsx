import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  Droplets,
  Recycle,
  Award,
  AlertTriangle,
  Activity,
  ArrowRight,
  Sparkles,
  Calendar,
  FlaskConical,
  Building2,
  Trash2,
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
import { useCampus } from '../context/CampusContext.jsx';
import { formatNumber, formatDateTime } from '../lib/format.js';
import { SUB_ROLES } from '../lib/roles.js';
import {
  DATE_PRESETS,
  getSimulatedDashboardData,
} from '../data/adminDashboardData.js';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard } from '../components/ui/ChartCard.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { SpotlightHero } from '../components/effects/SpotlightHero.jsx';
import { ShimmerButton } from '../components/effects/ShimmerButton.jsx';

export function OverviewPage() {
  const { overview, liveEvents } = useCampus();

  // Date filter state
  const [datePreset, setDatePreset] = useState('month');
  const [customFrom, setCustomFrom] = useState('2026-12-01');
  const [customTo, setCustomTo] = useState('2026-12-27');

  const sim = useMemo(
    () => getSimulatedDashboardData(datePreset, customFrom, customTo),
    [datePreset, customFrom, customTo]
  );

  // Merge any real-time Socket.IO events ahead of simulated activities
  const combinedActivities = useMemo(() => {
    const liveMapped = liveEvents.slice(0, 3).map((ev) => ({
      id: `live-${ev.id}`,
      actor: 'Live IoT Sensor',
      role: ev.type,
      action: `${ev.title} — ${ev.detail}`,
      time: formatDateTime(ev.at).split(',')[1]?.trim() || 'Just now',
      tone: ev.tone === 'danger' ? 'rose' : 'emerald',
      isLive: true,
    }));
    return [...liveMapped, ...sim.activities].slice(0, 6);
  }, [liveEvents, sim.activities]);

  const deptChartData = useMemo(
    () =>
      sim.departments.map((d) => ({
        code: d.code,
        electricity: d.electricity,
        waterScaled: Math.round(d.water / 10),
        waste: d.waste,
      })),
    [sim.departments]
  );

  const activityToneDot = {
    forest: 'bg-[#1B4332]',
    emerald: 'bg-[#52B788]',
    amber: 'bg-amber-500',
    sky: 'bg-sky-500',
    rose: 'bg-rose-500',
  };

  return (
    <div className="space-y-6">
      {/* Main Admin Spotlight Hero */}
      <SpotlightHero className="p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC]/15 border border-[#B7E4C7]/30 text-[#D8F3DC] text-[11px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Eco-Nexa AI · Main Admin Dashboard
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-300/20 border border-amber-200/35 text-amber-100 text-[11px] font-semibold">
                <FlaskConical className="w-3 h-3" />
                Simulated Demo Data
              </span>
            </div>
            <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-white leading-tight">
              Campus sustainability at a single glance.
            </h2>
            <p className="text-sm text-[#D8F3DC]/80 mt-2 leading-relaxed">
              Track electricity, water, wet &amp; dry waste, overall sustainability score, department usage, alerts, and admin activity across all blocks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/ai">
              <ShimmerButton>
                <Sparkles className="w-4 h-4" />
                Open AI Insights
              </ShimmerButton>
            </Link>
            <Link
              to="/impact"
              className="inline-flex items-center gap-2 rounded-xl border border-[#B7E4C7]/35 bg-white/10 hover:bg-white/18 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Impact Calculator
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </SpotlightHero>

      {/* Date Filters Toolbar + Simulated Data Label */}
      <Card padding="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332] mr-1">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              Date Range
            </span>
            <div
              className="inline-flex flex-wrap p-1 rounded-xl bg-[#F2F5F3] border border-[#E3E8E5] gap-1"
              role="group"
              aria-label="Dashboard date range filter"
            >
              {DATE_PRESETS.map((p) => {
                const active = datePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setDatePreset(p.id)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#1B4332] text-white shadow-xs'
                        : 'text-[#4B5D55] hover:text-[#1B4332] hover:bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {datePreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-2 pl-1">
                <label className="sr-only" htmlFor="filter-from">From date</label>
                <input
                  id="filter-from"
                  type="date"
                  value={customFrom}
                  max={customTo}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="rounded-xl border border-[#D4DDD8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25 focus:border-[#2D6A4F]"
                />
                <span className="text-xs text-[#61736B] font-medium">to</span>
                <label className="sr-only" htmlFor="filter-to">To date</label>
                <input
                  id="filter-to"
                  type="date"
                  value={customTo}
                  min={customFrom}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="rounded-xl border border-[#D4DDD8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25 focus:border-[#2D6A4F]"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#54675F] font-medium">{sim.periodLabel}</span>
            <Badge tone="amber" className="!font-bold">
              <FlaskConical className="w-3 h-3" />
              Simulated Data
            </Badge>
          </div>
        </div>
      </Card>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Electricity Consumption"
          value={formatNumber(sim.kpis.electricityKwh)}
          unit="kWh"
          icon={Zap}
          tone="amber"
          sublabel={sim.kpis.electricitySub}
          badge={sim.kpis.electricityDelta}
          badgeTone="success"
        />
        <StatCard
          label="Total Water Consumption"
          value={formatNumber(sim.kpis.waterLiters)}
          unit="L"
          icon={Droplets}
          tone="sky"
          sublabel={sim.kpis.waterSub}
          badge={sim.kpis.waterDelta}
          badgeTone={sim.kpis.waterDelta.startsWith('+') ? 'warning' : 'success'}
        />
        <StatCard
          label="Total Waste Generated"
          value={formatNumber(sim.kpis.wasteKg, 1)}
          unit="kg"
          icon={Trash2}
          tone="emerald"
          sublabel={sim.kpis.wasteSub}
          badge={sim.kpis.wasteDelta}
          badgeTone="success"
        />
        <StatCard
          label="Overall Sustainability Score"
          value={formatNumber(sim.kpis.sustainabilityScore, 1)}
          unit="/ 100"
          icon={Award}
          tone="violet"
          sublabel={`${sim.kpis.scoreDelta} vs previous period`}
          badge={sim.kpis.scoreLabel}
          badgeTone="success"
        />
      </div>

      {/* Department Admin Workspaces (under Main Admin) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#12211B]">Department Admin Workspaces</h3>
            <p className="text-xs text-[#61736B]">
              Sub-admins under Main Admin — click any card to open its workspace
            </p>
          </div>
          <Link
            to="/login"
            className="text-xs font-semibold text-[#1B4332] hover:text-[#2D6A4F] inline-flex items-center gap-1"
          >
            Switch Role <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SUB_ROLES.map((role) => {
            const Icon = role.icon;
            const alertCount =
              role.id === 'electricity_admin'
                ? overview?.electricity?.unusual_alerts_count || 1
                : role.id === 'water_admin'
                ? overview?.water?.leakage_alerts_count || 1
                : 0;
            const statText =
              role.id === 'electricity_admin'
                ? `${formatNumber(sim.kpis.electricityKwh)} kWh`
                : role.id === 'water_admin'
                ? `${formatNumber(sim.kpis.waterLiters)} L`
                : `${formatNumber(sim.kpis.wasteKg, 1)} kg`;
            return (
              <Link
                key={role.id}
                to={role.defaultRoute}
                className="group bg-white rounded-2xl border border-[#E3E8E5] p-4 shadow-[0_1px_2px_rgba(27,67,50,0.04)] hover:border-[#2D6A4F] hover:shadow-[0_6px_18px_rgba(27,67,50,0.08)] transition-all flex items-start justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${role.accentBg}`}>
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-[#12211B] truncate">{role.label}</p>
                    <p className="text-xs text-[#61736B] tabular-nums">{statText} · {sim.periodLabel.split('·')[0].trim()}</p>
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
                  <ArrowRight className="w-3.5 h-3.5 text-[#73857D] group-hover:text-[#1B4332] group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Charts Row 1: Electricity Consumption + Water Consumption */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Electricity Consumption Chart"
          subtitle="Actual usage vs baseline target (kWh · simulated)"
          icon={Zap}
          iconTone="amber"
          height={265}
          action={
            <Link to="/electricity" className="text-xs font-semibold text-[#1B4332] hover:underline inline-flex items-center gap-1">
              Full log <ArrowRight className="w-3 h-3" />
            </Link>
          }
        >
          <AreaChart data={sim.electricitySeries}>
            <defs>
              <linearGradient id="elecFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#D97706" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#D97706" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#4B5D55', fontSize: 11.5 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }}
              formatter={(v, name) => [`${formatNumber(v)} kWh`, name]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="baseline" name="Baseline" stroke="#94A3B8" strokeDasharray="5 4" fill="none" strokeWidth={2} />
            <Area type="monotone" dataKey="kwh" name="Actual kWh" stroke="#D97706" strokeWidth={2.5} fill="url(#elecFill)" />
          </AreaChart>
        </ChartCard>

        <ChartCard
          title="Water Consumption Chart"
          subtitle="Consumed vs wasted water volume (L · simulated)"
          icon={Droplets}
          iconTone="sky"
          height={265}
          action={
            <Link to="/water" className="text-xs font-semibold text-[#1B4332] hover:underline inline-flex items-center gap-1">
              Tanks <ArrowRight className="w-3 h-3" />
            </Link>
          }
        >
          <AreaChart data={sim.waterSeries}>
            <defs>
              <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#4B5D55', fontSize: 11.5 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }}
              formatter={(v, name) => [`${formatNumber(v)} L`, name]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="consumed" name="Consumed (L)" stroke="#0284C7" strokeWidth={2.5} fill="url(#waterFill)" />
            <Area type="monotone" dataKey="wasted" name="Wasted (L)" stroke="#E11D48" strokeWidth={2} fill="rgba(225,29,72,0.1)" />
          </AreaChart>
        </ChartCard>
      </div>

      {/* Charts Row 2: Wet & Dry Waste Chart + Department-wise Resource Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Wet & Dry Waste Chart"
          subtitle="Wet, dry & recyclable waste streams (kg · simulated)"
          icon={Recycle}
          iconTone="emerald"
          height={270}
          action={
            <Link to="/waste" className="text-xs font-semibold text-[#1B4332] hover:underline inline-flex items-center gap-1">
              Manage <ArrowRight className="w-3 h-3" />
            </Link>
          }
        >
          <BarChart data={sim.wasteSeries} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#4B5D55', fontSize: 11.5 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }}
              formatter={(v, name) => [`${formatNumber(v, 1)} kg`, name]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="wet" name="Wet Waste (kg)" fill="#1B4332" radius={[5, 5, 0, 0]} maxBarSize={28} />
            <Bar dataKey="dry" name="Dry Waste (kg)" fill="#73857D" radius={[5, 5, 0, 0]} maxBarSize={28} />
            <Bar dataKey="recyclable" name="Recyclable (kg)" fill="#52B788" radius={[5, 5, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ChartCard>

        <ChartCard
          title="Department-wise Resource Usage"
          subtitle="Electricity (kWh) vs Water (×10 L scaled · simulated)"
          icon={Building2}
          iconTone="emerald"
          height={270}
          action={
            <Link to="/leaderboard" className="text-xs font-semibold text-[#1B4332] hover:underline inline-flex items-center gap-1">
              Rankings <ArrowRight className="w-3 h-3" />
            </Link>
          }
        >
          <BarChart data={deptChartData} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
            <XAxis dataKey="code" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
            <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }}
              formatter={(v, name) =>
                name === 'Water (×10 L)'
                  ? [`${formatNumber(v * 10)} L`, 'Water']
                  : [`${formatNumber(v)} kWh`, 'Electricity']
              }
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="electricity" name="Electricity (kWh)" fill="#2D6A4F" radius={[6, 6, 0, 0]} maxBarSize={36} />
            <Bar dataKey="waterScaled" name="Water (×10 L)" fill="#74C69D" radius={[6, 6, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ChartCard>
      </div>

      {/* Department-wise Summary Table */}
      <DataTable
        title="Department-wise Breakdown"
        subtitle="Comparative resource footprint and sustainability score (simulated)"
        icon={Building2}
        iconTone="emerald"
        rows={sim.departments}
        keyField="code"
        columns={[
          {
            key: 'code',
            header: 'Department',
            render: (d) => (
              <div>
                <p className="font-bold text-[#12211B]">{d.code}</p>
                <p className="text-[11.5px] text-[#61736B]">{d.name}</p>
              </div>
            ),
          },
          {
            key: 'electricity',
            header: 'Electricity',
            align: 'right',
            cellClassName: 'font-semibold tabular-nums text-amber-800',
            render: (d) => `${formatNumber(d.electricity)} kWh`,
          },
          {
            key: 'water',
            header: 'Water',
            align: 'right',
            cellClassName: 'font-semibold tabular-nums text-sky-800',
            render: (d) => `${formatNumber(d.water)} L`,
          },
          {
            key: 'waste',
            header: 'Waste',
            align: 'right',
            cellClassName: 'font-semibold tabular-nums text-[#1B4332]',
            render: (d) => `${formatNumber(d.waste, 1)} kg`,
          },
          {
            key: 'score',
            header: 'Sustainability Score',
            align: 'right',
            render: (d) => (
              <div className="inline-flex items-center gap-2 justify-end">
                <div className="hidden sm:block w-20 h-2 rounded-full bg-[#EDF1EF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2D6A4F]"
                    style={{ width: `${d.score}%` }}
                  />
                </div>
                <Badge tone={d.score >= 90 ? 'emerald' : d.score >= 82 ? 'sky' : 'amber'}>
                  {d.score}/100
                </Badge>
              </div>
            ),
          },
        ]}
      />

      {/* Bottom Row: Recent Alerts + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Recent Alerts"
            subtitle="Priority spikes, water leaks & bin warnings"
            icon={AlertTriangle}
            iconTone="rose"
            action={
              <Link to="/actions" className="text-xs font-semibold text-[#1B4332] hover:underline">
                View actions
              </Link>
            }
          />
          <div className="space-y-3">
            {sim.alerts.map((alert) => (
              <Link
                key={alert.id}
                to={alert.to}
                className={`block rounded-xl border p-3.5 transition-colors ${
                  alert.severity === 'high'
                    ? 'bg-rose-50/70 border-rose-200/80 hover:bg-rose-50'
                    : 'bg-amber-50/70 border-amber-200/80 hover:bg-amber-50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="text-[13px] font-bold text-[#12211B]">{alert.title}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone={alert.severity === 'high' ? 'rose' : 'amber'} dot className="capitalize">
                      {alert.severity}
                    </Badge>
                    <span className="text-[11px] text-[#61736B]">{alert.time}</span>
                  </div>
                </div>
                <p className="text-xs text-[#4B5D55] leading-relaxed">{alert.detail}</p>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent Activities"
            subtitle="Latest admin logs & live Socket.IO events"
            icon={Activity}
            iconTone="emerald"
            action={<Badge tone="slate">Feed</Badge>}
          />
          <ol className="relative border-l-2 border-[#D8F3DC] ml-2 space-y-4 pl-5">
            {combinedActivities.map((act) => (
              <li key={act.id} className="relative">
                <span
                  className={`absolute -left-[25px] top-1.5 w-3 h-3 rounded-full ring-4 ring-white ${
                    activityToneDot[act.tone] || activityToneDot.forest
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#12211B]">{act.actor}</span>
                    <span className="text-[11px] text-[#61736B]">· {act.role}</span>
                    {act.isLive && (
                      <Badge tone="emerald" className="!py-0 !px-1.5 !text-[10px]">
                        Live
                      </Badge>
                    )}
                  </div>
                  <span className="text-[11px] text-[#73857D] tabular-nums">{act.time}</span>
                </div>
                <p className="text-xs text-[#4B5D55] mt-0.5 leading-snug">{act.action}</p>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
