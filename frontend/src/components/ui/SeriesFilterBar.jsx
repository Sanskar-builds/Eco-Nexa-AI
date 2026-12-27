import { cn } from '../../lib/utils.js';

/**
 * Resolves a strict single-select radio value against valid IDs.
 * Guarantees exactly one series/colour is active at any time.
 */
export function resolveSingleSelection(selectedId, validIds = []) {
  if (validIds.includes(selectedId)) return selectedId;
  return validIds[0] || '';
}

/**
 * Strict single-select radio bar for charts and branch filters.
 * - Exactly ONE colour/series is displayed at any time.
 * - Clicking another colour immediately replaces the previously selected colour.
 * - No "All" mode and no multi-select checkboxes.
 */
export function SeriesFilterBar({
  items = [],
  selectedId,
  onSelect,
  ariaLabel = 'Select chart series',
  className = '',
}) {
  if (!items.length) return null;
  const activeId = items.some((it) => it.id === selectedId) ? selectedId : items[0].id;

  return (
    <div
      className={cn('flex flex-wrap items-center gap-1.5', className)}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            title={`Show only ${item.label}`}
            onClick={() => onSelect?.(item.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[var(--accent)]',
              isActive ? 'scale-[1.03] font-bold' : 'opacity-70 hover:opacity-100'
            )}
            style={{
              borderColor: isActive ? item.color : 'var(--border-subtle)',
              backgroundColor: isActive ? `${item.color}28` : 'rgba(0,0,0,0.28)',
              color: isActive ? item.color : 'var(--text-secondary)',
              boxShadow: isActive ? `0 0 12px ${item.color}38` : 'none',
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 transition-transform"
              style={{
                backgroundColor: item.color,
                boxShadow: isActive ? `0 0 8px ${item.color}` : 'none',
              }}
              aria-hidden="true"
            />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
