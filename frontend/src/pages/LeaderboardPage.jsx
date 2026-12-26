import { useEffect, useState, useCallback } from 'react';
import {
  Trophy,
  Award,
  Medal,
  Plus,
  Star,
  Zap,
  Droplets,
  Recycle,
  Building2,
  GraduationCap,
  Gift,
  RefreshCw,
  ServerOff,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { formatNumber, MONTHS_OPTIONS } from '../lib/format.js';
import { Card } from '../components/ui/Card.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import {
  LoadingState,
  EmptyState,
  FormField,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

const TABS = [
  { id: 'departments', label: 'Department Rankings', icon: Building2 },
  { id: 'classes', label: 'Class & Section', icon: GraduationCap },
  { id: 'rewards', label: 'Rewards & Badges', icon: Gift },
];

function AchievementBadge({ name }) {
  const lower = String(name || '').toLowerCase();
  if (lower.includes('energy') || lower.includes('eco champion')) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
        <Zap className="w-3 h-3 text-amber-600" />
        {name}
      </span>
    );
  }
  if (lower.includes('water')) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200 whitespace-nowrap">
        <Droplets className="w-3 h-3 text-sky-600" />
        {name}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF9F0] text-[#1B4332] border border-[#B7E4C7] whitespace-nowrap">
      <Recycle className="w-3 h-3 text-[#2D6A4F]" />
      {name || 'Eco Contributor'}
    </span>
  );
}

export function LeaderboardPage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();

  const [tab, setTab] = useState('departments');
  const [monthFilter, setMonthFilter] = useState('');
  const [deptRankings, setDeptRankings] = useState([]);
  const [classRankings, setClassRankings] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    department_id: '1',
    class_or_room: '',
    month: '2026-12',
    electricity_score: '85',
    water_score: '85',
    waste_score: '85',
    action_bonus: '5',
  });

  const loadData = useCallback(() => {
    setLoading(true);
    setError('');
    const params = monthFilter ? { month: monthFilter } : {};
    Promise.all([
      api.getDepartmentRankings(params),
      api.getClassRankings(params),
      api.getRewards(params),
    ])
      .then(([dRes, cRes, rRes]) => {
        setDeptRankings(dRes.data || []);
        setClassRankings(cRes.data || []);
        setRewards(rRes.data || []);
      })
      .catch((err) => setError(err.message || 'Failed to load leaderboard data.'))
      .finally(() => setLoading(false));
  }, [monthFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const top3 = deptRankings.slice(0, 3);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.submitRanking({
        department_id: Number(form.department_id),
        class_or_room: form.class_or_room.trim() || 'Main Block',
        month: form.month,
        electricity_score: Number(form.electricity_score),
        water_score: Number(form.water_score),
        waste_score: Number(form.waste_score),
        action_bonus: Number(form.action_bonus || 0),
      });
      pushToast('Scores Submitted', 'Backend calculated the final Green Score & updated rankings.', 'success');
      setModalOpen(false);
      setForm({ department_id: '1', class_or_room: '', month: '2026-12', electricity_score: '85', water_score: '85', waste_score: '85', action_bonus: '5' });
      triggerRefresh();
    } catch (err) {
      pushToast('Submit Failed', err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  }

  const podiumStyles = [
    { ring: 'ring-amber-300 border-amber-300 bg-gradient-to-b from-amber-50/90 to-white', icon: Trophy, iconCls: 'bg-amber-500 text-white', label: 'Rank #1', scoreCls: 'text-amber-700' },
    { ring: 'ring-[#B7E4C7] border-[#B7E4C7] bg-gradient-to-b from-[#EEF9F0] to-white', icon: Medal, iconCls: 'bg-[#1B4332] text-[#D8F3DC]', label: 'Rank #2', scoreCls: 'text-[#1B4332]' },
    { ring: 'ring-orange-200 border-orange-200 bg-gradient-to-b from-orange-50/70 to-white', icon: Award, iconCls: 'bg-orange-500 text-white', label: 'Rank #3', scoreCls: 'text-orange-700' },
  ];

  return (
    <div className="space-y-6">
      {/* Live API Status Bar */}
      <div className="rounded-2xl border border-[#B7E4C7] bg-[#EEF9F0] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#1B4332]">
          <Badge tone="emerald" dot>Live Backend API</Badge>
          <span className="font-medium">
            Powered by <code className="font-mono">/api/rankings/departments</code>, <code className="font-mono">/classes</code> &amp; <code className="font-mono">/rewards</code>. Final scores are computed by the backend.
          </span>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
          <Plus className="w-4 h-4" />
          Submit Score
        </button>
      </div>

      {/* Tabs + Month Filter */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#1B4332] text-white shadow-xs'
                      : 'bg-[#F2F5F3] text-[#4B5D55] hover:bg-[#EEF9F0] hover:text-[#1B4332]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by month"
            className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-1.5 text-xs font-semibold text-[#12211B]"
          >
            {MONTHS_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {error ? (
        <Card>
          <EmptyState
            icon={ServerOff}
            title="Could not load leaderboard"
            description={error}
            action={
              <button type="button" onClick={loadData} className={secondaryBtnClass}>
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            }
          />
        </Card>
      ) : loading ? (
        <Card><LoadingState label="Loading live rankings from backend..." /></Card>
      ) : tab === 'departments' ? (
        deptRankings.length === 0 ? (
          <Card>
            <EmptyState
              icon={Trophy}
              title="No rankings for this month"
              description="Submit component scores to populate the backend leaderboard."
            />
          </Card>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {top3.map((entry, idx) => {
                const style = podiumStyles[idx];
                const Icon = style.icon;
                return (
                  <div key={entry.id} className={`rounded-2xl border p-5 ring-1 shadow-sm flex flex-col justify-between ${style.ring}`}>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#12211B]">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${style.iconCls}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          {style.label}
                        </span>
                        <AchievementBadge name={entry.badge} />
                      </div>
                      <h3 className="text-base font-bold text-[#12211B]">{entry.department_name}</h3>
                      <p className="text-xs text-[#54675F] mt-0.5">{entry.class_or_room}</p>
                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className={`text-3xl font-extrabold tabular-nums ${style.scoreCls}`}>
                          {formatNumber(entry.total_eco_score, 1)}
                        </span>
                        <span className="text-xs font-semibold text-[#61736B]">Green Score</span>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#E3E8E5]/80 flex items-center gap-1.5 text-[11.5px] font-medium text-[#4B5D55]">
                      <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{entry.reward_title}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <DataTable
              title="Department-wise Ranking"
              subtitle="Scores calculated & returned by GET /api/rankings/departments"
              icon={Trophy}
              iconTone="emerald"
              rows={deptRankings}
              columns={[
                { key: 'rank', header: 'Rank', cellClassName: 'font-extrabold tabular-nums text-[#1B4332]', render: (r) => `#${r.rank}` },
                {
                  key: 'department_name',
                  header: 'Department',
                  render: (r) => (
                    <>
                      <p className="font-bold text-[#12211B]">{r.department_name}</p>
                      <p className="text-xs text-[#61736B]">{r.class_or_room}</p>
                    </>
                  ),
                },
                { key: 'electricity_score', header: 'Electricity', align: 'center', cellClassName: 'tabular-nums font-semibold text-amber-700' },
                { key: 'water_score', header: 'Water', align: 'center', cellClassName: 'tabular-nums font-semibold text-sky-700' },
                { key: 'waste_score', header: 'Waste', align: 'center', cellClassName: 'tabular-nums font-semibold text-[#1B4332]' },
                { key: 'action_bonus', header: 'Bonus', align: 'center', cellClassName: 'tabular-nums text-violet-700 font-semibold', render: (r) => `+${r.action_bonus}` },
                { key: 'total_eco_score', header: 'Green Score', align: 'right', render: (r) => <span className="text-base font-extrabold tabular-nums text-[#12211B]">{formatNumber(r.total_eco_score, 1)}</span> },
                { key: 'badge', header: 'Badge & Reward', render: (r) => (<div className="space-y-1"><AchievementBadge name={r.badge} /><p className="text-[11px] text-[#61736B]">{r.reward_title}</p></div>) },
              ]}
            />
          </div>
        )
      ) : tab === 'classes' ? (
        <DataTable
          title="Class & Section-wise Ranking"
          subtitle="Returned live by GET /api/rankings/classes"
          icon={GraduationCap}
          iconTone="emerald"
          rows={classRankings}
          keyField="class_or_room"
          emptyTitle="No class rankings available"
          emptyDescription="Submit scores via the backend to populate class rankings."
          columns={[
            { key: 'rank', header: 'Rank', cellClassName: 'font-extrabold tabular-nums text-[#1B4332]', render: (r) => `#${r.rank}` },
            { key: 'class_or_room', header: 'Class / Room', cellClassName: 'font-semibold text-[#12211B]' },
            { key: 'department_code', header: 'Department', render: (r) => <Badge tone="slate">{r.department_code}</Badge> },
            { key: 'total_eco_score', header: 'Green Score', align: 'right', render: (r) => <span className="font-extrabold tabular-nums text-[#12211B]">{formatNumber(r.total_eco_score, 1)}</span> },
            { key: 'badge', header: 'Badge', render: (r) => <AchievementBadge name={r.badge} /> },
          ]}
        />
      ) : (
        <DataTable
          title="Rewards & Achievement Badges"
          subtitle="Returned live by GET /api/rankings/rewards"
          icon={Gift}
          iconTone="amber"
          rows={rewards}
          keyField="rank"
          emptyTitle="No rewards returned"
          emptyDescription="Submit rankings to award badges & rewards."
          columns={[
            { key: 'rank', header: 'Rank', cellClassName: 'font-extrabold tabular-nums text-[#1B4332]', render: (r) => `#${r.rank}` },
            { key: 'department_name', header: 'Department', cellClassName: 'font-bold text-[#12211B]' },
            { key: 'badge', header: 'Badge Earned', render: (r) => <AchievementBadge name={r.badge} /> },
            { key: 'reward_title', header: 'Reward Awarded', cellClassName: 'text-xs text-[#4B5D55]' },
            { key: 'total_eco_score', header: 'Green Score', align: 'right', render: (r) => <span className="font-extrabold tabular-nums text-[#12211B]">{formatNumber(r.total_eco_score, 1)}</span> },
          ]}
        />
      )}

      {/* Submit Score Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit Component Scores to Backend"
        subtitle="POST /api/rankings — backend computes total_eco_score and badge."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Department" required>
              <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className={inputClass}>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Class / Room" required>
              <input type="text" placeholder="e.g. CSE-4A / Lab-204" value={form.class_or_room} onChange={(e) => setForm({ ...form, class_or_room: e.target.value })} className={inputClass} required />
            </FormField>
          </div>
          <FormField label="Month" required>
            <input type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} className={inputClass} required />
          </FormField>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Elec (0-100)" required><input type="number" min="0" max="100" value={form.electricity_score} onChange={(e) => setForm({ ...form, electricity_score: e.target.value })} className={inputClass} required /></FormField>
            <FormField label="Water (0-100)" required><input type="number" min="0" max="100" value={form.water_score} onChange={(e) => setForm({ ...form, water_score: e.target.value })} className={inputClass} required /></FormField>
            <FormField label="Waste (0-100)" required><input type="number" min="0" max="100" value={form.waste_score} onChange={(e) => setForm({ ...form, waste_score: e.target.value })} className={inputClass} required /></FormField>
            <FormField label="Bonus"><input type="number" min="0" max="20" value={form.action_bonus} onChange={(e) => setForm({ ...form, action_bonus: e.target.value })} className={inputClass} /></FormField>
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={submitting} className={primaryBtnClass}>{submitting ? 'Sending...' : 'Send to Backend'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
