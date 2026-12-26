import { motion } from 'framer-motion';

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
}) {
  const iconStyles = {
    emerald: 'bg-[#EEF9F0] text-[#1B4332] ring-[#D8F3DC]',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200/80',
    sky: 'bg-sky-50 text-sky-700 ring-sky-200/80',
    rose: 'bg-rose-50 text-rose-700 ring-rose-200/80',
    violet: 'bg-violet-50 text-violet-700 ring-violet-200/80',
  };

  const accentTop = {
    emerald: 'bg-[#2D6A4F]',
    amber: 'bg-amber-500',
    sky: 'bg-sky-500',
    rose: 'bg-rose-500',
    violet: 'bg-violet-500',
  };

  const badgeStyles = {
    neutral: 'bg-[#F2F5F3] text-[#4B5D55]',
    success: 'bg-[#EEF9F0] text-[#1B4332] border border-[#B7E4C7]',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200/80',
    danger: 'bg-rose-50 text-rose-700 border border-rose-200/80',
    info: 'bg-sky-50 text-sky-700 border border-sky-200/80',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2 }}
      className="relative overflow-hidden bg-white rounded-2xl border border-[#E3E8E5] p-5 shadow-[0_1px_2px_rgba(27,67,50,0.04),0_4px_14px_rgba(27,67,50,0.03)] hover:border-[#B7E4C7] hover:shadow-[0_8px_24px_rgba(27,67,50,0.09)] transition-colors"
    >
      <span
        className={`absolute inset-x-0 top-0 h-[3px] ${accentTop[tone] || accentTop.emerald}`}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12.5px] font-medium text-[#54675F] tracking-tight">{label}</p>
          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-[26px] font-bold tracking-tight text-[#12211B] tabular-nums leading-none">
              {value}
            </span>
            {unit && (
              <span className="text-sm font-medium text-[#61736B]">{unit}</span>
            )}
          </div>
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ring-1 shrink-0 ${
              iconStyles[tone] || iconStyles.emerald
            }`}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        )}
      </div>

      {(sublabel || badge) && (
        <div className="mt-3.5 pt-3 border-t border-[#F0F4F2] flex items-center justify-between gap-2 flex-wrap">
          {sublabel ? (
            <span className="text-xs text-[#61736B] truncate">{sublabel}</span>
          ) : (
            <span />
          )}
          {badge && (
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                badgeStyles[badgeTone] || badgeStyles.neutral
              }`}
            >
              {badge}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
