import { Zap, Droplets, Recycle, FlaskConical, Radio } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export function LivePill({ label = 'LIVE BACKEND' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#211A35] border border-[#A78BFA] px-2 py-0.5 text-[10px] font-bold text-[#7C3AED] whitespace-nowrap">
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
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#211A35] text-[#7C3AED] border border-[#A78BFA] whitespace-nowrap">
      <Recycle className="w-3 h-3 text-[#7C3AED] shrink-0" aria-hidden="true" />
      {name || 'Waste Warrior'}
    </span>
  );
}

export function ScoreProgressBar({ value = 0, tone = 'emerald', label, showValue = true }) {
  const pct = Math.max(0, Math.min(100, Number(value || 0)));
  const barCls = {
    emerald: 'bg-[#8B5CF6]',
    amber: 'bg-amber-400',
    sky: 'bg-[#38BDF8]',
    violet: 'bg-violet-400',
  }[tone] || 'bg-[#8B5CF6]';

  return (
    <div className="space-y-1 w-full min-w-[90px]">
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-[10.5px]">
          {label && <span className="font-medium text-[#94A3B8]">{label}</span>}
          {showValue && (
            <span className="font-bold tabular-nums text-[#F8FAFC]">
              {Math.round(pct * 10) / 10}
            </span>
          )}
        </div>
      )}
      <div className="h-2 rounded-full bg-[#25253A] overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', barCls)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
