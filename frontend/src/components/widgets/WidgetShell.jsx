import { GripVertical, X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

/**
 * Wrapper for dashboard grid widgets.
 * When `editing` is false, renders the child card cleanly full-bleed.
 * When `editing` is true, shows a compact Forest Green drag handle bar and remove control.
 */
export function WidgetShell({
  title,
  editing = false,
  onRemove,
  children,
  className = '',
}) {
  return (
    <div
      className={cn(
        'h-full w-full flex flex-col min-h-0 rounded-2xl transition-shadow',
        editing &&
          'ring-2 ring-dashed ring-[#52B788]/75 shadow-[0_8px_24px_rgba(27,67,50,0.08)] bg-white/60 dark:bg-[#11211b]/60',
        className
      )}
    >
      {editing && (
        <div
          className="widget-drag-handle shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 rounded-t-2xl bg-[#EEF9F0] border-b border-dashed border-[#95D5B2] text-[#1B4332] cursor-grab active:cursor-grabbing select-none"
          title="Drag to rearrange widget"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <GripVertical className="w-3.5 h-3.5 shrink-0 text-[#2D6A4F]" aria-hidden="true" />
            <span className="text-[11px] font-bold tracking-tight truncate">
              {title}
            </span>
          </div>
          {onRemove && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              aria-label={`Remove ${title} widget`}
              title="Hide widget"
              className="p-0.5 rounded-md text-[#4B5D55] hover:bg-rose-100 hover:text-rose-700 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      <div
        className={cn(
          'flex-1 min-h-0 w-full flex flex-col',
          editing && 'pointer-events-none select-none overflow-hidden rounded-b-2xl'
        )}
      >
        {children}
      </div>
    </div>
  );
}
