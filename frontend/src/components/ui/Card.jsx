export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-[#29293E] shadow-[0_1px_2px_rgba(124,58,237,0.04),0_4px_14px_rgba(124,58,237,0.03)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, icon: Icon, iconTone = 'emerald' }) {
  const toneMap = {
    emerald: 'bg-[#211A35] text-[#7C3AED] ring-1 ring-[#2E1F4D]',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
    sky: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/70',
    violet: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70',
    slate: 'bg-[#1B1B30] text-[#94A3B8] ring-1 ring-[#29293E]',
  };

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${toneMap[iconTone] || toneMap.emerald}`}>
            <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-[#F8FAFC] tracking-tight truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-[#94A3B8] mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}
