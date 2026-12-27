import { useEffect, useState, useMemo } from 'react';
import {
  Calculator,
  Trees,
  CloudOff,
  IndianRupee,
  CheckCircle2,
  Save,
  Zap,
  Droplets,
  FlaskConical,
  ShieldCheck,
  ArrowRight,
  SlidersHorizontal,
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
import { formatNumber, formatINR } from '../lib/format.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard } from '../components/ui/ChartCard.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../components/ui/SeriesFilterBar.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { DataSourceSwitch } from '../components/DataSourceSwitch.jsx';
import { DepartmentEmptyState } from '../components/DepartmentEmptyState.jsx';
import {
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

const IMPROVEMENT_PRESETS = [
  { id: 'led', label: 'LED Retrofit', elecPct: 12, waterPct: 0, note: 'Replace fluorescent tubes with high-efficiency LEDs' },
  { id: 'sensors', label: 'Motion Sensors', elecPct: 8, waterPct: 0, note: 'Auto-off lights & fans in empty classrooms' },
  { id: 'sleep', label: 'Lab PC Auto-Sleep', elecPct: 10, waterPct: 0, note: 'Enforce 15-min idle sleep across computer labs' },
  { id: 'aerators', label: 'Low-Flow Aerators', elecPct: 0, waterPct: 15, note: 'Install aerator nozzles on washroom taps' },
  { id: 'leaks', label: 'Valve & Leak Fix', elecPct: 0, waterPct: 12, note: 'Repair dripping risers & Tank-A1 float valve' },
  { id: 'greywater', label: 'Greywater Reuse', elecPct: 0, waterPct: 18, note: 'Reuse treated sink water for campus gardens' },
];

export function ImpactPage() {
  const {
    departments,
    isDepartmentMode,
    departmentDashboard,
    departmentLoading,
    refreshTick,
    pushToast,
    triggerRefresh,
  } = useCampus();
  const [records, setRecords] = useState([]);
  const [totals, setTotals] = useState({
    estimated_kwh_saved: 0,
    verified_kwh_saved: 0,
    estimated_water_saved_liters: 0,
    verified_water_saved_liters: 0,
    estimated_cost_savings_inr: 0,
    co2_reduced_kg: 0,
  });
  const [calcSource, setCalcSource] = useState('backend');

  // Simulator inputs
  const [sim, setSim] = useState({
    scenario_name: 'Block A Energy & Water Upgrade',
    department_id: '1',
    proposed_notes: 'LED Retrofit + Motion Sensors + Low-Flow Aerators',
    baseline_kwh: 2500,
    proposed_electricity_reduction_pct: 20,
    baseline_water_liters: 10000,
    proposed_water_reduction_pct: 15,
  });
  const [selectedPresets, setSelectedPresets] = useState(['led', 'sensors', 'aerators']);
  const [preview, setPreview] = useState(null);
  const [projectionMode, setProjectionMode] = useState('monthly');
  const [selectedBeforeAfter, setSelectedBeforeAfter] = useState('Before');
  const [selectedEstVerified, setSelectedEstVerified] = useState('Estimated Potential');
  const [saving, setSaving] = useState(false);

  async function loadLiveBaseline() {
    try {
      const res = await api.overview();
      const ov = res.data;
      if (ov) {
        setSim((prev) => ({
          ...prev,
          baseline_kwh: Math.round(ov.electricity?.total_kwh || prev.baseline_kwh),
          baseline_water_liters: Math.round(ov.water?.total_liters_consumed || prev.baseline_water_liters),
        }));
        pushToast('Live Baseline Loaded', 'Populated simulator with current campus electricity & water usage.', 'success');
      }
    } catch (err) {
      pushToast('Load Failed', err.message, 'danger');
    }
  }

  // Verify modal (records actual measured & verified savings via PATCH /api/impact/:id/verify)
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyForm, setVerifyForm] = useState({
    verified_kwh_saved: '',
    verified_water_saved_liters: '',
  });
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (isDepartmentMode) {
      if (departmentDashboard?.hasData) {
        setRecords(departmentDashboard.impact?.records || []);
        const t = departmentDashboard.impact?.totals;
        setTotals({
          estimated_kwh_saved: t?.total_kwh_saved || 0,
          verified_kwh_saved: t?.total_kwh_saved || 0,
          estimated_water_saved_liters: t?.total_water_saved_liters || 0,
          verified_water_saved_liters: t?.total_water_saved_liters || 0,
          estimated_cost_savings_inr: t?.estimated_cost_savings_inr || 0,
          co2_reduced_kg: t?.total_co2_saved_kg || 0,
        });
      } else {
        setRecords([]);
        setTotals({
          estimated_kwh_saved: 0,
          verified_kwh_saved: 0,
          estimated_water_saved_liters: 0,
          verified_water_saved_liters: 0,
          estimated_cost_savings_inr: 0,
          co2_reduced_kg: 0,
        });
      }
      return;
    }

    api
      .getImpact()
      .then((res) => {
        setRecords(res.records || []);
        if (res.totals) setTotals(res.totals);
      })
      .catch((err) => pushToast('Load Failed', err.message, 'danger'));
  }, [refreshTick, isDepartmentMode, departmentDashboard]);

  // Debounced call to backend calculation endpoint (POST /api/impact/calculate)
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      api
        .calculateImpact({
          baseline_kwh: Number(sim.baseline_kwh) || 0,
          proposed_electricity_reduction_pct: Number(sim.proposed_electricity_reduction_pct) || 0,
          baseline_water_liters: Number(sim.baseline_water_liters) || 0,
          proposed_water_reduction_pct: Number(sim.proposed_water_reduction_pct) || 0,
        })
        .then((res) => {
          if (!active) return;
          setPreview(res.data);
          setCalcSource('backend');
        })
        .catch(() => {
          if (active) setCalcSource('offline');
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    sim.baseline_kwh,
    sim.proposed_electricity_reduction_pct,
    sim.baseline_water_liters,
    sim.proposed_water_reduction_pct,
  ]);

  function togglePreset(preset) {
    const nextIds = selectedPresets.includes(preset.id)
      ? selectedPresets.filter((id) => id !== preset.id)
      : [...selectedPresets, preset.id];
    setSelectedPresets(nextIds);

    const activePresets = IMPROVEMENT_PRESETS.filter((p) => nextIds.includes(p.id));
    const elecSum = Math.min(70, activePresets.reduce((s, p) => s + p.elecPct, 0));
    const waterSum = Math.min(70, activePresets.reduce((s, p) => s + p.waterPct, 0));
    const notes = activePresets.map((p) => p.label).join(' + ');

    setSim((prev) => ({
      ...prev,
      proposed_electricity_reduction_pct: elecSum,
      proposed_water_reduction_pct: waterSum,
      proposed_notes: notes || prev.proposed_notes,
    }));
  }

  async function handleSaveScenario(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.saveImpact({
        department_id: Number(sim.department_id),
        scenario_name: sim.scenario_name.trim() || 'Campus Efficiency Scenario',
        baseline_kwh: Number(sim.baseline_kwh),
        proposed_electricity_reduction_pct: Number(sim.proposed_electricity_reduction_pct),
        baseline_water_liters: Number(sim.baseline_water_liters),
        proposed_water_reduction_pct: Number(sim.proposed_water_reduction_pct),
      });
      pushToast(
        'Estimated Scenario Saved',
        'Saved as "Estimated" — verify later with actual meter readings.',
        'success'
      );
      triggerRefresh();
    } catch (err) {
      pushToast('Save Failed', err.message, 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    if (!verifyTarget) return;
    setVerifying(true);
    try {
      await api.verifyImpact(verifyTarget.id, {
        verified_kwh_saved: Number(verifyForm.verified_kwh_saved),
        verified_water_saved_liters: Number(verifyForm.verified_water_saved_liters),
      });
      pushToast(
        'Measured Savings Verified',
        `Updated actual verified impact for "${verifyTarget.scenario_name}".`,
        'success'
      );
      setVerifyTarget(null);
      triggerRefresh();
    } catch (err) {
      pushToast('Verification Failed', err.message, 'danger');
    } finally {
      setVerifying(false);
    }
  }

  // Before vs After projection numbers (returned directly from backend calculation preview)
  const beforeAfterElec = useMemo(() => {
    const before = Number(preview?.baseline_kwh ?? sim.baseline_kwh ?? 0);
    const saved = Number(preview?.estimated_kwh_saved ?? 0);
    return { before, after: Math.max(0, +(before - saved).toFixed(1)), saved };
  }, [preview, sim.baseline_kwh]);

  const beforeAfterWater = useMemo(() => {
    const before = Number(preview?.baseline_water_liters ?? sim.baseline_water_liters ?? 0);
    const saved = Number(preview?.estimated_water_saved_liters ?? 0);
    return { before, after: Math.max(0, +(before - saved).toFixed(1)), saved };
  }, [preview, sim.baseline_water_liters]);

  const beforeAfterChart = [
    { metric: 'Electricity (kWh)', Before: beforeAfterElec.before, After: beforeAfterElec.after },
    { metric: 'Water (÷10 L)', Before: Math.round(beforeAfterWater.before / 10), After: Math.round(beforeAfterWater.after / 10) },
  ];

  const estVsVerifiedChart = [
    {
      metric: 'Electricity (kWh)',
      'Estimated Potential': Math.round(totals.estimated_kwh_saved),
      'Measured & Verified': Math.round(totals.verified_kwh_saved),
    },
    {
      metric: 'Water (÷10 L)',
      'Estimated Potential': Math.round(totals.estimated_water_saved_liters / 10),
      'Measured & Verified': Math.round(totals.verified_water_saved_liters / 10),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Honest Distinction Banner */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-amber-950">
              Important: Estimated Potential Savings ≠ Actual Verified Savings
            </p>
            <p className="text-[11.5px] text-amber-900/80 mt-0.5">
              Simulator outputs are <strong>estimated projections only</strong>. Only projects confirmed via meter audits appear under <strong>Measured &amp; Verified</strong>.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DataSourceSwitch />
          <Badge tone={calcSource === 'backend' ? 'emerald' : 'amber'} dot>
            {calcSource === 'backend' ? 'Backend API Calculator' : 'API Offline'}
          </Badge>
        </div>
      </div>

      {isDepartmentMode && !departmentLoading && !departmentDashboard?.hasData ? (
        <DepartmentEmptyState section="Impact Calculator" />
      ) : (
        <>

      {/* Clear Two-Track Summary: Estimated Potential vs Measured & Verified */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Track 1: Estimated Potential */}
        <Card className="border-dashed !border-amber-300 bg-amber-50/25">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <FlaskConical className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">Estimated Potential Savings</h2>
                <p className="text-[11px] text-[#94A3B8]">Projected across all saved scenarios (NOT actual)</p>
              </div>
            </div>
            <Badge tone="amber">Estimated</Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white border border-amber-200/70 p-3">
              <p className="text-[10.5px] font-semibold text-[#94A3B8]">Electricity</p>
              <p className="text-lg font-extrabold tabular-nums text-amber-800 mt-0.5">
                {formatNumber(totals.estimated_kwh_saved)}
              </p>
              <p className="text-[10.5px] text-[#94A3B8]">kWh est.</p>
            </div>
            <div className="rounded-xl bg-white border border-amber-200/70 p-3">
              <p className="text-[10.5px] font-semibold text-[#94A3B8]">Water</p>
              <p className="text-lg font-extrabold tabular-nums text-sky-800 mt-0.5">
                {formatNumber(totals.estimated_water_saved_liters)}
              </p>
              <p className="text-[10.5px] text-[#94A3B8]">L est.</p>
            </div>
            <div className="rounded-xl bg-white border border-amber-200/70 p-3">
              <p className="text-[10.5px] font-semibold text-[#94A3B8]">Cost Saved</p>
              <p className="text-lg font-extrabold tabular-nums text-[#F8FAFC] mt-0.5">
                {formatINR(totals.estimated_cost_savings_inr)}
              </p>
              <p className="text-[10.5px] text-[#94A3B8]">INR est.</p>
            </div>
            <div className="rounded-xl bg-white border border-amber-200/70 p-3">
              <p className="text-[10.5px] font-semibold text-[#94A3B8]">CO₂ Avoided</p>
              <p className="text-lg font-extrabold tabular-nums text-violet-800 mt-0.5">
                {formatNumber(totals.co2_reduced_kg, 1)}
              </p>
              <p className="text-[10.5px] text-[#94A3B8]">kg est.</p>
            </div>
          </div>
        </Card>

        {/* Track 2: Measured & Verified */}
        <Card className="!border-[#A78BFA] bg-[#211A35]/45">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">Measured &amp; Verified Savings</h2>
                <p className="text-[11px] text-[#94A3B8]">Actual savings confirmed by meter audit</p>
              </div>
            </div>
            <Badge tone="emerald" dot>Verified</Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-white border border-[#2E1F4D] p-3">
              <p className="text-[10.5px] font-semibold text-[#94A3B8]">Verified kWh</p>
              <p className="text-lg font-extrabold tabular-nums text-[#7C3AED] mt-0.5">
                {formatNumber(totals.verified_kwh_saved)}
              </p>
              <p className="text-[10.5px] text-[#94A3B8]">measured</p>
            </div>
            <div className="rounded-xl bg-white border border-[#2E1F4D] p-3">
              <p className="text-[10.5px] font-semibold text-[#94A3B8]">Verified Water</p>
              <p className="text-lg font-extrabold tabular-nums text-sky-700 mt-0.5">
                {formatNumber(totals.verified_water_saved_liters)}
              </p>
              <p className="text-[10.5px] text-[#94A3B8]">L measured</p>
            </div>
            <div className="rounded-xl bg-white border border-[#2E1F4D] p-3 col-span-2 sm:col-span-1">
              <p className="text-[10.5px] font-semibold text-[#94A3B8]">Verified Count</p>
              <p className="text-lg font-extrabold tabular-nums text-[#7C3AED] mt-0.5">
                {records.filter((r) => r.status === 'verified').length}
                <span className="text-xs font-medium text-[#94A3B8]"> / {records.length}</span>
              </p>
              <p className="text-[10.5px] text-[#94A3B8]">scenarios</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Proposed Improvements Calculator + Live Estimated Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Proposed Improvements Simulator"
            subtitle="Choose improvement presets or customize baseline & target reduction inputs"
            icon={SlidersHorizontal}
            iconTone="emerald"
            action={
              <button
                type="button"
                onClick={loadLiveBaseline}
                className="rounded-lg border border-[#A78BFA] bg-[#211A35] hover:bg-[#2E1F4D] px-2.5 py-1 text-[11px] font-bold text-[#7C3AED] transition-colors"
              >
                Use Live Campus Data
              </button>
            }
          />
          {/* Preset Improvement Chips */}
          <div className="mb-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] mb-2">
              Quick Improvement Presets
            </p>
            <div className="flex flex-wrap gap-2">
              {IMPROVEMENT_PRESETS.map((p) => {
                const active = selectedPresets.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => togglePreset(p)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED] shadow-xs'
                        : 'bg-[#151525] text-[#E2E8F0] border-[#34344A] hover:border-[#7C3AED] hover:bg-[#211A35]'
                    }`}
                  >
                    {p.label}
                    <span className={`ml-1.5 text-[10px] ${active ? 'text-[#C4B5FD]' : 'text-[#94A3B8]'}`}>
                      {p.elecPct > 0 ? `-${p.elecPct}% kWh` : `-${p.waterPct}% L`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSaveScenario} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Scenario Name" required>
                <input
                  type="text"
                  placeholder="e.g. Solar Corridor Lights + Sensors"
                  value={sim.scenario_name}
                  onChange={(e) => setSim({ ...sim, scenario_name: e.target.value })}
                  className={inputClass}
                  required
                />
              </FormField>
              <FormField label="Department">
                <select
                  value={sim.department_id}
                  onChange={(e) => setSim({ ...sim, department_id: e.target.value })}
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
            </div>

            <FormField label="Proposed Improvement Notes">
              <input
                type="text"
                placeholder="Describe proposed equipment or policy changes..."
                value={sim.proposed_notes}
                onChange={(e) => setSim({ ...sim, proposed_notes: e.target.value })}
                className={inputClass}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-amber-50/50 border border-amber-200/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 inline-flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" /> Electricity Target
                  </span>
                  <span className="text-sm font-extrabold text-amber-700 tabular-nums">
                    -{sim.proposed_electricity_reduction_pct}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="70"
                  value={sim.proposed_electricity_reduction_pct}
                  onChange={(e) =>
                    setSim({ ...sim, proposed_electricity_reduction_pct: Number(e.target.value) })
                  }
                  aria-label="Proposed electricity reduction percentage"
                  className="w-full accent-amber-600"
                />
                <FormField label="Baseline (kWh / month)">
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={sim.baseline_kwh}
                    onChange={(e) => setSim({ ...sim, baseline_kwh: e.target.value })}
                    className={inputClass}
                  />
                </FormField>
              </div>

              <div className="rounded-xl bg-sky-50/50 border border-sky-200/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-900 inline-flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5" /> Water Target
                  </span>
                  <span className="text-sm font-extrabold text-sky-700 tabular-nums">
                    -{sim.proposed_water_reduction_pct}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="70"
                  value={sim.proposed_water_reduction_pct}
                  onChange={(e) =>
                    setSim({ ...sim, proposed_water_reduction_pct: Number(e.target.value) })
                  }
                  aria-label="Proposed water reduction percentage"
                  className="w-full accent-sky-600"
                />
                <FormField label="Baseline (Litres / month)">
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={sim.baseline_water_liters}
                    onChange={(e) => setSim({ ...sim, baseline_water_liters: e.target.value })}
                    className={inputClass}
                  />
                </FormField>
              </div>
            </div>

            <button type="submit" disabled={saving} className={primaryBtnClass}>
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save as Estimated Scenario'}
            </button>
          </form>
        </Card>

        {/* Subtle Premium Dark Asymmetric Summary Panel */}
        <Card className="xl:col-span-2 !bg-[#0B1720] !border-[#1B2933] text-[#F4F7FA] flex flex-col justify-between shadow-[0_14px_38px_rgba(0,0,0,0.45)]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-300/20 border border-amber-200/35 text-amber-100 text-[10.5px] font-bold uppercase tracking-wide">
                <FlaskConical className="w-3 h-3" />
                Estimated Potential
              </span>
              <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[10.5px] font-bold">
                <button
                  type="button"
                  onClick={() => setProjectionMode('monthly')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    projectionMode === 'monthly' ? 'bg-white text-[#7C3AED]' : 'text-emerald-100'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setProjectionMode('annual')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    projectionMode === 'annual' ? 'bg-white text-[#7C3AED]' : 'text-emerald-100'
                  }`}
                >
                  Annual (12x)
                </button>
              </div>
            </div>
            <h3 className="text-lg font-bold text-white mb-4">
              {projectionMode === 'annual' ? 'Projected Annual Results' : 'Projected Results Summary'}
            </h3>

            <div className="space-y-3">
              <div className="rounded-xl bg-white/[0.1] border border-white/[0.14] p-4 flex items-center justify-between">
                <span className="text-xs text-[#2E1F4D]/85 inline-flex items-center gap-1.5">
                  <IndianRupee className="w-4 h-4" /> Est. Cost Savings
                </span>
                <span className="text-2xl font-extrabold text-[#2E1F4D] tabular-nums">
                  {formatINR(
                    projectionMode === 'annual'
                      ? preview?.annual_cost_savings_inr ?? (preview?.estimated_cost_savings_inr || 0) * 12
                      : preview?.estimated_cost_savings_inr || 0
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.08] border border-white/[0.12] p-3">
                  <p className="text-[10.5px] text-[#2E1F4D]/75">Est. Energy Saved</p>
                  <p className="text-lg font-bold tabular-nums mt-0.5">
                    {formatNumber(
                      projectionMode === 'annual'
                        ? preview?.annual_kwh_saved ?? (preview?.estimated_kwh_saved || 0) * 12
                        : preview?.estimated_kwh_saved || 0
                    )} kWh
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.08] border border-white/[0.12] p-3">
                  <p className="text-[10.5px] text-[#2E1F4D]/75">Est. Water Saved</p>
                  <p className="text-lg font-bold tabular-nums mt-0.5">
                    {formatNumber(
                      projectionMode === 'annual'
                        ? preview?.annual_water_saved_liters ?? (preview?.estimated_water_saved_liters || 0) * 12
                        : preview?.estimated_water_saved_liters || 0
                    )} L
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.08] border border-white/[0.12] p-3">
                  <p className="text-[10.5px] text-[#2E1F4D]/75 inline-flex items-center gap-1">
                    <CloudOff className="w-3.5 h-3.5" /> Est. CO₂ Avoided
                  </p>
                  <p className="text-lg font-bold tabular-nums mt-0.5 text-[#C4B5FD]">
                    {formatNumber(
                      projectionMode === 'annual'
                        ? preview?.annual_co2_reduced_kg ?? (preview?.co2_reduced_kg || 0) * 12
                        : preview?.co2_reduced_kg || 0,
                      1
                    )} kg
                  </p>
                </div>
                <div className="rounded-xl bg-[#2E1F4D]/18 border border-[#A78BFA]/35 p-3">
                  <p className="text-[10.5px] text-[#2E1F4D] inline-flex items-center gap-1">
                    <Trees className="w-3.5 h-3.5" /> Trees Equivalent
                  </p>
                  <p className="text-lg font-bold tabular-nums mt-0.5 text-white">
                    {formatNumber(
                      projectionMode === 'annual'
                        ? (preview?.trees_equivalent || 0) * 12
                        : preview?.trees_equivalent || 0,
                      1
                    )} trees
                  </p>
                </div>
              </div>

              {/* Quick Before -> After Pill */}
              <div className="rounded-xl bg-black/20 border border-white/10 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#2E1F4D]/75">Electricity:</span>
                  <span className="font-semibold tabular-nums inline-flex items-center gap-1.5">
                    <span>{formatNumber(beforeAfterElec.before)}</span>
                    <ArrowRight className="w-3 h-3 text-[#C4B5FD]" />
                    <strong className="text-[#2E1F4D]">{formatNumber(beforeAfterElec.after)} kWh</strong>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#2E1F4D]/75">Water:</span>
                  <span className="font-semibold tabular-nums inline-flex items-center gap-1.5">
                    <span>{formatNumber(beforeAfterWater.before)}</span>
                    <ArrowRight className="w-3 h-3 text-[#C4B5FD]" />
                    <strong className="text-[#2E1F4D]">{formatNumber(beforeAfterWater.after)} L</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[10.5px] text-[#2E1F4D]/65 mt-4 pt-3 border-t border-white/10">
            Calculated via backend (`POST /api/impact/calculate`): ₹8/kWh, ₹0.06/L, 0.82 kg CO₂/kWh, 21 kg CO₂/tree/yr. Projections only.
          </p>
        </Card>
      </div>

      {/* Charts Row: Before & After Comparison + Estimated vs Verified */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Before & After Comparison (Projected)"
          subtitle="Baseline vs projected post-improvement consumption (ESTIMATED)"
          icon={Calculator}
          iconTone="amber"
          height={265}
          footer={
            <SeriesFilterBar
              items={[
                { id: 'Before', label: 'Yellow · Before (Baseline)', color: '#FFB547' },
                { id: 'After', label: 'Green · After (Projected)', color: '#20D6A0' },
              ]}
              selectedId={selectedBeforeAfter}
              onSelect={(id) => setSelectedBeforeAfter(resolveSingleSelection(id, ['Before', 'After']))}
              ariaLabel="Select Before or After series"
            />
          }
        >
          <BarChart data={beforeAfterChart} barGap={12} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.16)" vertical={false} />
            <XAxis dataKey="metric" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
            <YAxis tick={{ fill: '#82929E', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
              contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {selectedBeforeAfter === 'Before' && (
              <Bar dataKey="Before" name="Before (Baseline)" fill="#FFB547" radius={[8, 8, 0, 0]} maxBarSize={52} animationDuration={600} />
            )}
            {selectedBeforeAfter === 'After' && (
              <Bar dataKey="After" name="After (Projected)" fill="#20D6A0" radius={[8, 8, 0, 0]} maxBarSize={52} animationDuration={600} />
            )}
          </BarChart>
        </ChartCard>

        <ChartCard
          title="Estimated Potential vs Measured & Verified"
          subtitle="Compare projected potential against audited actual savings"
          icon={ShieldCheck}
          iconTone="emerald"
          height={265}
          footer={
            <SeriesFilterBar
              items={[
                { id: 'Estimated Potential', label: 'Yellow · Estimated Potential', color: '#FFB547' },
                { id: 'Measured & Verified', label: 'Green · Measured & Verified', color: '#20D6A0' },
              ]}
              selectedId={selectedEstVerified}
              onSelect={(id) => setSelectedEstVerified(resolveSingleSelection(id, ['Estimated Potential', 'Measured & Verified']))}
              ariaLabel="Select estimated or verified savings"
            />
          }
        >
          <BarChart data={estVsVerifiedChart} barGap={10} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
            <XAxis dataKey="metric" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
            <YAxis tick={{ fill: '#82929E', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
              contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {selectedEstVerified === 'Estimated Potential' && (
              <Bar dataKey="Estimated Potential" fill="#FFB547" radius={[6, 6, 0, 0]} maxBarSize={52} animationDuration={600} />
            )}
            {selectedEstVerified === 'Measured & Verified' && (
              <Bar dataKey="Measured & Verified" fill="#20D6A0" radius={[6, 6, 0, 0]} maxBarSize={52} animationDuration={600} />
            )}
          </BarChart>
        </ChartCard>
      </div>

      {/* Saved Impact Scenarios Table */}
      <DataTable
        title="Saved Scenarios — Estimated vs Verified Audit Log"
        subtitle="Keep estimates separate from measured outcomes until verified with meter readings"
        icon={CheckCircle2}
        iconTone="emerald"
        rows={records}
        emptyTitle="No saved scenarios yet"
        emptyDescription="Save a proposed improvement scenario above to track it here."
        columns={[
          {
            key: 'scenario_name',
            header: 'Scenario',
            render: (r) => (
              <>
                <p className="font-semibold text-[#F8FAFC]">{r.scenario_name}</p>
                <p className="text-[11px] text-[#94A3B8]">
                  Est. CO₂ avoided: {formatNumber(r.co2_reduced_kg, 1)} kg
                </p>
              </>
            ),
          },
          {
            key: 'kwh',
            header: 'Est. / Ver. kWh',
            align: 'right',
            cellClassName: 'tabular-nums',
            render: (r) => (
              <>
                <span className="text-amber-700 font-medium">{formatNumber(r.estimated_kwh_saved)}</span>
                <span className="mx-1 text-[#94A3B8]">/</span>
                <span className="font-bold text-[#7C3AED]">{formatNumber(r.verified_kwh_saved)}</span>
              </>
            ),
          },
          {
            key: 'water',
            header: 'Est. / Ver. Water (L)',
            align: 'right',
            cellClassName: 'tabular-nums',
            render: (r) => (
              <>
                <span className="text-amber-700 font-medium">{formatNumber(r.estimated_water_saved_liters)}</span>
                <span className="mx-1 text-[#94A3B8]">/</span>
                <span className="font-bold text-sky-700">{formatNumber(r.verified_water_saved_liters)}</span>
              </>
            ),
          },
          {
            key: 'estimated_cost_savings_inr',
            header: 'Est. Savings',
            align: 'right',
            cellClassName: 'font-bold tabular-nums text-[#F8FAFC]',
            render: (r) => formatINR(r.estimated_cost_savings_inr),
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) =>
              r.status === 'verified' ? (
                <Badge tone="emerald" dot>Measured &amp; Verified</Badge>
              ) : (
                <Badge tone="amber" dot>Estimated Only</Badge>
              ),
          },
          {
            key: 'action',
            header: 'Audit',
            align: 'right',
            render: (r) => (
              <button
                type="button"
                onClick={() => {
                  setVerifyTarget(r);
                  setVerifyForm({
                    verified_kwh_saved: String(r.verified_kwh_saved || r.estimated_kwh_saved),
                    verified_water_saved_liters: String(
                      r.verified_water_saved_liters || r.estimated_water_saved_liters
                    ),
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A78BFA] bg-[#211A35] text-xs font-semibold text-[#7C3AED] hover:bg-[#2E1F4D] transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {r.status === 'verified' ? 'Update Audit' : 'Verify Actual'}
              </button>
            ),
          },
        ]}
      />

      {/* Verify Actual Measured Savings Modal */}
      <Modal
        open={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        title="Record Measured & Verified Savings"
        subtitle={verifyTarget?.scenario_name}
        size="sm"
      >
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="rounded-xl bg-[#211A35] border border-[#A78BFA] px-3.5 py-2.5 text-xs text-[#7C3AED]">
            Enter actual savings confirmed from meter readings (separate from estimated projections).
          </div>
          <FormField label="Verified Electricity Saved (kWh)" required>
            <input
              type="number"
              min="0"
              value={verifyForm.verified_kwh_saved}
              onChange={(e) => setVerifyForm({ ...verifyForm, verified_kwh_saved: e.target.value })}
              className={inputClass}
              required
            />
          </FormField>
          <FormField label="Verified Water Saved (Litres)" required>
            <input
              type="number"
              min="0"
              value={verifyForm.verified_water_saved_liters}
              onChange={(e) =>
                setVerifyForm({ ...verifyForm, verified_water_saved_liters: e.target.value })
              }
              className={inputClass}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setVerifyTarget(null)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={verifying} className={primaryBtnClass}>
              {verifying ? 'Saving...' : 'Confirm Verified Savings'}
            </button>
          </div>
        </form>
      </Modal>
        </>
      )}
    </div>
  );
}
