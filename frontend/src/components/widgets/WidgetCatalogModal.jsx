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
                  ? 'bg-[#EEF9F0]/60 border-[#B7E4C7]'
                  : 'bg-[#F8FAF9] border-[#E3E8E5]'
              )}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border',
                    isActive
                      ? 'bg-[#D8F3DC] text-[#1B4332] border-[#95D5B2]'
                      : 'bg-white text-[#61736B] border-[#E3E8E5]'
                  )}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-[#12211B] truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#61736B] mt-0.5 leading-snug">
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
                    ? 'bg-[#1B4332] text-white border-[#1B4332] hover:bg-[#133124]'
                    : 'bg-white text-[#1B4332] border-[#CBD8D1] hover:bg-[#EEF9F0]'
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

      <div className="mt-5 pt-4 border-t border-[#EDF1EF] flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            onReset?.();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4DDD8] bg-white px-3.5 py-2 text-xs font-semibold text-[#4B5D55] hover:bg-[#F5F7F6] hover:text-[#1B4332] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Default Layout
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] hover:bg-[#133124] px-4 py-2 text-xs font-bold text-white transition-colors"
        >
          Done
        </button>
      </div>
    </Modal>
  );
}
