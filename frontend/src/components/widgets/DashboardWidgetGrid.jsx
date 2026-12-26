import { useEffect, useMemo, useRef } from 'react';
import { ResponsiveGridLayout, useContainerWidth, verticalCompactor } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import {
  GRID_BREAKPOINTS,
  GRID_COLS,
  GRID_MARGIN,
  GRID_ROW_HEIGHT,
} from '../../lib/dashboardWidgets.js';
import { cn } from '../../lib/utils.js';
import { WidgetShell } from './WidgetShell.jsx';

/**
 * Matches react-grid-layout's exact getBreakpointFromWidth rule (strict `>`).
 */
export function getBreakpointForWidth(width) {
  if (width > GRID_BREAKPOINTS.lg) return 'lg';
  if (width > GRID_BREAKPOINTS.md) return 'md';
  if (width > GRID_BREAKPOINTS.sm) return 'sm';
  if (width > GRID_BREAKPOINTS.xs) return 'xs';
  return 'xxs';
}

/**
 * Always-mounted responsive grid wrapper so `useContainerWidth()` attaches its
 * ResizeObserver to a real DOM element on first mount (even if parent shows a loader first).
 */
export function DashboardWidgetGrid({
  activeItems,
  layouts,
  editing,
  onPersistLayout,
  onRemoveWidget,
  renderWidgetContent,
}) {
  const { width, containerRef, measureWidth } = useContainerWidth({
    measureBeforeMount: false,
    initialWidth: 960,
    debounceTimeout: 0,
  });

  const activeBreakpoint = useMemo(() => getBreakpointForWidth(width), [width]);
  const bpRef = useRef(activeBreakpoint);

  useEffect(() => {
    bpRef.current = activeBreakpoint;
  }, [activeBreakpoint]);

  // Extra safety: re-measure once mounted & on window resize / sidebar transition
  useEffect(() => {
    const raf = requestAnimationFrame(() => measureWidth());
    const onResize = () => measureWidth();
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [measureWidth]);

  // Also ensure the grid uses exact current container width >= 1px
  const safeWidth = Math.max(240, width || 240);

  return (
    <div ref={containerRef} className="w-full min-w-0 overflow-x-clip">
      <ResponsiveGridLayout
        width={safeWidth}
        breakpoint={activeBreakpoint}
        className={cn('eco-widget-grid', editing && 'widget-editing')}
        layouts={layouts}
        breakpoints={GRID_BREAKPOINTS}
        cols={GRID_COLS}
        margin={GRID_MARGIN}
        containerPadding={[0, 0]}
        rowHeight={GRID_ROW_HEIGHT}
        compactor={verticalCompactor}
        dragConfig={{
          enabled: editing,
          handle: '.widget-drag-handle',
          threshold: 4,
          allowMobileScroll: true,
        }}
        resizeConfig={{
          enabled: editing,
          handles: ['se'],
        }}
        onBreakpointChange={(bp) => {
          bpRef.current = bp;
        }}
        onDragStop={(layout) => {
          onPersistLayout(bpRef.current || activeBreakpoint, layout);
        }}
        onResizeStop={(layout) => {
          onPersistLayout(bpRef.current || activeBreakpoint, layout);
        }}
      >
        {activeItems.map((widget) => (
          <div key={widget.id} className="min-w-0">
            <WidgetShell
              title={widget.title}
              editing={editing}
              onRemove={() => onRemoveWidget(widget.id)}
            >
              {renderWidgetContent(widget.id)}
            </WidgetShell>
          </div>
        ))}
      </ResponsiveGridLayout>
    </div>
  );
}
