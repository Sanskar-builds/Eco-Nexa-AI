import { cn } from '../../lib/utils.js';

/**
 * Shared independent series / branch selector bar.
 * - Normal click isolates ONLY that single series/branch.
 * - Ctrl / Cmd / Shift + click toggles multi-selection intentionally.
 * - Clicking "All" (or clicking the sole active series) shows all series again.
 */
export function toggleIndependentSelection(prevSelected, id, allIds, event) {
  const isMulti = Boolean(event?.ctrlKey || event?.metaKey || event?.shiftKey);
  if (id === '__ALL__') return [...allIds];

  if (isMulti) {
    if (prevSelected.includes(id)) {
      const next = prevSelected.filter((x) => x !== id);
      return next.length > 0 ? next : [...allIds];
    }
    return [...prevSelected, id];
  }

  // Single-click: isolate strictly this one series (unless already the sole one)
  if (prevSelected.length === 1 && prevSelected[0] === id) {
    return [...allIds];
  }
  return [id];
}

export function SeriesFilterBar({
  items = [],
  selectedIds = [],
  onSelect,
  allLabel = 'All',
  className = '',
}) {
  const allIds = items.map((it) => it.id);
  const allActive =
    selectedIds.length === 0 || selectedIds.length === allIds.length;

  return (
    <div
      className={cn('flex flex-wrap items-center gap-1.5', className)}
      role="group"
      aria-label="Filter chart series"
    >
      <button
        type="button"
        aria-pressed={allActive}
        onClick={(e) => onSelect?.('__ALL__', e)}
        className={cn(
          'rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold transition-all',
          allActive
            ? 'border-[var(--accent)] bg-[var(--bg-accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border-subtle)] bg-black/25 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        )}
      >
        {allLabel}
      </button>

      {items.map((item) => {
        const isOnlyOrIncluded =
          selectedIds.length === allIds.length
            ? false
            : selectedIds.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={isOnlyOrIncluded}
            title={`Click to view only ${item.label}. Hold Ctrl/Shift to select multiple.`}
            onClick={(e) => onSelect?.(item.id, e)}
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold transition-all"
            style={{
              borderColor: isOnlyOrIncluded ? item.color : 'var(--border-subtle)',
              backgroundColor: isOnlyOrIncluded ? `${item.color}22` : 'rgba(0,0,0,0.22)',
              color: isOnlyOrIncluded ? item.color : 'var(--text-secondary)',
              boxShadow: isOnlyOrIncluded ? `0 0 12px ${item.color}30` : 'none',
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
