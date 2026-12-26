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
import { formatNumber, formatDate } from '../lib/format.js';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Card } from '../components/ui/Card.jsx';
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

const PIE_COLORS = ['#1B4332', '#73857D', '#52B788'];

export function WastePage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    total_wet_kg: 0,
    total_dry_kg: 0,
    total_recyclable_kg: 0,
    recycling_opportunities: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    wet_waste_kg: '',
    dry_waste_kg: '',
    recyclable_kg: '',
    notes: '',
  });

  const loadData = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .getWaste({ department_id: deptFilter })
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
  }, [deptFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const totalGenerated = summary.total_wet_kg + summary.total_dry_kg;
  const recyclingRate =
    totalGenerated > 0 ? (summary.total_recyclable_kg / totalGenerated) * 100 : 0;

  const pieData = useMemo(
    () => [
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
    <div className="space-y-6">
      {/* Live API Status Bar */}
      <div className="rounded-2xl border border-[#B7E4C7] bg-[#EEF9F0] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#1B4332]">
          <Badge tone="emerald" dot>Live Backend API</Badge>
          <span className="font-medium">
            Powered by <code className="font-mono">/api/waste</code> &amp; Socket.IO <code className="font-mono">iot:waste</code>.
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
        />
        <StatCard
          label="Wet / Organic Waste"
          value={formatNumber(summary.total_wet_kg, 1)}
          unit="kg"
          icon={Leaf}
          tone="emerald"
          sublabel="Compostable waste stream"
        />
        <StatCard
          label="Dry Waste"
          value={formatNumber(summary.total_dry_kg, 1)}
          unit="kg"
          icon={Package}
          tone="amber"
          sublabel="Paper, plastic & scrap"
        />
        <StatCard
          label="Recycling Rate"
          value={formatNumber(recyclingRate, 1)}
          unit="%"
          icon={Recycle}
          tone="sky"
          sublabel={`${formatNumber(summary.total_recyclable_kg, 1)} kg recyclable recovered`}
          badge={recyclingRate >= 40 ? 'Strong' : 'Needs focus'}
          badgeTone={recyclingRate >= 40 ? 'success' : 'warning'}
        />
      </div>

      {/* Filter Toolbar */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332]">
              <Filter className="w-3.5 h-3.5" /> Filter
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
          </div>
          <button
            type="button"
            onClick={() => setDeptFilter('')}
            className="rounded-xl border border-[#D4DDD8] bg-[#F8FAF9] hover:bg-[#EEF9F0] px-3 py-1.5 text-xs font-semibold text-[#2E4038]"
          >
            Reset Filter
          </button>
        </div>
      </Card>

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
                  Recycling Opportunities (from Backend)
                </p>
                <ul className="space-y-0.5 text-xs text-[#2E4038] list-disc list-inside">
                  {summary.recycling_opportunities.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <ChartCard
              className="lg:col-span-2"
              title="Department-wise Waste Generation"
              subtitle="Live wet, dry & recyclable volumes (kg)"
              icon={Building2}
              iconTone="emerald"
              height={275}
              loading={loading}
              isEmpty={deptChartData.length === 0}
              emptyTitle="No waste records"
              emptyDescription="Log a waste entry or clear filters."
            >
              <BarChart data={deptChartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                <XAxis dataKey="dept" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
                <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="wet" name="Wet (kg)" stackId="a" fill="#1B4332" maxBarSize={42} />
                <Bar dataKey="dry" name="Dry (kg)" stackId="a" fill="#73857D" maxBarSize={42} />
                <Bar dataKey="recyclable" name="Recyclable (kg)" fill="#52B788" radius={[6, 6, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ChartCard>

            <ChartCard
              title="Stream Split"
              subtitle="Weight breakdown across streams (kg)"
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
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i] }} />
                        {d.name}
                      </span>
                      <span className="font-bold text-[#12211B] tabular-nums">{formatNumber(d.value, 1)} kg</span>
                    </div>
                  ))}
                </div>
              }
            >
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={54} outerRadius={80} paddingAngle={3}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [`${formatNumber(v, 1)} kg`, 'Weight']} />
              </PieChart>
            </ChartCard>
          </div>

          {/* History Table */}
          <DataTable
            title="Waste History Table"
            subtitle="Live segregation records from GET /api/waste"
            icon={Trash2}
            iconTone="emerald"
            rows={records}
            loading={loading}
            emptyTitle="No waste logs found"
            emptyDescription="Clear filters or log a new waste entry."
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
        </>
      )}

      {/* Modal */}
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
