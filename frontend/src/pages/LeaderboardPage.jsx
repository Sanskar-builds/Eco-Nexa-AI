import { useEffect, useState } from 'react';
import { Trophy, Award, Medal, Plus, Star } from 'lucide-react';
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

export function LeaderboardPage() {
  const { departments, refreshTick, pushToast, triggerRefresh } = useCampus();
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState('2026-12');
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

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getLeaderboard({ month: monthFilter })
      .then((res) => {
        if (active) setRankings(res.data || []);
      })
      .catch((err) => {
        if (active) pushToast('Load Failed', err.message, 'danger');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [monthFilter, refreshTick]);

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
      pushToast('Score Updated', 'Leaderboard rankings refreshed!', 'success');
      setModalOpen(false);
      triggerRefresh();
    } catch (err) {
      pushToast('Update Failed', err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  }

  const top3 = rankings.slice(0, 3);

  const podiumStyles = [
    {
      ring: 'ring-amber-300 border-amber-300 bg-gradient-to-b from-amber-50/90 to-white',
      icon: Trophy,
      iconCls: 'bg-amber-500 text-white',
      label: 'Rank #1',
      scoreCls: 'text-amber-700',
    },
    {
      ring: 'ring-slate-200 border-slate-300 bg-gradient-to-b from-slate-50 to-white',
      icon: Medal,
      iconCls: 'bg-slate-500 text-white',
      label: 'Rank #2',
      scoreCls: 'text-slate-700',
    },
    {
      ring: 'ring-orange-200 border-orange-200 bg-gradient-to-b from-orange-50/70 to-white',
      icon: Award,
      iconCls: 'bg-orange-500 text-white',
      label: 'Rank #3',
      scoreCls: 'text-orange-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="rounded-xl border border-[#D4E0DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F241C]"
            >
              {MONTHS_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-[#647D72]">
              {rankings.length} participating group{rankings.length !== 1 ? 's' : ''}
            </span>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            Submit / Update Score
          </button>
        </div>
      </Card>

      {loading ? (
        <Card><LoadingState label="Calculating green rankings..." /></Card>
      ) : rankings.length === 0 ? (
        <Card>
          <EmptyState
            icon={Trophy}
            title="No rankings for this month"
            description="Submit department or class sustainability scores to launch the leaderboard."
          />
        </Card>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {top3.map((entry, idx) => {
              const style = podiumStyles[idx];
              const Icon = style.icon;
              return (
                <div
                  key={entry.id}
                  className={`rounded-2xl border p-5 ring-1 shadow-sm flex flex-col justify-between ${style.ring}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F241C]">
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${style.iconCls}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        {style.label}
                      </span>
                      <Badge tone="emerald">{entry.badge}</Badge>
                    </div>
                    <h3 className="text-base font-bold text-[#0F241C]">{entry.department_name}</h3>
                    <p className="text-xs text-[#5B7469] mt-0.5">{entry.class_or_room}</p>

                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className={`text-3xl font-extrabold tabular-nums ${style.scoreCls}`}>
                        {formatNumber(entry.total_eco_score, 1)}
                      </span>
                      <span className="text-xs font-semibold text-[#647D72]">pts</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E2EBE6]/80 flex items-center gap-1.5 text-[11.5px] font-medium text-[#4A6358]">
                    <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">{entry.reward_title}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full Table */}
          <DataTable
            title="Complete Eco Rankings"
            subtitle="Component breakdown across electricity, water, waste & action bonuses"
            icon={Trophy}
            iconTone="emerald"
            rows={rankings}
            columns={[
              {
                key: 'rank',
                header: 'Rank',
                cellClassName: 'font-extrabold tabular-nums text-[#1B4332]',
                render: (r) => `#${r.rank}`,
              },
              {
                key: 'department_name',
                header: 'Department / Class',
                render: (r) => (
                  <>
                    <p className="font-semibold text-[#12211B]">{r.department_name}</p>
                    <p className="text-xs text-[#61736B]">{r.class_or_room}</p>
                  </>
                ),
              },
              {
                key: 'electricity_score',
                header: 'Electricity',
                align: 'center',
                cellClassName: 'tabular-nums font-semibold text-amber-700',
              },
              {
                key: 'water_score',
                header: 'Water',
                align: 'center',
                cellClassName: 'tabular-nums font-semibold text-sky-700',
              },
              {
                key: 'waste_score',
                header: 'Waste',
                align: 'center',
                cellClassName: 'tabular-nums font-semibold text-[#1B4332]',
              },
              {
                key: 'action_bonus',
                header: 'Bonus',
                align: 'center',
                cellClassName: 'tabular-nums text-violet-700 font-semibold',
                render: (r) => `+${r.action_bonus}`,
              },
              {
                key: 'total_eco_score',
                header: 'Eco Score',
                align: 'right',
                render: (r) => (
                  <span className="text-base font-extrabold tabular-nums text-[#12211B]">
                    {formatNumber(r.total_eco_score, 1)}
                  </span>
                ),
              },
              {
                key: 'badge',
                header: 'Badge & Reward',
                render: (r) => (
                  <>
                    <Badge tone="emerald">{r.badge}</Badge>
                    <p className="text-[11px] text-[#61736B] mt-1">{r.reward_title}</p>
                  </>
                ),
              },
            ]}
          />
        </>
      )}

      {/* Submit Score Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit / Update Eco Score"
        subtitle="Scores combine automatically into total eco score and assign badges."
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
            <FormField label="Class / Room" required>
              <input
                type="text"
                placeholder="e.g. CSE-4A / Lab-204"
                value={form.class_or_room}
                onChange={(e) => setForm({ ...form, class_or_room: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
          </div>

          <FormField label="Month" required>
            <input
              type="month"
              value={form.month}
              onChange={(e) => setForm({ ...form, month: e.target.value })}
              className={inputClass}
              required
            />
          </FormField>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Elec (0-100)" required>
              <input
                type="number"
                min="0"
                max="100"
                value={form.electricity_score}
                onChange={(e) => setForm({ ...form, electricity_score: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
            <FormField label="Water (0-100)" required>
              <input
                type="number"
                min="0"
                max="100"
                value={form.water_score}
                onChange={(e) => setForm({ ...form, water_score: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
            <FormField label="Waste (0-100)" required>
              <input
                type="number"
                min="0"
                max="100"
                value={form.waste_score}
                onChange={(e) => setForm({ ...form, waste_score: e.target.value })}
                className={inputClass}
                required
              />
            </FormField>
            <FormField label="Bonus">
              <input
                type="number"
                min="0"
                max="20"
                value={form.action_bonus}
                onChange={(e) => setForm({ ...form, action_bonus: e.target.value })}
                className={inputClass}
              />
            </FormField>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={primaryBtnClass}>
              {submitting ? 'Saving...' : 'Save Score'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
