import { Zap, Droplets, Recycle, FlaskConical, Radio } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export function LivePill({ label = 'LIVE BACKEND' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF9F0] border border-[#B7E4C7] px-2 py-0.5 text-[10px] font-bold text-[#1B4332] whitespace-nowrap">
      <Radio className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function DemoPill({ label = 'DEMO SCORES' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800 whitespace-nowrap">
      <FlaskConical className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function AchievementBadge({ name }) {
  const lower = String(name || '').toLowerCase();
  if (lower.includes('energy') || lower.includes('eco champion')) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
        <Zap className="w-3 h-3 text-amber-600 shrink-0" aria-hidden="true" />
        {name}
      </span>
    );
  }
  if (lower.includes('water')) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200 whitespace-nowrap">
        <Droplets className="w-3 h-3 text-sky-600 shrink-0" aria-hidden="true" />
        {name}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF9F0] text-[#1B4332] border border-[#B7E4C7] whitespace-nowrap">
      <Recycle className="w-3 h-3 text-[#2D6A4F] shrink-0" aria-hidden="true" />
      {name || 'Waste Warrior'}
    </span>
  );
}

export function ScoreProgressBar({ value = 0, tone = 'emerald', label, showValue = true }) {
  const pct = Math.max(0, Math.min(100, Number(value || 0)));
  const barCls = {
    emerald: 'bg-[#2D6A4F]',
    amber: 'bg-amber-500',
    sky: 'bg-sky-500',
    violet: 'bg-violet-500',
  }[tone] || 'bg-[#2D6A4F]';

  return (
    <div className="space-y-1 w-full min-w-[90px]">
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-[10.5px]">
          {label && <span className="font-medium text-[#54675F]">{label}</span>}
          {showValue && (
            <span className="font-bold tabular-nums text-[#12211B]">
              {Math.round(pct * 10) / 10}
            </span>
          )}
        </div>
      )}
      <div className="h-2 rounded-full bg-[#EDF1EF] overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', barCls)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
