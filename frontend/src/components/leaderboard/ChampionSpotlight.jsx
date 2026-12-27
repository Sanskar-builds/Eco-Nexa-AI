import { Trophy, Award, Star } from 'lucide-react';
import { formatNumber } from '../../lib/format.js';
import { SpotlightHero } from '../effects/SpotlightHero.jsx';
import { AchievementBadge, LivePill, DemoPill } from './LeaderboardBadges.jsx';

export function ChampionSpotlight({ champion, isDemo = false, modeLabel = 'Monthly' }) {
  if (!champion) return null;

  return (
    <SpotlightHero className="p-6 sm:p-7">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold">
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              Green Champion of the {modeLabel === 'weekly' ? 'Week' : 'Month'}
            </span>
            {isDemo ? <DemoPill label="DEMO COMPETITION" /> : <LivePill label="BACKEND SCORE" />}
          </div>

          <div>
            <h2 className="premium-heading text-2xl sm:text-[30px] font-extrabold tracking-tight text-white leading-tight">
              {champion.department_name}
            </h2>
            <p className="text-sm text-[#2E1F4D]/80 mt-1 flex flex-wrap items-center gap-2">
              <span>{champion.class_or_room}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-amber-200 font-semibold">
                <Star className="w-3.5 h-3.5" aria-hidden="true" />
                {champion.reward_title || 'Green Trophy'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AchievementBadge name={champion.badge} />
          </div>
        </div>

        {/* Score + Component Progress Bars */}
        <div className="rounded-2xl bg-white/10 border border-white/15 p-5 min-w-[260px] space-y-3 backdrop-blur-xs">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2E1F4D]/80">
              Official Green Score
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-[#C4B5FD]">
              <Award className="w-3 h-3" /> Rank #1
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-extrabold tabular-nums text-[#2E1F4D]">
              {formatNumber(champion.total_eco_score, 1)}
            </span>
            <span className="text-xs text-[#2E1F4D]/70">/ 100</span>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10 text-[11px]">
            {[
              { label: 'Electricity', val: champion.electricity_score, bar: 'bg-amber-400' },
              { label: 'Water', val: champion.water_score, bar: 'bg-sky-400' },
              { label: 'Waste', val: champion.waste_score, bar: 'bg-[#8B5CF6]' },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-[#2E1F4D]/90">
                  <span>{item.label}</span>
                  <span className="font-bold tabular-nums">{item.val ?? '—'}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.bar}`}
                    style={{ width: `${Math.max(0, Math.min(100, Number(item.val || 0)))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SpotlightHero>
  );
}
