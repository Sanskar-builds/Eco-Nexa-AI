export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-[#E3E8E5] shadow-[0_1px_2px_rgba(27,67,50,0.04),0_4px_14px_rgba(27,67,50,0.03)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, icon: Icon, iconTone = 'emerald' }) {
  const toneMap = {
    emerald: 'bg-[#EEF9F0] text-[#1B4332] ring-1 ring-[#D8F3DC]',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
    sky: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/70',
    violet: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70',
    slate: 'bg-[#F2F5F3] text-[#4B5D55] ring-1 ring-[#E3E8E5]',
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
          <h3 className="text-[15px] font-semibold text-[#12211B] tracking-tight truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-[#61736B] mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}
