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
import { useTheme } from '../../context/ThemeContext.jsx';

export function CsitComparisonPanel({ mode = 'monthly' }) {
  const { isDark } = useTheme();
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
                  : 'border-[#E3E8E5] bg-[#F8FAF9]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold text-[#1B4332]">
                    Rank #{sec.rank}
                  </span>
                  <h4 className="text-base font-bold text-[#12211B]">{sec.section}</h4>
                  <p className="text-[11px] text-[#61736B]">{sec.room}</p>
                </div>
                <span className="text-xl font-extrabold tabular-nums text-[#1B4332]">
                  {formatNumber(sec.total_eco_score, 1)}
                </span>
              </div>

              <AchievementBadge name={sec.badge} />

              <div className="space-y-2 pt-2 border-t border-[#E3E8E5]">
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
        <div className="w-full h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} barGap={6} accessibilityLayer>
              <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
              <XAxis dataKey="section" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: '#61736B', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="electricity_score" name="Electricity Score" fill="#D97706" radius={[5, 5, 0, 0]} maxBarSize={28} />
              <Bar dataKey="water_score" name="Water Score" fill="#0284C7" radius={[5, 5, 0, 0]} maxBarSize={28} />
              <Bar dataKey="waste_score" name="Waste Score" fill={isDark ? '#52B788' : '#1B4332'} radius={[5, 5, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
