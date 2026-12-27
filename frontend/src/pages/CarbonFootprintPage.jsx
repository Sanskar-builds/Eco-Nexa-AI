import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Cloud,
  Zap,
  Recycle,
  Droplets,
  Trees,
  Car,
  Building2,
  TrendingDown,
  FlaskConical,
  BookOpen,
  ArrowRight,
  RefreshCw,
  ServerOff,
  Lightbulb,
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
  ResponsiveContainer,
} from 'recharts';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { formatNumber } from '../lib/format.js';
import {
  ASSUMPTION_ROWS,
  estimateCarbonMetrics,
  buildMonthlyCarbonTrend,
  buildReductionOpportunities,
} from '../lib/carbonFactors.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard } from '../components/ui/ChartCard.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../components/ui/SeriesFilterBar.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { LoadingState, EmptyState, secondaryBtnClass } from '../components/ui/EmptyState.jsx';

function EstimatePill({ label = 'ESTIMATE' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800 whitespace-nowrap">
      <FlaskConical className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function CarbonFootprintPage() {
  const { departments, refreshTick } = useCampus();
  const { isDark } = useTheme();
  const [selectedMonthlyCarbon, setSelectedMonthlyCarbon] = useState('electricity');
  const [selectedDeptCarbon, setSelectedDeptCarbon] = useState('electricityCo2');

  const [electricity, setElectricity] = useState([]);
  const [water, setWater] = useState([]);
  const [waste, setWaste] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([api.getElectricity(), api.getWater(), api.getWaste()])
      .then(([eRes, wRes, wsRes]) => {
        setElectricity(eRes.data || []);
        setWater(wRes.data || []);
        setWaste(wsRes.data || []);
      })
      .catch((err) => setError(err.message || 'Unable to load backend resource readings.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshTick]);

  // Aggregate live backend inputs
  const totals = useMemo(() => {
    const electricityKwh = electricity.reduce((s, r) => s + Number(r.kwh_used || 0), 0);
    const waterLiters = water.reduce((s, r) => s + Number(r.liters_consumed || 0), 0);
    const wetKg = waste.reduce((s, r) => s + Number(r.wet_waste_kg || 0), 0);
    const dryKg = waste.reduce((s, r) => s + Number(r.dry_waste_kg || 0), 0);
    const recyclableKg = waste.reduce((s, r) => s + Number(r.recyclable_kg || 0), 0);
    return { electricityKwh, waterLiters, wetKg, dryKg, recyclableKg };
  }, [electricity, water, waste]);

  const metrics = useMemo(() => estimateCarbonMetrics(totals), [totals]);

  // Department-wise estimated CO2e comparison
  const deptComparison = useMemo(() => {
    const map = new Map();
    const ensure = (id, code) => {
      if (!map.has(code)) {
        map.set(code, { code, kwh: 0, waterL: 0, wetKg: 0, dryKg: 0, recKg: 0 });
      }
      return map.get(code);
    };
    departments.forEach((d) => ensure(d.id, d.code));
    electricity.forEach((r) => {
      const e = ensure(r.department_id, r.department_code || `Dept-${r.department_id}`);
      e.kwh += Number(r.kwh_used || 0);
    });
    water.forEach((r) => {
      const e = ensure(r.department_id, r.department_code || `Dept-${r.department_id}`);
      e.waterL += Number(r.liters_consumed || 0);
    });
    waste.forEach((r) => {
      const e = ensure(r.department_id, r.department_code || `Dept-${r.department_id}`);
      e.wetKg += Number(r.wet_waste_kg || 0);
      e.dryKg += Number(r.dry_waste_kg || 0);
      e.recKg += Number(r.recyclable_kg || 0);
    });

    return Array.from(map.values()).map((d) => {
      const m = estimateCarbonMetrics({
        electricityKwh: d.kwh,
        waterLiters: d.waterL,
        wetKg: d.wetKg,
        dryKg: d.dryKg,
        recyclableKg: d.recKg,
      });
      return {
        dept: d.code,
        electricityCo2: m.elecCo2,
        wasteCo2: m.wasteGrossCo2,
        offsetCo2: m.recyclingOffset,
        netCo2: m.netCo2,
      };
    });
  }, [departments, electricity, water, waste]);

  const monthlyTrend = useMemo(
    () => buildMonthlyCarbonTrend(metrics.netCo2, metrics.elecCo2, metrics.wasteGrossCo2),
    [metrics]
  );

  const opportunities = useMemo(() => buildReductionOpportunities(metrics), [metrics]);
  const totalPotentialReductionKg = useMemo(
    () => opportunities.reduce((s, o) => s + o.estCo2ReductionKg, 0),
    [opportunities]
  );

  if (loading && electricity.length === 0 && waste.length === 0) {
    return <LoadingState label="Calculating estimated carbon footprint from backend readings..." />;
  }

  return (
    <div className="space-y-6 min-w-0 max-w-full overflow-x-clip">
      {/* Honest Estimate Disclaimer Banner */}
      <div className="rounded-2xl border border-amber-300 bg-amber-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-amber-950">
          <EstimatePill label="ALL CO₂ VALUES ARE ESTIMATES" />
          <span className="font-medium">
            Inputs come from live backend readings (<code className="font-mono">/electricity</code>, <code className="font-mono">/water</code>, <code className="font-mono">/waste</code>). Calculated CO₂e &amp; potential reductions are <strong>estimates only</strong> — not verified environmental impact.
          </span>
        </div>
        <button type="button" onClick={loadAll} className={secondaryBtnClass}>
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Refresh Inputs
        </button>
      </div>

      {error && (
        <Card>
          <EmptyState
            icon={ServerOff}
            title="Could not load backend readings"
            description={error}
            action={
              <button type="button" onClick={loadAll} className={secondaryBtnClass}>
                Retry
              </button>
            }
          />
        </Card>
      )}

      {/* KPI Strip: Estimated Footprint + Electricity + Waste + Water */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Est. Net Carbon Footprint"
          value={formatNumber(metrics.netTonnes, 2)}
          unit="t CO₂e"
          icon={Cloud}
          tone="emerald"
          sublabel={`${formatNumber(metrics.netCo2, 1)} kg CO₂e (after recycling credit)`}
          badge="Estimate"
          badgeTone="warning"
          loading={loading}
        />
        <StatCard
          label="Est. Electricity Impact"
          value={formatNumber(metrics.elecCo2, 1)}
          unit="kg CO₂e"
          icon={Zap}
          tone="amber"
          sublabel={`${formatNumber(totals.electricityKwh)} kWh × 0.82`}
          badge="Estimate"
          badgeTone="warning"
          loading={loading}
        />
        <StatCard
          label="Est. Waste Impact (Gross)"
          value={formatNumber(metrics.wasteGrossCo2, 1)}
          unit="kg CO₂e"
          icon={Recycle}
          tone="rose"
          sublabel={`Offset credit: −${formatNumber(metrics.recyclingOffset, 1)} kg CO₂e`}
          badge="Estimate"
          badgeTone="warning"
          loading={loading}
        />
        <StatCard
          label="Est. Water Pumping Impact"
          value={formatNumber(metrics.waterCo2, 1)}
          unit="kg CO₂e"
          icon={Droplets}
          tone="sky"
          sublabel={`${formatNumber(totals.waterLiters)} L × 0.344/kL`}
          badge="Estimate"
          badgeTone="warning"
          loading={loading}
        />
      </div>

      {/* Environmental Impact Equivalent Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="!bg-[#0B1720] !border-[#1B2933] text-[#F4F7FA] space-y-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00E5FF]">
              <Trees className="w-4 h-4" aria-hidden="true" /> Trees Needed to Offset
            </span>
            <span className="text-[9.5px] font-bold bg-amber-400/15 border border-amber-300/35 text-[#FFB547] rounded-full px-2 py-0.5">
              EST
            </span>
          </div>
          <p className="text-3xl font-extrabold tabular-nums text-[#F4F7FA]">
            {formatNumber(metrics.treesYearly, 1)}
          </p>
          <p className="text-[11px] text-[#82929E]">
            Mature trees/year equiv. (@ 21 kg CO₂/tree/yr)
          </p>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#94A3B8]">
              <Car className="w-4 h-4 text-sky-600" aria-hidden="true" /> Driving Distance Equiv.
            </span>
            <EstimatePill label="EST" />
          </div>
          <p className="text-3xl font-extrabold tabular-nums text-[#F8FAFC]">
            {formatNumber(metrics.carKm)} <span className="text-sm font-medium text-[#94A3B8]">km</span>
          </p>
          <p className="text-[11px] text-[#94A3B8]">
            Approx. petrol car emissions (@ 0.192 kg CO₂e/km)
          </p>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#94A3B8]">
              <TrendingDown className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" /> Est. Potential Reduction
            </span>
            <EstimatePill label="UNVERIFIED" />
          </div>
          <p className="text-3xl font-extrabold tabular-nums text-[#7C3AED]">
            −{formatNumber(totalPotentialReductionKg, 1)}{' '}
            <span className="text-sm font-medium text-[#94A3B8]">kg</span>
          </p>
          <p className="text-[11px] text-[#94A3B8]">
            Combined potential — not measured or verified savings
          </p>
        </Card>
      </div>

      {/* Historical Trends & Monthly Comparison Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <ChartCard
          title="Historical Carbon Footprint Trend (Est.)"
          subtitle="Prior 5 months are simulated baselines anchored to current estimate (kg CO₂e)"
          icon={Cloud}
          iconTone="emerald"
          height={275}
          loading={loading}
          action={<EstimatePill label="EST + SIM TREND" />}
        >
          <AreaChart data={monthlyTrend} accessibilityLayer margin={{ top: 14, right: 12, left: -8, bottom: 4 }}>
            <defs>
              <linearGradient id="co2TotalGrad3D" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00E5FF" stopOpacity={0.42} />
                <stop offset="55%" stopColor="#00B8D4" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#05090D" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="co2StrokeGrad3D" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#00B8D4" />
                <stop offset="50%" stopColor="#00E5FF" />
                <stop offset="100%" stopColor="#20D6A0" />
              </linearGradient>
              <filter id="co2DepthGlow" x="-20%" y="-20%" width="140%" height="160%">
                <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#00E5FF" floodOpacity="0.38" />
              </filter>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 229, 255, 0.09)" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
            <YAxis tick={{ fill: '#82929E', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ stroke: 'rgba(0, 229, 255, 0.45)', strokeWidth: 1, strokeDasharray: '4 4' }}
              contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.4)', fontSize: 12 }}
              formatter={(v, name) => [`${formatNumber(v, 1)} kg CO₂e (est.)`, name]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area
              type="monotone"
              dataKey="total"
              name="Est. Total CO₂e"
              stroke="url(#co2StrokeGrad3D)"
              strokeWidth={3}
              fill="url(#co2TotalGrad3D)"
              style={{ filter: 'url(#co2DepthGlow)' }}
              dot={{ r: 4, fill: '#0B1720', stroke: '#00E5FF', strokeWidth: 2 }}
              activeDot={{ r: 6.5, fill: '#00E5FF', stroke: '#F4F7FA', strokeWidth: 2 }}
              animationDuration={750}
            />
            <Area
              type="monotone"
              dataKey="target"
              name="Target (−15% Est.)"
              stroke="#20D6A0"
              strokeWidth={1.8}
              strokeDasharray="6 4"
              fill="none"
              dot={false}
              animationDuration={850}
            />
          </AreaChart>
        </ChartCard>

        <ChartCard
          title="Monthly Electricity vs Waste CO₂e Comparison"
          subtitle="Estimated source breakdown across months (kg CO₂e)"
          icon={TrendingDown}
          iconTone="amber"
          height={275}
          loading={loading}
          action={<EstimatePill label="ESTIMATE" />}
          footer={
            <SeriesFilterBar
              items={[
                { id: 'electricity', label: 'Green · Electricity CO₂e', color: '#20D6A0' },
                { id: 'waste', label: 'Yellow · Waste CO₂e', color: '#FFB547' },
              ]}
              selectedId={selectedMonthlyCarbon}
              onSelect={(id) => setSelectedMonthlyCarbon(resolveSingleSelection(id, ['electricity', 'waste']))}
              ariaLabel="Select monthly carbon source"
            />
          }
        >
          <BarChart data={monthlyTrend} barGap={4} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
            <YAxis tick={{ fill: '#82929E', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
              contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
              formatter={(v, name) => [`${formatNumber(v, 1)} kg CO₂e (est.)`, name]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {selectedMonthlyCarbon === 'electricity' && (
              <Bar dataKey="electricity" name="Electricity CO₂e (est.)" fill="#20D6A0" radius={[6, 6, 0, 0]} maxBarSize={38} />
            )}
            {selectedMonthlyCarbon === 'waste' && (
              <Bar dataKey="waste" name="Waste CO₂e (est.)" fill="#FFB547" radius={[6, 6, 0, 0]} maxBarSize={38} />
            )}
          </BarChart>
        </ChartCard>
      </div>

      {/* Department Comparisons Chart */}
      <ChartCard
        title="Department-wise Estimated Carbon Comparison"
        subtitle="Calculated from live backend department totals using documented emission factors"
        icon={Building2}
        iconTone="emerald"
        height={280}
        loading={loading}
        isEmpty={deptComparison.length === 0}
        emptyTitle="No department data"
        emptyDescription="Add resource readings to compare estimated department footprints."
        action={<EstimatePill label="ESTIMATE" />}
        footer={
          <SeriesFilterBar
            items={[
              { id: 'electricityCo2', label: 'Green · Electricity CO₂e', color: '#20D6A0' },
              { id: 'wasteCo2', label: 'Yellow · Waste CO₂e', color: '#FFB547' },
              { id: 'netCo2', label: 'Pink · Net Footprint', color: '#F472B6' },
            ]}
            selectedId={selectedDeptCarbon}
            onSelect={(id) => setSelectedDeptCarbon(resolveSingleSelection(id, ['electricityCo2', 'wasteCo2', 'netCo2']))}
            ariaLabel="Select department carbon series"
          />
        }
      >
        <BarChart data={deptComparison} barGap={6} accessibilityLayer>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
          <XAxis dataKey="dept" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
          <YAxis tick={{ fill: '#82929E', fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
            contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
            formatter={(v, name) => [`${formatNumber(v, 1)} kg CO₂e (est.)`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {selectedDeptCarbon === 'electricityCo2' && (
            <Bar dataKey="electricityCo2" name="Electricity CO₂e (est.)" fill="#20D6A0" radius={[6, 6, 0, 0]} maxBarSize={42} />
          )}
          {selectedDeptCarbon === 'wasteCo2' && (
            <Bar dataKey="wasteCo2" name="Waste CO₂e (est.)" fill="#FFB547" radius={[6, 6, 0, 0]} maxBarSize={42} />
          )}
          {selectedDeptCarbon === 'netCo2' && (
            <Bar dataKey="netCo2" name="Net Footprint (est.)" fill="#F472B6" radius={[6, 6, 0, 0]} maxBarSize={42} />
          )}
        </BarChart>
      </ChartCard>

      {/* Potential Reduction Opportunities */}
      <Card className="space-y-4">
        <CardHeader
          title="Potential Reduction Opportunities"
          subtitle="Estimated future upside only — verify through measured audits under Impact Calculator"
          icon={Lightbulb}
          iconTone="emerald"
          action={
            <Link
              to="/impact"
              className="text-xs font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
            >
              Simulate &amp; Verify <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {opportunities.map((opp) => (
            <div
              key={opp.id}
              className="rounded-2xl border border-[#29293E] bg-[#151525] p-4 flex flex-col justify-between gap-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <Badge tone={opp.stream === 'Electricity' ? 'amber' : 'emerald'}>
                      {opp.stream}
                    </Badge>
                    <EstimatePill label="EST. POTENTIAL" />
                  </div>
                  <h4 className="text-sm font-bold text-[#F8FAFC]">{opp.title}</h4>
                </div>
                <span className="text-lg font-extrabold tabular-nums text-[#7C3AED] shrink-0">
                  −{formatNumber(opp.estCo2ReductionKg, 1)} kg
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{opp.action}</p>
              <p className="text-[10.5px] text-[#94A3B8]">
                Basis: {opp.potentialPct} (not verified reduction)
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Documented Calculation Assumptions Table */}
      <Card>
        <CardHeader
          title="Documented Calculation Assumptions & Emission Factors"
          subtitle="All estimates above use the transparent factors below"
          icon={BookOpen}
          iconTone="slate"
          action={<EstimatePill label="ASSUMPTIONS" />}
        />
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#1B1B30] border-y border-[#29293E] text-left text-[10.5px] font-bold uppercase tracking-wider text-[#94A3B8]">
                <th className="py-2.5 px-3">Source</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Emission Factor</th>
                <th className="py-2.5 px-3">Basis / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25253A]">
              {ASSUMPTION_ROWS.map((row) => (
                <tr key={row.source}>
                  <td className="py-2.5 px-3 font-bold text-[#F8FAFC]">{row.source}</td>
                  <td className="py-2.5 px-3">
                    <Badge tone="slate">{row.category}</Badge>
                  </td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#7C3AED] whitespace-nowrap">
                    {row.factor}
                  </td>
                  <td className="py-2.5 px-3 text-[#94A3B8]">{row.basis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
