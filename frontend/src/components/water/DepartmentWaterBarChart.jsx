import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Building2 } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../ui/SeriesFilterBar.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { formatNumber } from '../../lib/format.js';

const WATER_SERIES_META = {
  consumed: {
    id: 'consumed',
    label: 'Consumed (L)',
    filterColor: '#22D3EE',
    gradient: 'linear-gradient(180deg, #67E8F9 0%, #0EA5E9 46%, #1D4ED8 100%)',
    highlight: 'rgba(224, 242, 254, 0.62)',
    glow: 'rgba(14, 165, 233, 0.34)',
    glowActive: 'rgba(103, 232, 249, 0.50)',
    border: 'rgba(56, 189, 248, 0.45)',
  },
  wasted: {
    id: 'wasted',
    label: 'Wasted (L)',
    filterColor: '#FF5C6C',
    gradient: 'linear-gradient(180deg, #FDA4AF 0%, #E11D48 48%, #881337 100%)',
    highlight: 'rgba(255, 228, 230, 0.55)',
    glow: 'rgba(244, 63, 94, 0.32)',
    glowActive: 'rgba(251, 113, 133, 0.48)',
    border: 'rgba(251, 113, 133, 0.45)',
  },
};

function computeNiceMax(value) {
  if (value <= 0) return 100;
  const rough = value * 1.16;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalized = rough / magnitude;
  if (normalized <= 1.2) return 1.2 * magnitude;
  if (normalized <= 1.5) return 1.5 * magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 2.5) return 2.5 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  return 10 * magnitude;
}

export function DepartmentWaterBarChart({
  data = [],
  departments = [],
  selectedSeries = 'consumed',
  onSelectSeries,
  loading = false,
}) {
  const reducedMotion = useReducedMotion();
  const [hoveredCode, setHoveredCode] = useState(null);
  const [grown, setGrown] = useState(false);
  const rafRef = useRef([]);

  const meta = WATER_SERIES_META[selectedSeries] || WATER_SERIES_META.consumed;

  const deptNameMap = useMemo(() => {
    const map = new Map();
    departments.forEach((d) => map.set(d.code, d.name));
    return map;
  }, [departments]);

  const rows = useMemo(
    () =>
      data.map((row) => ({
        code: row.code,
        fullName: deptNameMap.get(row.code) || row.code,
        consumed: Math.max(0, Number(row.consumed || 0)),
        wasted: Math.max(0, Number(row.wasted || 0)),
        value: Math.max(0, Number(row[selectedSeries] || 0)),
      })),
    [data, deptNameMap, selectedSeries]
  );

  const dataSignature = useMemo(
    () => `${selectedSeries}|${rows.map((r) => `${r.code}:${r.consumed}:${r.wasted}`).join(',')}`,
    [rows, selectedSeries]
  );

  useEffect(() => {
    rafRef.current.forEach((id) => window.cancelAnimationFrame(id));
    rafRef.current = [];

    if (loading || rows.length === 0) {
      setGrown(false);
      return undefined;
    }

    if (reducedMotion) {
      setGrown(true);
      return undefined;
    }

    setGrown(false);
    const id1 = window.requestAnimationFrame(() => {
      const id2 = window.requestAnimationFrame(() => setGrown(true));
      rafRef.current.push(id2);
    });
    rafRef.current.push(id1);

    return () => {
      rafRef.current.forEach((id) => window.cancelAnimationFrame(id));
      rafRef.current = [];
    };
  }, [dataSignature, loading, reducedMotion, rows.length]);

  const maxVal = useMemo(
    () => computeNiceMax(rows.reduce((m, r) => Math.max(m, r.value), 0)),
    [rows]
  );

  const ticks = useMemo(() => {
    const step = maxVal / 4;
    return [4, 3, 2, 1, 0].map((i) => Math.round(step * i));
  }, [maxVal]);

  const totalLiters = useMemo(
    () => rows.reduce((sum, r) => sum + r.value, 0),
    [rows]
  );

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Department-wise Water Usage"
        subtitle="Live consumed vs wasted (L) from GET /api/water"
        icon={Building2}
        iconTone="sky"
        action={
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold tabular-nums"
            style={{
              borderColor: meta.border,
              backgroundColor: selectedSeries === 'consumed' ? 'rgba(14,165,233,0.12)' : 'rgba(244,63,94,0.12)',
              color: selectedSeries === 'consumed' ? '#BAE6FD' : '#FECDD3',
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: meta.filterColor, boxShadow: `0 0 8px ${meta.filterColor}` }}
              aria-hidden="true"
            />
            {formatNumber(totalLiters, 0)} L
          </span>
        }
      />

      {loading ? (
        <div className="h-[265px] flex items-end gap-4 px-8 pb-8 pt-6">
          {[68, 45, 82, 54].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-xl bg-gradient-to-t from-blue-600/10 to-cyan-400/20 animate-pulse"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="h-[265px] flex items-center justify-center">
          <EmptyState
            icon={Building2}
            title="No water data"
            description="Clear filters or log a tank reading."
          />
        </div>
      ) : (
        <div className="relative flex flex-col h-[265px] pt-3 pb-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 bottom-9 h-24 rounded-full blur-3xl opacity-30"
            style={{
              background:
                selectedSeries === 'consumed'
                  ? 'radial-gradient(ellipse at center, rgba(14, 165, 233, 0.42), rgba(29, 78, 216, 0.16) 55%, transparent 75%)'
                  : 'radial-gradient(ellipse at center, rgba(244, 63, 94, 0.36), transparent 72%)',
            }}
          />

          <div className="relative flex flex-1 min-h-0">
            {/* Y-Axis */}
            <div className="flex flex-col justify-between pr-3 pb-8 text-right text-[10.5px] font-medium text-[#8E98A4] tabular-nums select-none w-14 shrink-0">
              {ticks.map((t) => (
                <span key={t} className="leading-none">
                  {formatNumber(t, 0)}
                </span>
              ))}
            </div>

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
                          ? '1px solid rgba(56, 189, 248, 0.24)'
                          : '1px dashed rgba(148, 163, 184, 0.14)',
                    }}
                  />
                ))}
              </div>

              {/* Bars */}
              <div
                className="relative z-10 flex-1 flex items-end justify-around gap-3 sm:gap-5 px-2 sm:px-4"
                onMouseLeave={() => setHoveredCode(null)}
              >
                {rows.map((row, idx) => {
                  const pct = maxVal > 0 ? (row.value / maxVal) * 100 : 0;
                  const targetHeight = row.value > 0 ? Math.max(4, pct) : 0;
                  const isHovered = hoveredCode === row.code;
                  const isDimmed = hoveredCode !== null && !isHovered;
                  const staggerMs = reducedMotion ? 0 : idx * 120;

                  return (
                    <div
                      key={row.code}
                      tabIndex={0}
                      role="img"
                      aria-label={`${row.fullName} (${row.code}): Consumed ${formatNumber(row.consumed, 0)} L, Wasted ${formatNumber(row.wasted, 0)} L`}
                      onMouseEnter={() => setHoveredCode(row.code)}
                      onFocus={() => setHoveredCode(row.code)}
                      onBlur={() => setHoveredCode(null)}
                      className="relative flex flex-1 max-w-[82px] h-full flex-col items-center justify-end cursor-pointer focus-visible:outline-none"
                    >
                      {/* Tooltip showing BOTH Consumed & Wasted Water */}
                      {isHovered && (
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute bottom-[calc(100%-6px)] left-1/2 -translate-x-1/2 z-30 mb-1.5 min-w-[164px] rounded-xl border px-3 py-2.5 backdrop-blur-xl shadow-[0_14px_32px_rgba(0,0,0,0.62)] whitespace-nowrap"
                          style={{
                            background:
                              'linear-gradient(145deg, rgba(10, 18, 28, 0.96), rgba(14, 15, 22, 0.95))',
                            borderColor: meta.border,
                          }}
                        >
                          <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/85">
                            {row.code}
                          </p>
                          <p className="text-[11px] font-medium text-[#E5E7EB] truncate max-w-[175px]">
                            {row.fullName}
                          </p>
                          <div className="mt-1.5 pt-1.5 border-t border-white/10 space-y-1 text-[11px] tabular-nums">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-sky-300">Consumed</span>
                              <span className="font-bold text-[#FAF7F0]">{formatNumber(row.consumed, 0)} L</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-rose-300">Wasted</span>
                              <span className="font-bold text-rose-200">{formatNumber(row.wasted, 0)} L</span>
                            </div>
                          </div>
                        </div>
                      )}

                      <span
                        className="mb-1.5 text-[10px] font-bold tabular-nums transition-all duration-300 select-none"
                        style={{
                          color: isHovered ? '#FAF7F0' : '#B6C0CC',
                          opacity: grown ? (isDimmed ? 0.42 : 1) : 0,
                          transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
                          transitionDelay: grown ? '0ms' : `${staggerMs + 280}ms`,
                        }}
                      >
                        {formatNumber(row.value, 0)}
                      </span>

                      <div className="relative w-full h-[calc(100%-22px)] flex items-end justify-center">
                        <div
                          className="relative w-full max-w-[54px] overflow-hidden rounded-t-[10px] will-change-[height,transform]"
                          style={{
                            height: grown ? `${targetHeight}%` : '0%',
                            background: meta.gradient,
                            opacity: isDimmed ? 0.4 : 1,
                            transform: isHovered
                              ? 'translate3d(0, -4px, 0) scaleX(1.04)'
                              : 'translate3d(0, 0, 0) scaleX(1)',
                            boxShadow: isHovered
                              ? `0 0 22px ${meta.glowActive}, 0 8px 20px rgba(0,0,0,0.44), inset 0 1px 0 ${meta.highlight}`
                              : `0 0 12px ${meta.glow}, inset 0 1px 0 ${meta.highlight}`,
                            transitionProperty: 'height, transform, opacity, box-shadow',
                            transitionDuration: grown ? '1450ms, 240ms, 220ms, 240ms' : '0ms, 240ms, 220ms, 240ms',
                            transitionTimingFunction:
                              'cubic-bezier(0.22, 1, 0.36, 1), cubic-bezier(0.22, 1, 0.36, 1), ease, ease',
                            transitionDelay: grown ? `${staggerMs}ms, 0ms, 0ms, 0ms` : '0ms',
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 w-[34%]"
                            style={{
                              background:
                                'linear-gradient(90deg, rgba(255,255,255,0.28), rgba(255,255,255,0.03) 70%, transparent)',
                            }}
                          />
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

              {/* X-Axis */}
              <div className="flex items-center justify-around gap-3 sm:gap-5 px-2 sm:px-4 h-8 shrink-0">
                {rows.map((row) => (
                  <span
                    key={row.code}
                    className="flex-1 max-w-[82px] text-center text-[11.5px] font-semibold tracking-wide transition-colors duration-200 truncate"
                    style={{ color: hoveredCode === row.code ? '#67E8F9' : '#94A3B8' }}
                  >
                    {row.code}
                  </span>
                ))}
              </div>
            </div>
          </div>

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
            { id: 'consumed', label: 'Consumed (L)', color: '#22D3EE' },
            { id: 'wasted', label: 'Wasted (L)', color: '#FF5C6C' },
          ]}
          selectedId={selectedSeries}
          onSelect={(id) =>
            onSelectSeries?.(resolveSingleSelection(id, ['consumed', 'wasted']))
          }
          ariaLabel="Select water chart series"
        />
      </div>
    </Card>
  );
}

export default DepartmentWaterBarChart;
