import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { DEMO_CSIT_SECTIONS } from '../../data/leaderboardDemoData.js';
import { formatNumber } from '../../lib/format.js';
import { Card, CardHeader } from '../ui/Card.jsx';
import { AchievementBadge, DemoPill, ScoreProgressBar } from './LeaderboardBadges.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../ui/SeriesFilterBar.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

export function CsitComparisonPanel({ mode = 'monthly' }) {
  const { isDark } = useTheme();
  const [selectedMetric, setSelectedMetric] = useState('electricity_score');
  const rows = DEMO_CSIT_SECTIONS[mode] || DEMO_CSIT_SECTIONS.monthly;

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={`BTech CSIT Sections A, B, C & D (${mode === 'weekly' ? 'Weekly' : 'Monthly'})`}
          subtitle="Pre-computed demo payloads — official rankings are never calculated in the frontend"
          icon={GraduationCap}
          iconTone="emerald"
          action={<DemoPill label="DEMO SCORES" />}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {rows.map((sec) => (
            <div
              key={sec.id}
              className={`rounded-2xl border p-4 space-y-3 ${
                sec.rank === 1
                  ? 'border-amber-300 bg-amber-50/50 ring-1 ring-amber-200/70'
                  : 'border-[#29293E] bg-[#151525]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold text-[#7C3AED]">
                    Rank #{sec.rank}
                  </span>
                  <h4 className="text-base font-bold text-[#F8FAFC]">{sec.section}</h4>
                  <p className="text-[11px] text-[#94A3B8]">{sec.room}</p>
                </div>
                <span className="text-xl font-extrabold tabular-nums text-[#7C3AED]">
                  {formatNumber(sec.total_eco_score, 1)}
                </span>
              </div>

              <AchievementBadge name={sec.badge} />

              <div className="space-y-2 pt-2 border-t border-[#29293E]">
                <ScoreProgressBar label="Electricity" value={sec.electricity_score} tone="amber" />
                <ScoreProgressBar label="Water" value={sec.water_score} tone="sky" />
                <ScoreProgressBar label="Waste" value={sec.waste_score} tone="emerald" />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="CSIT Section-wise Score Comparison"
          subtitle={`Electricity, Water & Waste category scores (${mode === 'weekly' ? 'Weekly' : 'Monthly'} demo)`}
          icon={GraduationCap}
          iconTone="amber"
          action={<DemoPill label="DEMO CHART" />}
        />
        <div className="w-full h-[270px]" data-chart-stage="illumination-ready">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} barGap={6} accessibilityLayer>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
              <XAxis dataKey="section" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: '#82929E', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
                contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {selectedMetric === 'electricity_score' && (
                <Bar dataKey="electricity_score" name="Electricity Score" fill="#20D6A0" radius={[6, 6, 0, 0]} maxBarSize={42} />
              )}
              {selectedMetric === 'water_score' && (
                <Bar dataKey="water_score" name="Water Score" fill="#FFB547" radius={[6, 6, 0, 0]} maxBarSize={42} />
              )}
              {selectedMetric === 'waste_score' && (
                <Bar dataKey="waste_score" name="Waste Score" fill="#F472B6" radius={[6, 6, 0, 0]} maxBarSize={42} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3">
          <SeriesFilterBar
            items={[
              { id: 'electricity_score', label: 'Green · Electricity', color: '#20D6A0' },
              { id: 'water_score', label: 'Yellow · Water', color: '#FFB547' },
              { id: 'waste_score', label: 'Pink · Waste', color: '#F472B6' },
            ]}
            selectedId={selectedMetric}
            onSelect={(id) => setSelectedMetric(resolveSingleSelection(id, ['electricity_score', 'water_score', 'waste_score']))}
            ariaLabel="Select CSIT score metric"
          />
        </div>
      </Card>
    </div>
  );
}
