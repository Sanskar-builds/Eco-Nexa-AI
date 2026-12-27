import { useEffect, useMemo } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { GlassBubbleCard } from '../liquid-glass/GlassBubbleCard.jsx';

function CountUpValue({ value }) {
  const parsed = useMemo(() => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return { prefix: '', suffix: '', number: value, decimals: String(value).split('.')[1]?.length || 0 };
    }
    const text = String(value ?? '');
    const match = text.match(/^(.*?)(-?\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!match) return null;
    return {
      prefix: match[1],
      suffix: match[3],
      number: Number(match[2].replaceAll(',', '')),
      decimals: match[2].split('.')[1]?.length || 0,
    };
  }, [value]);
  const motionValue = useMotionValue(0);
  const reducedMotion = useReducedMotion();
  const display = useTransform(motionValue, (current) => {
    if (!parsed) return String(value ?? '');
    const formatted = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: parsed.decimals,
      maximumFractionDigits: parsed.decimals,
    }).format(current);
    return `${parsed.prefix}${formatted}${parsed.suffix}`;
  });

  useEffect(() => {
    if (!parsed) return undefined;
    if (reducedMotion) {
      motionValue.set(parsed.number);
      return undefined;
    }
    const controls = animate(motionValue, parsed.number, {
      duration: 0.65,
      ease: 'easeOut',
    });
    return () => controls.stop();
  }, [motionValue, parsed, reducedMotion]);

  if (!parsed) return <span>{String(value ?? '')}</span>;
  return <motion.span aria-label={String(value)}>{display}</motion.span>;
}

export function StatCard({
  label,
  value,
  unit,
  sublabel,
  icon: Icon,
  tone = 'emerald',
  badge,
  badgeTone = 'neutral',
  delay = 0,
  loading = false,
  onClick,
}) {
  const iconStyles = {
    emerald: 'bg-[#211A35] text-[#7C3AED] ring-[#2E1F4D]',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200/80',
    sky: 'bg-sky-50 text-sky-700 ring-sky-200/80',
    rose: 'bg-rose-50 text-rose-700 ring-rose-200/80',
    violet: 'bg-violet-50 text-violet-700 ring-violet-200/80',
  };
  const accentTop = {
    emerald: 'bg-[#7C3AED]',
    amber: 'bg-amber-500',
    sky: 'bg-sky-500',
    rose: 'bg-rose-500',
    violet: 'bg-violet-500',
  };
  const badgeStyles = {
    neutral: 'bg-[#1B1B30] text-[#94A3B8]',
    success: 'bg-[#211A35] text-[#7C3AED] border border-[#A78BFA]',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200/80',
    danger: 'bg-rose-50 text-rose-700 border border-rose-200/80',
    info: 'bg-sky-50 text-sky-700 border border-sky-200/80',
  };

  return (
    <GlassBubbleCard
      interactive
      onClick={onClick}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(delay, 0.2), ease: 'easeOut' }}
      className="p-5"
      aria-busy={loading}
    >
      <span className={`absolute inset-x-0 top-0 h-[3px] -mx-5 -mt-5 ${accentTop[tone] || accentTop.emerald}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-medium text-[#94A3B8] tracking-tight">{label}</p>
          {loading ? (
            <div className="mt-2 h-7 w-28 rounded-md bg-[#25253A] animate-pulse" aria-label={`Loading ${label}`} />
          ) : (
            <div className="mt-2 flex items-baseline gap-1.5 flex-wrap" aria-live="polite">
              <span className="text-[26px] font-bold tracking-tight text-[#F8FAFC] tabular-nums leading-none">
                <CountUpValue value={value} />
              </span>
              {unit && <span className="text-sm font-medium text-[#94A3B8]">{unit}</span>}
            </div>
          )}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ring-1 shrink-0 ${iconStyles[tone] || iconStyles.emerald}`}>
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        )}
      </div>
      {(sublabel || badge) && (
        <div className="mt-3.5 pt-3 border-t border-[#25253A] flex items-center justify-between gap-2 flex-wrap">
          {sublabel ? <span className="text-xs text-[#94A3B8] truncate">{sublabel}</span> : <span />}
          {badge && <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${badgeStyles[badgeTone] || badgeStyles.neutral}`}>{badge}</span>}
        </div>
      )}
    </GlassBubbleCard>
  );
}
