import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Droplets,
  Plus,
  AlertOctagon,
  Waves,
  Filter,
  Building2,
  RefreshCw,
  ServerOff,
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
import { formatNumber, formatDate } from '../lib/format.js';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard } from '../components/ui/ChartCard.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import {
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

export function WaterPage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();

  const [records, setRecords] = useState([]);
  const [tanks, setTanks] = useState([]);
  const [leakages, setLeakages] = useState([]);
  const [summary, setSummary] = useState({
    total_liters_consumed: 0,
    total_liters_wasted: 0,
    leakages_count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Backend-supported query filters
  const [deptFilter, setDeptFilter] = useState('');
  const [leakageOnly, setLeakageOnly] = useState(false);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    tank_name: '',
    tank_level_percent: '75',
    liters_consumed: '',
    liters_wasted: '100',
  });

  const loadData = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([
      api.getWater({ department_id: deptFilter, leakage_only: leakageOnly ? 'true' : '' }),
      api.getWaterTanks(),
      api.getWaterLeakages({ department_id: deptFilter }),
    ])
      .then(([wRes, tRes, lRes]) => {
        setRecords(wRes.data || []);
        setSummary(
          wRes.summary || {
            total_liters_consumed: 0,
            total_liters_wasted: 0,
            leakages_count: 0,
          }
        );
        const allTanks = tRes.data || [];
        setTanks(
          deptFilter
            ? allTanks.filter((t) => String(t.department_id) === String(deptFilter))
            : allTanks
        );
        setLeakages(lRes.data || []);
      })
      .catch((err) => setError(err.message || 'Failed to load water telemetry.'))
      .finally(() => setLoading(false));
  }, [deptFilter, leakageOnly]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const displayedTanks = useMemo(
    () => (leakageOnly ? tanks.filter((t) => t.leakage_detected) : tanks),
    [tanks, leakageOnly]
  );

  const deptChartData = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      const code = r.department_code || `Dept-${r.department_id}`;
      const existing = map.get(code) || { code, consumed: 0, wasted: 0 };
      existing.consumed += Number(r.liters_consumed || 0);
      existing.wasted += Number(r.liters_wasted || 0);
      map.set(code, existing);
    });
    return Array.from(map.values());
  }, [records]);

  const wastagePct =
    summary.total_liters_consumed > 0
      ? (summary.total_liters_wasted / summary.total_liters_consumed) * 100
      : 0;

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
      pushToast('Tank Reading Logged', 'Saved to backend & broadcast via Socket.IO.', 'success');
      setModalOpen(false);
      setForm({ department_id: '1', tank_name: '', tank_level_percent: '75', liters_consumed: '', liters_wasted: '100' });
      triggerRefresh();
    } catch (err) {
      pushToast('Save Failed', err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Live API Status Bar */}
      <div className="rounded-2xl border border-[#B7E4C7] bg-[#EEF9F0] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#1B4332]">
          <Badge tone="emerald" dot>Live Backend API</Badge>
          <span className="font-medium">
            Powered by <code className="font-mono">/api/water</code>, <code className="font-mono">/api/water/tanks</code>, <code className="font-mono">/api/water/leakages</code> &amp; Socket.IO <code className="font-mono">iot:water</code>.
          </span>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
          <Plus className="w-4 h-4" />
          Log Tank Reading
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Water Consumed"
          value={formatNumber(summary.total_liters_consumed)}
          unit="L"
          icon={Droplets}
          tone="sky"
          sublabel={`${records.length} backend reading(s)`}
        />
        <StatCard
          label="Total Water Wasted"
          value={formatNumber(summary.total_liters_wasted)}
          unit="L"
          icon={Waves}
          tone="amber"
          sublabel={`${formatNumber(wastagePct, 1)}% wastage ratio`}
        />
        <StatCard
          label="Leakage Alerts"
          value={formatNumber(leakages.length)}
          icon={AlertOctagon}
          tone={leakages.length > 0 ? 'rose' : 'emerald'}
          sublabel="From GET /api/water/leakages"
          badge={leakages.length > 0 ? 'Inspect valve' : 'All clear'}
          badgeTone={leakages.length > 0 ? 'danger' : 'success'}
        />
      </div>

      {/* Filters */}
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
              className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-1.5 text-xs font-medium text-[#12211B]"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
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
            onClick={() => {
              setDeptFilter('');
              setLeakageOnly(false);
            }}
            className="rounded-xl border border-[#D4DDD8] bg-[#F8FAF9] hover:bg-[#EEF9F0] px-3 py-1.5 text-xs font-semibold text-[#2E4038]"
          >
            Reset Filters
          </button>
        </div>
      </Card>

      {error ? (
        <Card>
          <EmptyState
            icon={ServerOff}
            title="Could not load water data"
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
          {/* Live Overhead Tanks */}
          <div>
            <h2 className="text-sm font-bold text-[#12211B] mb-3">
              Latest Tank Levels (from <code className="font-mono text-xs text-[#1B4332]">/api/water/tanks</code>)
            </h2>
            {displayedTanks.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Droplets}
                  title="No tanks match filters"
                  description="Clear filters or log a new water tank reading."
                />
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {displayedTanks.map((tank) => {
                  const pct = Math.max(0, Math.min(100, Number(tank.tank_level_percent || 0)));
                  const fillClass = tank.leakage_detected
                    ? 'from-rose-500 to-rose-400'
                    : pct < 45
                    ? 'from-amber-500 to-amber-400'
                    : 'from-sky-600 to-cyan-400';

                  return (
                    <Card
                      key={tank.tank_name}
                      className={tank.leakage_detected ? '!border-rose-300 ring-1 ring-rose-100' : ''}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <p className="text-sm font-bold text-[#12211B]">{tank.tank_name}</p>
                          <p className="text-[11px] text-[#61736B]">{tank.department_code}</p>
                        </div>
                        {tank.leakage_detected ? (
                          <Badge tone="rose" dot>Leakage</Badge>
                        ) : (
                          <Badge tone={pct < 45 ? 'amber' : 'sky'}>{pct < 45 ? 'Low' : 'Normal'}</Badge>
                        )}
                      </div>

                      <div className="flex items-end gap-4">
                        <div className="relative w-16 h-28 rounded-xl border-2 border-[#D4DDD8] bg-[#F2F5F3] overflow-hidden shrink-0">
                          <div
                            className={`absolute inset-x-0 bottom-0 bg-gradient-to-t ${fillClass} transition-all duration-700`}
                            style={{ height: `${Math.max(pct, 2)}%` }}
                          >
                            {pct > 8 && (
                              <div className="water-surface absolute -top-1.5 left-0 w-[160%] h-3 rounded-full bg-white/30" />
                            )}
                          </div>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className={`text-sm font-extrabold tabular-nums ${pct > 45 ? 'text-white' : 'text-[#12211B]'}`}>
                              {pct}%
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2 text-xs flex-1 min-w-0">
                          <div>
                            <p className="text-[#73857D] text-[10px] uppercase font-semibold">Consumed</p>
                            <p className="font-bold text-[#12211B] tabular-nums">{formatNumber(tank.liters_consumed)} L</p>
                          </div>
                          <div>
                            <p className="text-[#73857D] text-[10px] uppercase font-semibold">Wasted</p>
                            <p className={`font-bold tabular-nums ${tank.leakage_detected ? 'text-rose-600' : 'text-[#4B5D55]'}`}>
                              {formatNumber(tank.liters_wasted)} L
                            </p>
                          </div>
                          <p className="text-[10.5px] text-[#73857D]">{formatDate(tank.record_date)}</p>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ChartCard
              title="Department-wise Water Usage"
              subtitle="Live consumed vs wasted (L) from GET /api/water"
              icon={Building2}
              iconTone="emerald"
              height={265}
              loading={loading}
              isEmpty={deptChartData.length === 0}
              emptyTitle="No water data"
              emptyDescription="Clear filters or log a tank reading."
            >
              <BarChart data={deptChartData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                <XAxis dataKey="code" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
                <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="consumed" name="Consumed (L)" fill="#2D6A4F" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="wasted" name="Wasted (L)" fill="#E11D48" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ChartCard>

            <Card>
              <CardHeader
                title="Active Leakage Alerts"
                subtitle="Returned live by GET /api/water/leakages"
                icon={AlertOctagon}
                iconTone="rose"
                action={<Badge tone={leakages.length > 0 ? 'rose' : 'emerald'}>{leakages.length}</Badge>}
              />
              {leakages.length === 0 ? (
                <EmptyState
                  icon={Droplets}
                  title="No leakage alerts"
                  description="All monitored tanks are operating normally."
                />
              ) : (
                <div className="space-y-3">
                  {leakages.map((a) => (
                    <div key={a.id} className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-[#12211B]">
                          {a.department_code} · {a.tank_name}
                        </span>
                        <Badge tone="rose" dot>Leakage</Badge>
                      </div>
                      <p className="text-xs text-rose-800">
                        {formatNumber(a.liters_wasted)} L wasted · Tank level at {a.tank_level_percent}% ({formatDate(a.record_date)})
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* History Table */}
          <DataTable
            title="Water Usage History"
            subtitle="Live readings from GET /api/water"
            icon={Droplets}
            iconTone="sky"
            rows={records}
            loading={loading}
            rowClassName={(r) => (r.leakage_detected ? 'bg-rose-50/45 hover:bg-rose-50/70' : 'hover:bg-[#F8FAF9]')}
            emptyTitle="No water readings found"
            emptyDescription="Clear filters or log a new tank reading."
            columns={[
              { key: 'tank_name', header: 'Tank', cellClassName: 'font-semibold text-[#12211B]' },
              { key: 'department_code', header: 'Department', cellClassName: 'text-xs text-[#4B5D55]', render: (r) => `${r.department_code} — ${r.department_name}` },
              { key: 'record_date', header: 'Date', cellClassName: 'text-xs text-[#54675F]', render: (r) => formatDate(r.record_date) },
              { key: 'tank_level_percent', header: 'Level', align: 'right', cellClassName: 'font-semibold tabular-nums', render: (r) => `${r.tank_level_percent}%` },
              { key: 'liters_consumed', header: 'Consumed', align: 'right', cellClassName: 'font-bold tabular-nums text-[#12211B]', render: (r) => `${formatNumber(r.liters_consumed)} L` },
              { key: 'liters_wasted', header: 'Wasted', align: 'right', render: (r) => <span className={`tabular-nums font-semibold ${r.leakage_detected ? 'text-rose-600' : 'text-[#54675F]'}`}>{formatNumber(r.liters_wasted)} L</span> },
              { key: 'status', header: 'Status', render: (r) => r.leakage_detected ? <Badge tone="rose" dot>Leakage</Badge> : <Badge tone="emerald" dot>Normal</Badge> },
            ]}
          />
        </>
      )}

      {/* Log Reading Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Water Tank Reading"
        subtitle="Posts to POST /api/water and emits Socket.IO iot:water."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <FormField label="Tank Name" required>
              <input
                type="text"
                placeholder="e.g. Tank-A2"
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
              {submitting ? 'Saving...' : 'Save Reading'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
