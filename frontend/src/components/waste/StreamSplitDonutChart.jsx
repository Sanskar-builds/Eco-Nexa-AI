import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Recycle } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { formatNumber } from '../../lib/format.js';

const STREAM_PALETTE = {
  'Wet Waste': {
    id: 'wet',
    gradId: 'stream-wet-emerald-gold',
    stops: [
      { offset: '0%', color: '#0F9D78' },
      { offset: '58%', color: '#20D6A0' },
      { offset: '100%', color: '#E2C27A' },
    ],
    swatch: 'linear-gradient(135deg, #20D6A0, #E2C27A)',
    glow: 'rgba(32, 214, 160, 0.42)',
    accentText: '#6CECC2',
  },
  'Dry Waste': {
    id: 'dry',
    gradId: 'stream-dry-champagne-gold',
    stops: [
      { offset: '0%', color: '#B68A32' },
      { offset: '55%', color: '#E7BF79' },
      { offset: '100%', color: '#F6E6C4' },
    ],
    swatch: 'linear-gradient(135deg, #E7BF79, #F6E6C4)',
    glow: 'rgba(231, 191, 121, 0.42)',
    accentText: '#F2DFA8',
  },
  Recyclable: {
    id: 'recyclable',
    gradId: 'stream-recyclable-lavender-rose',
    stops: [
      { offset: '0%', color: '#8A76E0' },
      { offset: '56%', color: '#C4B5FD' },
      { offset: '100%', color: '#E8BCC4' },
    ],
    swatch: 'linear-gradient(135deg, #C4B5FD, #E8BCC4)',
    glow: 'rgba(196, 181, 253, 0.44)',
    accentText: '#E2D6FF',
  },
};

const SIZE = 212;
const CENTER = SIZE / 2;
const RADIUS = 74;
const BASE_STROKE = 22;
const HOVER_STROKE = 29;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP_PX = 4.5;

export function StreamSplitDonutChart({ data = [], loading = false, className = '' }) {
  const reducedMotion = useReducedMotion();
  const [hiddenStreams, setHiddenStreams] = useState({});
  const [hoveredName, setHoveredName] = useState(null);
  const [drawProgress, setDrawProgress] = useState(0);
  const centerValueRef = useRef(null);
  const prevDisplayedTotalRef = useRef(0);

  const visibleSegments = useMemo(
    () =>
      data.filter(
        (d) => Number(d.value || 0) > 0 && !hiddenStreams[d.name]
      ),
    [data, hiddenStreams]
  );

  const activeTotal = useMemo(
    () => visibleSegments.reduce((sum, d) => sum + Number(d.value || 0), 0),
    [visibleSegments]
  );

  // Signature triggers redraw only when actual data or legend toggles change
  const dataSignature = useMemo(
    () =>
      data
        .map((d) => `${d.name}:${Number(d.value || 0).toFixed(2)}:${hiddenStreams[d.name] ? 0 : 1}`)
        .join('|'),
    [data, hiddenStreams]
  );

  useEffect(() => {
    if (loading || activeTotal <= 0) {
      setDrawProgress(0);
      prevDisplayedTotalRef.current = 0;
      if (centerValueRef.current) centerValueRef.current.textContent = '0.0';
      return undefined;
    }

    if (reducedMotion) {
      setDrawProgress(1);
      prevDisplayedTotalRef.current = activeTotal;
      if (centerValueRef.current) centerValueRef.current.textContent = formatNumber(activeTotal, 1);
      return undefined;
    }

    const duration = 1550;
    const startTime = performance.now();
    const startTotal = 0;
    let rafId = 0;

    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Keep linear normalized progress in state so each segment applies its own stagger
      setDrawProgress(t);
      const easedTotal = 1 - Math.pow(1 - t, 3);
      const currentVal = startTotal + (activeTotal - startTotal) * easedTotal;
      prevDisplayedTotalRef.current = currentVal;
      if (centerValueRef.current && hoveredName === null) {
        centerValueRef.current.textContent = formatNumber(currentVal, 1);
      }
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevDisplayedTotalRef.current = activeTotal;
        if (centerValueRef.current && hoveredName === null) {
          centerValueRef.current.textContent = formatNumber(activeTotal, 1);
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
    // Intentionally exclude hoveredName so hovering never restarts segment draw animation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTotal, dataSignature, loading, reducedMotion]);

  // Compute each segment's exact arc offset, share %, and staggered reveal factor
  const segments = useMemo(() => {
    if (activeTotal <= 0) return [];
    let cumulative = 0;
    const count = visibleSegments.length;
    const totalGap = count > 1 ? GAP_PX * count : 0;
    const usable = Math.max(0, CIRCUMFERENCE - totalGap);

    return visibleSegments.map((item, idx) => {
      const val = Number(item.value || 0);
      const ratio = val / activeTotal;
      const targetLen = ratio * usable;
      const startOffset = cumulative;
      cumulative += targetLen + (count > 1 ? GAP_PX : 0);

      // Slight stagger per segment inside the single normalized [0..1] timeline
      const delayFrac = idx * 0.12;
      const spanFrac = Math.max(0.45, 1 - (count - 1) * 0.12);
      const localRaw = Math.max(0, Math.min(1, (drawProgress - delayFrac) / spanFrac));
      const localEased = reducedMotion ? 1 : 1 - Math.pow(1 - localRaw, 3);
      const drawnLen = targetLen * localEased;

      const palette = STREAM_PALETTE[item.name] || STREAM_PALETTE['Wet Waste'];
      return {
        ...item,
        value: val,
        percent: ratio * 100,
        targetLen,
        drawnLen,
        startOffset,
        palette,
      };
    });
  }, [activeTotal, drawProgress, reducedMotion, visibleSegments]);

  const hoveredSegment = useMemo(
    () => (hoveredName ? segments.find((s) => s.name === hoveredName) || null : null),
    [hoveredName, segments]
  );

  // Sync center text cleanly when hover enters/leaves
  useEffect(() => {
    if (!centerValueRef.current) return;
    if (hoveredSegment) {
      centerValueRef.current.textContent = formatNumber(hoveredSegment.value, 1);
    } else {
      centerValueRef.current.textContent = formatNumber(
        drawProgress >= 1 ? activeTotal : prevDisplayedTotalRef.current,
        1
      );
    }
  }, [activeTotal, drawProgress, hoveredSegment]);

  const toggleStream = (name) => {
    setHiddenStreams((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      const stillVisible = data.filter((d) => Number(d.value || 0) > 0 && !next[d.name]);
      // Prevent hiding the last visible stream so the chart stays meaningful
      if (stillVisible.length === 0) return prev;
      if (hoveredName === name && next[name]) setHoveredName(null);
      return next;
    });
  };

  return (
    <Card className={`flex flex-col ${className}`}>
      <CardHeader
        title="Stream Split"
        subtitle="Live weight breakdown across streams (kg)"
        icon={Recycle}
        iconTone="sky"
      />

      {loading ? (
        <div className="h-[220px] flex items-center justify-center">
          <div className="w-[156px] h-[156px] rounded-full border-[18px] border-[#E7BF79]/15 animate-pulse" />
        </div>
      ) : data.length === 0 ? (
        <div className="h-[220px] flex items-center justify-center">
          <EmptyState icon={Recycle} title="No data" description="No waste logs found." />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center flex-1 gap-3">
          {/* Stable Non-Spinning Donut Ring */}
          <div className="relative flex items-center justify-center" style={{ width: SIZE, height: SIZE }}>
            {/* Subtle radial glass reflection behind ring */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-full blur-2xl opacity-35"
              style={{
                background: hoveredSegment
                  ? `radial-gradient(circle, ${hoveredSegment.palette.glow}, transparent 68%)`
                  : 'radial-gradient(circle, rgba(231, 191, 121, 0.22), rgba(32, 214, 160, 0.12) 55%, transparent 72%)',
                transition: 'background 260ms ease',
              }}
            />

            <svg
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              aria-label="Waste stream split donut chart"
              role="img"
              style={{ transform: 'rotate(-90deg)' }}
            >
              <defs>
                {Object.values(STREAM_PALETTE).map((p) => (
                  <linearGradient key={p.gradId} id={p.gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                    {p.stops.map((s) => (
                      <stop key={s.offset} offset={s.offset} stopColor={s.color} />
                    ))}
                  </linearGradient>
                ))}
              </defs>

              {/* Soft base track ring */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                stroke="rgba(255, 255, 255, 0.06)"
                strokeWidth={BASE_STROKE}
              />

              {/* Subtle inner metallic hairline reflection */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS - BASE_STROKE / 2 - 4}
                fill="none"
                stroke="rgba(242, 223, 168, 0.14)"
                strokeWidth="1"
              />

              {/* Progressive Staggered Donut Segments */}
              {segments.map((seg) => {
                const isHovered = hoveredName === seg.name;
                const isDimmed = hoveredName !== null && !isHovered;
                return (
                  <circle
                    key={seg.name}
                    cx={CENTER}
                    cy={CENTER}
                    r={RADIUS}
                    fill="none"
                    stroke={`url(#${seg.palette.gradId})`}
                    strokeWidth={isHovered ? HOVER_STROKE : BASE_STROKE}
                    strokeLinecap="round"
                    strokeDasharray={`${Math.max(0, seg.drawnLen)} ${CIRCUMFERENCE}`}
                    strokeDashoffset={-seg.startOffset}
                    opacity={isDimmed ? 0.36 : 1}
                    style={{
                      cursor: 'pointer',
                      filter: isHovered
                        ? `drop-shadow(0 0 10px ${seg.palette.glow})`
                        : `drop-shadow(0 0 4px rgba(0,0,0,0.4))`,
                      transition: 'stroke-width 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, filter 220ms ease',
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${seg.name}: ${formatNumber(seg.value, 1)} kg (${formatNumber(seg.percent, 1)}%)`}
                    onMouseEnter={() => setHoveredName(seg.name)}
                    onMouseLeave={() => setHoveredName(null)}
                    onFocus={() => setHoveredName(seg.name)}
                    onBlur={() => setHoveredName(null)}
                  />
                );
              })}
            </svg>

            {/* Center Dynamic Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span
                className="text-[9.5px] font-bold uppercase tracking-[0.16em] transition-colors duration-200 truncate max-w-[116px]"
                style={{
                  color: hoveredSegment ? hoveredSegment.palette.accentText : '#9E9B90',
                }}
              >
                {hoveredSegment ? hoveredSegment.name : 'Total Weight'}
              </span>
              <span className="mt-1 inline-flex items-baseline gap-0.5 text-[23px] font-extrabold tracking-tight text-[#FAF7F0] tabular-nums leading-none">
                <span ref={centerValueRef}>0.0</span>
                <span className="text-[11px] font-semibold text-[#E7BF79]">kg</span>
              </span>
              <span className="mt-1 text-[10.5px] font-semibold tabular-nums text-[#C9CDD2]">
                {hoveredSegment
                  ? `${formatNumber(hoveredSegment.percent, 1)}% share`
                  : `${visibleSegments.length} active stream${visibleSegments.length === 1 ? '' : 's'}`}
              </span>
            </div>
          </div>

          {/* Interactive Clickable Legend (Toggle Segments) */}
          <div className="w-full space-y-1.5 pt-2 border-t border-[#29293E]">
            {data.map((d) => {
              const palette = STREAM_PALETTE[d.name] || STREAM_PALETTE['Wet Waste'];
              const isHidden = Boolean(hiddenStreams[d.name]);
              const isHovered = hoveredName === d.name;
              const seg = segments.find((s) => s.name === d.name);
              const pct = seg ? seg.percent : 0;

              return (
                <button
                  key={d.name}
                  type="button"
                  aria-pressed={!isHidden}
                  onMouseEnter={() => !isHidden && setHoveredName(d.name)}
                  onMouseLeave={() => setHoveredName(null)}
                  onClick={() => toggleStream(d.name)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition-all duration-200 cursor-pointer"
                  style={{
                    borderColor: isHovered
                      ? 'rgba(231, 191, 121, 0.42)'
                      : 'transparent',
                    backgroundColor: isHovered
                      ? 'rgba(231, 191, 121, 0.08)'
                      : 'transparent',
                    opacity: isHidden ? 0.42 : 1,
                  }}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        background: palette.swatch,
                        boxShadow: isHidden ? 'none' : `0 0 8px ${palette.glow}`,
                      }}
                      aria-hidden="true"
                    />
                    <span className={`truncate font-medium ${isHidden ? 'line-through text-[#6E7680]' : 'text-[#CBD5E1]'}`}>
                      {d.name}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2 shrink-0 tabular-nums">
                    {!isHidden && (
                      <span className="text-[10.5px] font-semibold text-[#94A3B8]">
                        {formatNumber(pct, 0)}%
                      </span>
                    )}
                    <span className="font-bold text-[#F8FAFC]">
                      {formatNumber(d.value, 1)} kg
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}

export default StreamSplitDonutChart;
