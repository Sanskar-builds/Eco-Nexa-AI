import { cn } from '../../lib/utils.js';

/** A single accessible tab; pair with a tablist and matching tabpanel. */
export function GlassTab({ id, panelId, selected = false, onSelect, onKeyDown, children, className, ...props }) {
  const handleKeyDown = (event) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [...(event.currentTarget.closest('[role="tablist"]')?.querySelectorAll('[role="tab"]') ?? [])];
    if (!tabs.length) return;
    event.preventDefault();
    const current = tabs.indexOf(event.currentTarget);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
      : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next]?.focus();
    tabs[next]?.click();
  };
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-controls={panelId}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      className={cn('glass-tab rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none', selected && 'glass-tab--selected', className)}
      {...props}
    >{children}</button>
  );
}

