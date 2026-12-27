import { cn } from '../../lib/utils.js';

/** A single accessible tab; pair with a tablist and matching tabpanel. */
export function GlassTab({ id, panelId, selected = false, onSelect, children, className, ...props }) {
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-controls={panelId}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      className={cn('glass-tab rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none', selected && 'glass-tab--selected', className)}
      {...props}
    >{children}</button>
  );
}

