import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Building2 } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../ui/SeriesFilterBar.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { formatNumber } from '../../lib/format.js';

const SERIES_META = {
  wet: {
    id: 'wet',
    label: 'Wet (kg)',
    shortLabel: 'Wet',
    filterLabel: 'Green · Wet (kg)',
    color: '#20D6A0',
    gradient: 'linear-gradient(180deg, #E7BF79 0%, #34E0AE 32%, #0E9A74 100%)',
    highlight: 'rgba(247, 234, 200, 0.55)',
    glow: 'rgba(32, 214, 160, 0.34)',
    glowActive: 'rgba(231, 191, 121, 0.42)',
    border: 'rgba(231, 191, 121, 0.42)',
  },
  dry: {
    id: 'dry',
    label: 'Dry (kg)',
    shortLabel: 'Dry',
    filterLabel: 'Yellow · Dry (kg)',
    color: '#E7BF79',
    gradient: 'linear-gradient(180deg, #F6E5C0 0%, #E7BF79 44%, #A87B22 100%)',
    highlight: 'rgba(255, 248, 228, 0.6)',
    glow: 'rgba(231, 191, 121, 0.30)',
    glowActive: 'rgba(246, 229, 192, 0.46)',
    border: 'rgba(246, 229, 192, 0.48)',
  },
  recyclable: {
    id: 'recyclable',
    label: 'Recyclable (kg)',
    shortLabel: 'Recyclable',
    filterLabel: 'Pink · Recyclable (kg)',
    color: '#C4B5FD',
    gradient: 'linear-gradient(180deg, #E9C1CA 0%, #C4B5FD 42%, #7661C9 100%)',
    highlight: 'rgba(248, 234, 240, 0.58)',
    glow: 'rgba(196, 181, 253, 0.32)',
    glowActive: 'rgba(233, 193, 202, 0.46)',
    border: 'rgba(233, 193, 202, 0.48)',
  },
};

function computeNiceMax(value) {
  if (value <= 0) return 10;
  const rough = value * 1.15;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalized = rough / magnitude;
  if (normalized <= 1.2) return 1.2 * magnitude;
  if (normalized <= 1.5) return 1.5 * magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 2.5) return 2.5 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  return 10 * magnitude;
}

export function DepartmentWasteBarChart({
  data = [],
  departments = [],
  selectedSeries = 'wet',
  onSelectSeries,
  loading = false,
  className = '',
}) {
  const reducedMotion = useReducedMotion();
  const [hoveredDept, setHoveredDept] = useState(null);
  const [grown, setGrown] = useState(false);
  const rafIdsRef = useRef([]);

  const meta = SERIES_META[selectedSeries] || SERIES_META.wet;

  const deptNameMap = useMemo(() => {
    const map = new Map();
    departments.forEach((d) => map.set(d.code, d.name));
    return map;
  }, [departments]);

  const rows = useMemo(
    () =>
      data.map((row) => ({
        dept: row.dept,
        fullName: deptNameMap.get(row.dept) || row.dept,
        value: Math.max(0, Number(row[selectedSeries] || 0)),
      })),
    [data, deptNameMap, selectedSeries]
  );

  // Signature changes ONLY when actual backend values or selected stream change
  const dataSignature = useMemo(
    () => `${selectedSeries}|${rows.map((r) => `${r.dept}:${r.value}`).join(',')}`,
    [rows, selectedSeries]
  );

  useEffect(() => {
    rafIdsRef.current.forEach((id) => window.cancelAnimationFrame(id));
    rafIdsRef.current = [];

    if (loading || rows.length === 0) {
      setGrown(false);
      return undefined;
    }

    if (reducedMotion) {
      setGrown(true);
      return undefined;
    }

    // Trigger clean reset → next paint grow-from-zero animation
    setGrown(false);
    const id1 = window.requestAnimationFrame(() => {
      const id2 = window.requestAnimationFrame(() => {
        setGrown(true);
      });
      rafIdsRef.current.push(id2);
    });
    rafIdsRef.current.push(id1);

    return () => {
      rafIdsRef.current.forEach((id) => window.cancelAnimationFrame(id));
      rafIdsRef.current = [];
    };
  }, [dataSignature, loading, reducedMotion, rows.length]);

  const maxVal = useMemo(
    () => computeNiceMax(rows.reduce((m, r) => Math.max(m, r.value), 0)),
    [rows]
  );

  const ticks = useMemo(() => {
    const step = maxVal / 4;
    return [4, 3, 2, 1, 0].map((i) => +(step * i).toFixed(step < 1 ? 1 : 0));
  }, [maxVal]);

  const totalSeriesKg = useMemo(
    () => rows.reduce((sum, r) => sum + r.value, 0),
    [rows]
  );

  return (
    <Card className={`flex flex-col ${className}`}>
      <CardHeader
        title="Department-wise Waste Generation"
        subtitle="Live wet, dry & recyclable volumes (kg) from GET /api/waste"
        icon={Building2}
        iconTone="emerald"
        action={
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold tabular-nums"
            style={{
              borderColor: 'rgba(231, 191, 121, 0.35)',
              backgroundColor: 'rgba(231, 191, 121, 0.1)',
              color: '#F2DFA8',
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: meta.color, boxShadow: `0 0 8px ${meta.color}` }}
              aria-hidden="true"
            />
            {formatNumber(totalSeriesKg, 1)} kg
          </span>
        }
      />

      {loading ? (
        <div className="h-[275px] flex items-end gap-4 px-8 pb-8 pt-6">
          {[55, 78, 42, 66].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-xl bg-gradient-to-t from-[#20D6A0]/10 to-[#E7BF79]/20 animate-pulse"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="h-[275px] flex items-center justify-center">
          <EmptyState
            icon={Building2}
            title="No waste records"
            description="Log a waste entry or clear filters."
          />
        </div>
      ) : (
        <div className="relative flex flex-col h-[275px] pt-3 pb-1">
          {/* Subtle ambient emerald-gold horizon glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 bottom-9 h-24 rounded-full blur-3xl opacity-30"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(32, 214, 160, 0.35), rgba(231, 191, 121, 0.18) 55%, transparent 75%)',
            }}
          />

          <div className="relative flex flex-1 min-h-0">
            {/* Y-Axis Labels */}
            <div className="flex flex-col justify-between pr-3 pb-8 text-right text-[10.5px] font-medium text-[#8E98A4] tabular-nums select-none w-11 shrink-0">
              {ticks.map((t) => (
                <span key={t} className="leading-none">
                  {formatNumber(t, 0)}
                </span>
              ))}
            </div>

            {/* Plot Area */}
            <div className="relative flex-1 flex flex-col min-w-0">
              {/* Grid lines */}
              <div className="pointer-events-none absolute inset-x-0 top-0 bottom-8 flex flex-col justify-between">
                {ticks.map((t, idx) => (
                  <div
                    key={t}
                    className="w-full"
                    style={{
                      borderTop:
                        idx === ticks.length - 1
                          ? '1px solid rgba(231, 191, 121, 0.22)'
                          : '1px dashed rgba(148, 163, 184, 0.14)',
                    }}
                  />
                ))}
              </div>

              {/* Bars */}
              <div
                className="relative z-10 flex-1 flex items-end justify-around gap-3 sm:gap-5 px-2 sm:px-4"
                onMouseLeave={() => setHoveredDept(null)}
              >
                {rows.map((row, idx) => {
                  const pct = maxVal > 0 ? (row.value / maxVal) * 100 : 0;
                  const targetHeight = row.value > 0 ? Math.max(4, pct) : 0;
                  const isHovered = hoveredDept === row.dept;
                  const isDimmed = hoveredDept !== null && !isHovered;
                  const staggerMs = reducedMotion ? 0 : idx * 115;

                  return (
                    <div
                      key={row.dept}
                      className="relative flex flex-1 max-w-[82px] h-full flex-col items-center justify-end group cursor-pointer focus-visible:outline-none"
                      tabIndex={0}
                      role="img"
                      aria-label={`${row.fullName} (${row.dept}): ${formatNumber(row.value, 1)} kg ${meta.shortLabel} waste`}
                      onMouseEnter={() => setHoveredDept(row.dept)}
                      onFocus={() => setHoveredDept(row.dept)}
                      onBlur={() => setHoveredDept(null)}
                    >
                      {/* Premium Hover Tooltip */}
                      {isHovered && (
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute bottom-[calc(100%-6px)] left-1/2 -translate-x-1/2 z-30 mb-1.5 min-w-[148px] rounded-xl border px-3 py-2 backdrop-blur-xl shadow-[0_14px_32px_rgba(0,0,0,0.58)] whitespace-nowrap"
                          style={{
                            background:
                              'linear-gradient(145deg, rgba(11, 20, 22, 0.96), rgba(19, 17, 15, 0.94))',
                            borderColor: meta.border,
                          }}
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A8B0B8]">
                            {row.dept} · {meta.shortLabel} Waste
                          </p>
                          <p className="text-[11px] font-medium text-[#E5E7EB] truncate max-w-[170px] mt-0.5">
                            {row.fullName}
                          </p>
                          <p className="mt-1 text-sm font-extrabold tabular-nums text-[#FAF7F0]">
                            {formatNumber(row.value, 1)}{' '}
                            <span className="text-[10.5px] font-semibold text-[#E7BF79]">kg</span>
                          </p>
                        </div>
                      )}

                      {/* Value chip above bar */}
                      <span
                        className="mb-1.5 text-[10.5px] font-bold tabular-nums transition-all duration-300 select-none"
                        style={{
                          color: isHovered ? '#FAF7F0' : '#B6B9B4',
                          opacity: grown ? (isDimmed ? 0.45 : 1) : 0,
                          transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
                          transitionDelay: grown ? '0ms' : `${staggerMs + 280}ms`,
                        }}
                      >
                        {formatNumber(row.value, 1)}
                      </span>

                      {/* Vertical Animated Bar */}
                      <div className="relative w-full h-[calc(100%-22px)] flex items-end justify-center">
                        <div
                          className="relative w-full max-w-[54px] overflow-hidden rounded-t-[10px] will-change-[height,transform]"
                          style={{
                            height: grown ? `${targetHeight}%` : '0%',
                            background: meta.gradient,
                            opacity: isDimmed ? 0.45 : 1,
                            transform: isHovered ? 'translate3d(0, -4px, 0) scaleX(1.04)' : 'translate3d(0, 0, 0) scaleX(1)',
                            boxShadow: isHovered
                              ? `0 0 22px ${meta.glowActive}, 0 8px 20px rgba(0, 0, 0, 0.42), inset 0 1px 0 ${meta.highlight}`
                              : `0 0 12px ${meta.glow}, inset 0 1px 0 ${meta.highlight}`,
                            transitionProperty: 'height, transform, opacity, box-shadow',
                            transitionDuration: grown ? '1450ms, 240ms, 220ms, 240ms' : '0ms, 240ms, 220ms, 240ms',
                            transitionTimingFunction:
                              'cubic-bezier(0.22, 1, 0.36, 1), cubic-bezier(0.22, 1, 0.36, 1), ease, ease',
                            transitionDelay: grown ? `${staggerMs}ms, 0ms, 0ms, 0ms` : '0ms',
                          }}
                        >
                          {/* Subtle metallic left sheen */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 w-[34%]"
                            style={{
                              background:
                                'linear-gradient(90deg, rgba(255, 250, 232, 0.28), rgba(255, 250, 232, 0.04) 70%, transparent)',
                            }}
                          />
                          {/* Crisp metallic top cap reflection */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-1 top-0 h-[2px] rounded-full"
                            style={{ background: meta.highlight }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* X-Axis Labels */}
              <div className="flex items-center justify-around gap-3 sm:gap-5 px-2 sm:px-4 h-8 shrink-0">
                {rows.map((row) => {
                  const isHovered = hoveredDept === row.dept;
                  return (
                    <span
                      key={row.dept}
                      className="flex-1 max-w-[82px] text-center text-[11.5px] font-semibold tracking-wide transition-colors duration-200 truncate"
                      style={{ color: isHovered ? '#F2DFA8' : '#94A3B8' }}
                    >
                      {row.dept}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Series Legend Line */}
          <div className="mt-1 flex items-center justify-center gap-2 text-[11px] font-medium text-[#CBD5E1]">
            <span
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ background: meta.gradient, boxShadow: `0 0 8px ${meta.glow}` }}
              aria-hidden="true"
            />
            <span>{meta.label}</span>
          </div>
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-[#29293E]">
        <SeriesFilterBar
          items={[
            { id: 'wet', label: SERIES_META.wet.filterLabel, color: SERIES_META.wet.color },
            { id: 'dry', label: SERIES_META.dry.filterLabel, color: SERIES_META.dry.color },
            { id: 'recyclable', label: SERIES_META.recyclable.filterLabel, color: SERIES_META.recyclable.color },
          ]}
          selectedId={selectedSeries}
          onSelect={(id) =>
            onSelectSeries?.(resolveSingleSelection(id, ['wet', 'dry', 'recyclable']))
          }
          ariaLabel="Select department waste colour"
        />
      </div>
    </Card>
  );
}

export default DepartmentWasteBarChart;
