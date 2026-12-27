import { Plus, Check, RotateCcw } from 'lucide-react';
import { Modal } from '../ui/Modal.jsx';
import { cn } from '../../lib/utils.js';

/**
 * Catalog dialog for adding/removing optional widgets on the Admin Dashboard.
 */
export function WidgetCatalogModal({
  open,
  onClose,
  catalog = [],
  activeIds = [],
  onToggle,
  onReset,
}) {
  const activeSet = new Set(activeIds);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Customize Dashboard Widgets"
      subtitle={`Showing ${activeIds.length} of ${catalog.length} widgets. Changes save automatically in your browser.`}
      size="lg"
    >
      <div className="space-y-2.5">
        {catalog.map((item) => {
          const Icon = item.icon;
          const isActive = activeSet.has(item.id);
          return (
            <div
              key={item.id}
              className={cn(
                'flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors',
                isActive
                  ? 'bg-[#211A35]/60 border-[#A78BFA]'
                  : 'bg-[#151525] border-[#29293E]'
              )}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border',
                    isActive
                      ? 'bg-[#2E1F4D] text-[#7C3AED] border-[#C4B5FD]'
                      : 'bg-white text-[#94A3B8] border-[#29293E]'
                  )}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-[#F8FAFC] truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-0.5 leading-snug">
                    {item.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggle?.(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors shrink-0',
                  isActive
                    ? 'bg-[#7C3AED] text-white border-[#7C3AED] hover:bg-[#5B21B6]'
                    : 'bg-white text-[#7C3AED] border-[#47475D] hover:bg-[#211A35]'
                )}
              >
                {isActive ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Added
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-5 pt-4 border-t border-[#25253A] flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            onReset?.();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#34344A] bg-white px-3.5 py-2 text-xs font-semibold text-[#94A3B8] hover:bg-[#0B0B14] hover:text-[#7C3AED] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Default Layout
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#5B21B6] px-4 py-2 text-xs font-bold text-white transition-colors"
        >
          Done
        </button>
      </div>
    </Modal>
  );
}
