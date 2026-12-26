import { useTheme } from '../../context/ThemeContext.jsx';
import { Award, Gift, Printer, Zap, Droplets, Recycle } from 'lucide-react';
import { REWARDS_HISTORY } from '../../data/leaderboardDemoData.js';
import { formatNumber } from '../../lib/format.js';
import { Card, CardHeader } from '../ui/Card.jsx';
import { DataTable } from '../ui/DataTable.jsx';
import { secondaryBtnClass } from '../ui/EmptyState.jsx';
import { AchievementBadge, DemoPill, LivePill } from './LeaderboardBadges.jsx';

const BADGE_SHOWCASE = [
  {
    name: 'Energy Champion',
    icon: Zap,
    tone: 'bg-amber-50 border-amber-200 text-amber-800',
    desc: 'Awarded for top electricity reduction against baseline targets.',
  },
  {
    name: 'Water Saver',
    icon: Droplets,
    tone: 'bg-sky-50 border-sky-200 text-sky-800',
    desc: 'Awarded for lowest water wastage and rapid leakage reporting.',
  },
  {
    name: 'Waste Warrior',
    icon: Recycle,
    tone: 'bg-[#EEF9F0] border-[#B7E4C7] text-[#1B4332]',
    desc: 'Awarded for highest wet/dry segregation and recycling diversion.',
  },
];

export function CertificatesRewardsPanel({ rewards = [], champion, isDemo = false }) {
  const { isDark } = useTheme();
  return (
    <div className="space-y-5">
      {/* 3 Core Badges Showcase */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {BADGE_SHOWCASE.map((b) => {
          const Icon = b.icon;
          return (
            <Card key={b.name} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border ${b.tone}`}>
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <AchievementBadge name={b.name} />
              </div>
              <p className="text-xs text-[#4B5D55] leading-relaxed">{b.desc}</p>
            </Card>
          );
        })}
      </div>

      {/* Printable Certificate Preview */}
      {champion && (
        <Card
          className={`p-6 sm:p-8 border-2 relative overflow-hidden ${
            isDark
              ? '!border-[#2E7256] bg-[#11211b]'
              : 'border-[#B7E4C7] bg-gradient-to-br from-[#F9FCFA] via-white to-[#EEF9F0]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 no-print">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#1B4332]" aria-hidden="true" />
              <span className="text-sm font-bold text-[#12211B]">Green Certificate Preview</span>
              {isDemo ? <DemoPill label="DEMO CERTIFICATE" /> : <LivePill label="BACKEND WINNER" />}
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className={secondaryBtnClass}
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print Certificate
            </button>
          </div>

          <div
            className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center space-y-2 ${
              isDark
                ? 'border-[#52B788]/55 bg-[#162A22]'
                : 'border-[#2D6A4F]/50 bg-white/80'
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#2D6A4F]">
              Eco-Nexa AI · Sustainability Excellence Certificate
            </p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#12211B] tracking-tight pt-1">
              {champion.department_name}
            </h3>
            <p className="text-xs text-[#54675F]">
              {champion.class_or_room} · Official Score:{' '}
              <strong className="text-[#1B4332] tabular-nums">
                {formatNumber(champion.total_eco_score, 1)} / 100
              </strong>
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              <AchievementBadge name={champion.badge} />
            </div>
            <p className="text-xs text-[#61736B] pt-2">
              Recognized for: <strong>{champion.reward_title || 'Monthly Green Trophy'}</strong>
            </p>
          </div>
        </Card>
      )}

      {/* Live Backend Rewards Table */}
      <DataTable
        title="Rewards & Achievement Badges"
        subtitle={
          isDemo
            ? 'Weekly competition demo rewards — backend scores live on Monthly tab'
            : 'Returned live by GET /api/rankings/rewards'
        }
        icon={Gift}
        iconTone="amber"
        action={isDemo ? <DemoPill label="DEMO" /> : <LivePill label="LIVE" />}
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

      {/* Past Winners History (DEMO) */}
      <Card>
        <CardHeader
          title="Past Winners & Rewards Archive"
          subtitle="Historical recognition log (clearly labelled demo records)"
          icon={Award}
          iconTone="emerald"
          action={<DemoPill label="DEMO HISTORY" />}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {REWARDS_HISTORY.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#E3E8E5] bg-[#F8FAF9] p-3.5 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-[10.5px] font-bold text-[#2D6A4F]">{item.period}</p>
                <p className="text-xs font-bold text-[#12211B] truncate">{item.winner}</p>
                <p className="text-[11px] text-[#61736B] truncate">{item.reward}</p>
              </div>
              <div className="text-right space-y-1 shrink-0">
                <p className="text-base font-extrabold tabular-nums text-[#1B4332]">
                  {formatNumber(item.score, 1)}
                </p>
                <AchievementBadge name={item.badge} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
