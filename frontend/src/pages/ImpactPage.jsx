import { useEffect, useState } from 'react';
import { Calculator, Trees, CloudOff, IndianRupee, CheckCircle2, Save, Zap, Droplets } from 'lucide-react';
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
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard } from '../components/ui/ChartCard.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge, statusTone } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import {
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

export function ImpactPage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();
  const [records, setRecords] = useState([]);
  const [totals, setTotals] = useState({
    estimated_kwh_saved: 0,
    verified_kwh_saved: 0,
    estimated_water_saved_liters: 0,
    verified_water_saved_liters: 0,
    estimated_cost_savings_inr: 0,
    co2_reduced_kg: 0,
  });

  // Live simulator inputs
  const [sim, setSim] = useState({
    scenario_name: '',
    department_id: '1',
    baseline_kwh: 2500,
    proposed_electricity_reduction_pct: 20,
    baseline_water_liters: 10000,
    proposed_water_reduction_pct: 20,
  });
  const [preview, setPreview] = useState(null);
  const [projectionMode, setProjectionMode] = useState('monthly');
  const [saving, setSaving] = useState(false);

  const PRESETS = [
    { label: 'Auto-Off Fans & Lights', elec: 25, water: 5 },
    { label: 'Tap Aerators + Leak Fix', elec: 5, water: 35 },
    { label: 'Solar + Rainwater Harvest', elec: 45, water: 40 },
    { label: 'Full Green Campus', elec: 50, water: 45 },
  ];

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

  // Verify modal
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyForm, setVerifyForm] = useState({
    verified_kwh_saved: '',
    verified_water_saved_liters: '',
  });
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    api
      .getImpact()
      .then((res) => {
        setRecords(res.records || []);
        setTotals(res.totals || totals);
      })
      .catch((err) => pushToast('Load Failed', err.message, 'danger'));
  }, [refreshTick]);

  // Debounced live impact preview calculation
  useEffect(() => {
    const timer = setTimeout(() => {
      api
        .calculateImpact({
          baseline_kwh: Number(sim.baseline_kwh),
          proposed_electricity_reduction_pct: Number(sim.proposed_electricity_reduction_pct),
          baseline_water_liters: Number(sim.baseline_water_liters),
          proposed_water_reduction_pct: Number(sim.proposed_water_reduction_pct),
        })
        .then((res) => setPreview(res.data))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [
    sim.baseline_kwh,
    sim.proposed_electricity_reduction_pct,
    sim.baseline_water_liters,
    sim.proposed_water_reduction_pct,
  ]);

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
      pushToast('Scenario Saved', 'Added to sustainability impact tracker.', 'success');
      setSim({ ...sim, scenario_name: '' });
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
      pushToast('Savings Verified', `Verified actual impact for "${verifyTarget.scenario_name}".`, 'success');
      setVerifyTarget(null);
      triggerRefresh();
    } catch (err) {
      pushToast('Verification Failed', err.message, 'danger');
    } finally {
      setVerifying(false);
    }
  }

  const comparisonData = [
    {
      metric: 'Electricity (kWh)',
      Estimated: Math.round(totals.estimated_kwh_saved),
      Verified: Math.round(totals.verified_kwh_saved),
    },
    {
      metric: 'Water (÷10 L)',
      Estimated: Math.round(totals.estimated_water_saved_liters / 10),
      Verified: Math.round(totals.verified_water_saved_liters / 10),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Verified & Estimated Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Estimated Cost Savings"
          value={formatINR(totals.estimated_cost_savings_inr)}
          icon={IndianRupee}
          tone="emerald"
          sublabel={`Across ${records.length} saved scenarios`}
        />
        <StatCard
          label="CO₂ Reduced"
          value={formatNumber(totals.co2_reduced_kg, 1)}
          unit="kg"
          icon={CloudOff}
          tone="violet"
          sublabel="India grid factor (0.82 kg/kWh)"
        />
        <StatCard
          label="Electricity Saved"
          value={formatNumber(totals.verified_kwh_saved)}
          unit={`/ ${formatNumber(totals.estimated_kwh_saved)} kWh`}
          icon={Zap}
          tone="amber"
          sublabel="Verified vs estimated"
        />
        <StatCard
          label="Water Saved"
          value={formatNumber(totals.verified_water_saved_liters)}
          unit={`/ ${formatNumber(totals.estimated_water_saved_liters)} L`}
          icon={Droplets}
          tone="sky"
          sublabel="Verified vs estimated"
        />
      </div>

      {/* Interactive Simulator + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Live What-If Impact Simulator"
            subtitle="Adjust reduction targets or pick a quick preset to estimate financial & carbon savings"
            icon={Calculator}
            iconTone="emerald"
            action={
              <button
                type="button"
                onClick={loadLiveBaseline}
                className="rounded-lg border border-[#B7E4C7] bg-[#EEF9F0] hover:bg-[#D8F3DC] px-2.5 py-1 text-[11px] font-bold text-[#1B4332] transition-colors"
              >
                Use Live Campus Data
              </button>
            }
          />
          <div className="mb-4 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() =>
                  setSim((prev) => ({
                    ...prev,
                    scenario_name: p.label,
                    proposed_electricity_reduction_pct: p.elec,
                    proposed_water_reduction_pct: p.water,
                  }))
                }
                className="rounded-full border border-[#D4DDD8] bg-[#F8FAF9] hover:border-[#2D6A4F] hover:bg-[#EEF9F0] px-3 py-1 text-[11px] font-semibold text-[#1B4332] transition-colors"
              >
                {p.label} (-{p.elec}% / -{p.water}%)
              </button>
            ))}
          </div>
          <form onSubmit={handleSaveScenario} className="space-y-5">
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
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="rounded-xl bg-amber-50/50 border border-amber-200/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900">Electricity Reduction Target</span>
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
                className="w-full accent-amber-600"
              />
              <FormField label="Baseline Electricity (kWh / month)">
                <input
                  type="number"
                  min="100"
                  step="50"
                  value={sim.baseline_kwh}
                  onChange={(e) => setSim({ ...sim, baseline_kwh: e.target.value })}
                  className={inputClass}
                />
              </FormField>
            </div>

            <div className="rounded-xl bg-sky-50/50 border border-sky-200/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-900">Water Reduction Target</span>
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
                className="w-full accent-sky-600"
              />
              <FormField label="Baseline Water (Liters / month)">
                <input
                  type="number"
                  min="500"
                  step="500"
                  value={sim.baseline_water_liters}
                  onChange={(e) => setSim({ ...sim, baseline_water_liters: e.target.value })}
                  className={inputClass}
                />
              </FormField>
            </div>

            <button type="submit" disabled={saving} className={primaryBtnClass}>
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Impact Scenario'}
            </button>
          </form>
        </Card>

        {/* Live Preview Panel */}
        <Card className="xl:col-span-2 bg-gradient-to-br from-[#1B4332] via-[#235340] to-[#2D6A4F] !border-[#1B4332] text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Live Impact Preview
              </p>
              <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[10.5px] font-bold">
                <button
                  type="button"
                  onClick={() => setProjectionMode('monthly')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    projectionMode === 'monthly' ? 'bg-white text-[#1B4332]' : 'text-emerald-100'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setProjectionMode('annual')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    projectionMode === 'annual' ? 'bg-white text-[#1B4332]' : 'text-emerald-100'
                  }`}
                >
                  Annual (12x)
                </button>
              </div>
            </div>
            <h3 className="text-lg font-bold text-white mb-5">
              {projectionMode === 'annual' ? 'Projected Annual Savings' : 'Projected Monthly Savings'}
            </h3>

            <div className="space-y-3.5">
              <div className="rounded-xl bg-white/[0.08] border border-white/[0.1] p-4 flex items-center justify-between">
                <span className="text-xs text-emerald-100/80">Total Cost Savings</span>
                <span className="text-2xl font-extrabold text-emerald-300 tabular-nums">
                  {formatINR(
                    projectionMode === 'annual'
                      ? preview?.annual_cost_savings_inr ?? (preview?.estimated_cost_savings_inr || 0) * 12
                      : preview?.estimated_cost_savings_inr || 0
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.07] border border-white/[0.1] p-3.5">
                  <p className="text-[11px] text-emerald-100/70">Energy Saved</p>
                  <p className="text-lg font-bold tabular-nums mt-0.5">
                    {formatNumber(
                      projectionMode === 'annual'
                        ? preview?.annual_kwh_saved ?? (preview?.estimated_kwh_saved || 0) * 12
                        : preview?.estimated_kwh_saved || 0
                    )} kWh
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.07] border border-white/[0.1] p-3.5">
                  <p className="text-[11px] text-emerald-100/70">Water Saved</p>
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
                <div className="rounded-xl bg-white/[0.07] border border-white/[0.1] p-3.5">
                  <p className="text-[11px] text-emerald-100/70">CO₂ Avoided</p>
                  <p className="text-lg font-bold tabular-nums mt-0.5 text-violet-200">
                    {formatNumber(
                      projectionMode === 'annual'
                        ? preview?.annual_co2_reduced_kg ?? (preview?.co2_reduced_kg || 0) * 12
                        : preview?.co2_reduced_kg || 0,
                      1
                    )} kg
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/30 p-3.5">
                  <p className="text-[11px] text-emerald-200 inline-flex items-center gap-1">
                    <Trees className="w-3.5 h-3.5" /> Trees Equiv.
                  </p>
                  <p className="text-lg font-bold tabular-nums mt-0.5 text-emerald-300">
                    {formatNumber(
                      projectionMode === 'annual'
                        ? (preview?.trees_equivalent || 0) * 12
                        : preview?.trees_equivalent || 0,
                      1
                    )} trees
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-emerald-100/60 mt-5 pt-3 border-t border-white/10">
            Estimates use ₹8/kWh electricity, ₹0.06/L water, 0.82 kg CO₂/kWh grid emission, and 21 kg CO₂/tree/yr.
          </p>
        </Card>
      </div>

      {/* Estimated vs Verified Chart */}
      <ChartCard
        title="Estimated vs Verified Savings"
        subtitle="Track how close actual outcomes are to projections"
        icon={Calculator}
        iconTone="emerald"
        height={240}
      >
        <BarChart data={comparisonData} barGap={12}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
          <XAxis dataKey="metric" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
          <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Estimated" fill="#B7E4C7" radius={[6, 6, 0, 0]} maxBarSize={54} />
          <Bar dataKey="Verified" fill="#1B4332" radius={[6, 6, 0, 0]} maxBarSize={54} />
        </BarChart>
      </ChartCard>

      {/* Saved Scenarios Table */}
      <DataTable
        title="Saved Impact Scenarios"
        subtitle="Verify completed projects with actual meter savings"
        icon={CheckCircle2}
        iconTone="emerald"
        rows={records}
        emptyTitle="No saved scenarios yet"
        emptyDescription="Use the simulator above to create your first impact scenario."
        columns={[
          {
            key: 'scenario_name',
            header: 'Scenario',
            render: (r) => (
              <>
                <p className="font-semibold text-[#12211B]">{r.scenario_name}</p>
                <p className="text-xs text-[#61736B]">
                  CO₂ reduced: {formatNumber(r.co2_reduced_kg, 1)} kg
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
                <span className="text-[#54675F]">{formatNumber(r.estimated_kwh_saved)}</span>
                <span className="mx-1 text-[#A6B5AE]">/</span>
                <span className="font-bold text-[#1B4332]">{formatNumber(r.verified_kwh_saved)}</span>
              </>
            ),
          },
          {
            key: 'water',
            header: 'Est. / Ver. Water',
            align: 'right',
            cellClassName: 'tabular-nums',
            render: (r) => (
              <>
                <span className="text-[#54675F]">{formatNumber(r.estimated_water_saved_liters)}</span>
                <span className="mx-1 text-[#A6B5AE]">/</span>
                <span className="font-bold text-sky-700">{formatNumber(r.verified_water_saved_liters)}</span>
              </>
            ),
          },
          {
            key: 'estimated_cost_savings_inr',
            header: 'Savings (₹)',
            align: 'right',
            cellClassName: 'font-bold tabular-nums text-[#12211B]',
            render: (r) => formatINR(r.estimated_cost_savings_inr),
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => (
              <Badge tone={statusTone(r.status)} dot className="capitalize">
                {r.status}
              </Badge>
            ),
          },
          {
            key: 'action',
            header: 'Action',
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B7E4C7] bg-[#EEF9F0] text-xs font-semibold text-[#1B4332] hover:bg-[#D8F3DC] transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {r.status === 'verified' ? 'Update' : 'Verify'}
              </button>
            ),
          },
        ]}
      />

      {/* Verify Modal */}
      <Modal
        open={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        title="Verify Actual Impact"
        subtitle={verifyTarget?.scenario_name}
        size="sm"
      >
        <form onSubmit={handleVerify} className="space-y-4">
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
          <FormField label="Verified Water Saved (Liters)" required>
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
              {verifying ? 'Saving...' : 'Confirm Verification'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
