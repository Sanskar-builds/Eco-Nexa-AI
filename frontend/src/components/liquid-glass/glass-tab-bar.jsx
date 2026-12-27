export function GlassTabBar({ ariaLabel = 'Tabs', value, onValueChange, tabs = [] }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#29293E] bg-[#151525]/90 p-1 backdrop-blur-md"
    >
      {tabs.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            id={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={tab.panelId}
            onClick={() => onValueChange?.(tab.value)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
              active
                ? 'bg-[#7C3AED] text-white shadow-sm'
                : 'text-[#CBD5E1] hover:bg-white/5 hover:text-white'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
