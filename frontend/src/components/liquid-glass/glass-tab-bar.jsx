import { useId, useMemo, useRef } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { cn } from '../../lib/utils.js';

/**
 * Theme-aware, draggable Liquid Glass tab bar.
 * tabs: [{ value, label, icon?, panelId? }]
 * value/onValueChange make selection controlled by the existing page state.
 */
export function GlassTabBar({ tabs = [], value, onValueChange, ariaLabel = 'Sections', className }) {
  const generatedId = useId();
  const listRef = useRef(null);
  const tabRefs = useRef(new Map());
  const dragOriginXRef = useRef(null);
  const suppressClickRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const selectedValue = useMemo(
    () => tabs.some((tab) => tab.value === value) ? value : tabs[0]?.value,
    [tabs, value],
  );

  if (!tabs.length) return null;

  const moveSelection = (nextIndex) => {
    const index = (nextIndex + tabs.length) % tabs.length;
    const nextTab = tabs[index];
    onValueChange?.(nextTab.value);
    tabRefs.current.get(nextTab.value)?.focus();
  };

  return (
    <LayoutGroup id={`glass-tab-bar-${generatedId}`}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        className={cn('glass-tab-bar inline-flex max-w-full items-center gap-1.5 overflow-hidden rounded-2xl border p-1.5', className)}
      >
        {tabs.map((tab, index) => {
          const selected = tab.value === selectedValue;
          const tabId = tab.id || `glass-tab-${generatedId}-${String(tab.value).replace(/[^a-z\d_-]/gi, '-')}`;
          const panelId = tab.panelId || `${tabId}-panel`;
          return (
            <motion.button
              key={tab.value}
              ref={(node) => {
                if (node) tabRefs.current.set(tab.value, node);
                else tabRefs.current.delete(tab.value);
              }}
              type="button"
              role="tab"
              id={tabId}
              aria-controls={panelId}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              drag={selected && !reducedMotion ? 'x' : false}
              dragConstraints={listRef}
              dragElastic={0.16}
              dragMomentum={false}
              dragSnapToOrigin
              whileDrag={reducedMotion ? undefined : { scaleX: 1.075, scaleY: 1.035, zIndex: 3 }}
              transition={{ type: 'spring', stiffness: 520, damping: 36, mass: 0.65 }}
              onClick={() => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false;
                  return;
                }
                onValueChange?.(tab.value);
              }}
              onDragStart={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                dragOriginXRef.current = rect.left + rect.width / 2;
              }}
              onDragEnd={(event, info) => {
                const offsetX = info.offset?.x ?? 0;
                const targetX = (dragOriginXRef.current ?? info.point?.x ?? event.clientX) + offsetX;
                const dragged = Math.abs(offsetX) > 16;
                const candidates = dragged ? tabs.filter((candidate) => candidate.value !== selectedValue) : tabs;
                const closest = candidates.reduce((best, candidate) => {
                  const rect = tabRefs.current.get(candidate.value)?.getBoundingClientRect();
                  const bestRect = tabRefs.current.get(best.value)?.getBoundingClientRect();
                  if (!rect) return best;
                  if (!bestRect || Math.abs(rect.left + rect.width / 2 - targetX) < Math.abs(bestRect.left + bestRect.width / 2 - targetX)) return candidate;
                  return best;
                }, candidates[0] || tabs[0]);
                dragOriginXRef.current = null;
                if (dragged) {
                  suppressClickRef.current = true;
                  onValueChange?.(closest.value);
                  window.setTimeout(() => { suppressClickRef.current = false; }, 0);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') { event.preventDefault(); moveSelection(index + 1); }
                else if (event.key === 'ArrowLeft') { event.preventDefault(); moveSelection(index - 1); }
                else if (event.key === 'Home') { event.preventDefault(); moveSelection(0); }
                else if (event.key === 'End') { event.preventDefault(); moveSelection(tabs.length - 1); }
              }}
              className={cn('glass-tab-bar__tab relative z-[1] inline-flex min-h-10 shrink-0 touch-pan-y select-none items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-semibold outline-none sm:px-4 sm:text-sm', selected && 'glass-tab-bar__tab--selected')}
            >
              {selected && (
                <motion.span
                  layoutId={`glass-tab-bar-active-${generatedId}`}
                  aria-hidden="true"
                  className="glass-tab-bar__active absolute inset-0 z-0 rounded-xl"
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 440, damping: 34 }}
                />
              )}
              {tab.icon && <span aria-hidden="true" className="glass-tab-bar__icon relative z-[1] inline-flex shrink-0">{tab.icon}</span>}
              <span className="relative z-[1] whitespace-nowrap">{tab.label}</span>
            </motion.button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

