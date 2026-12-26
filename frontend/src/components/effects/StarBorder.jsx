import { useRef, useState, useEffect, useId, useMemo } from 'react';
import { cn } from '../../lib/utils.js';

/**
 * Generates a closed rounded-rectangle SVG path starting at top-left arc end
 * so `getTotalLength()` / `stroke-dashoffset` travel smoothly around any shape.
 */
function buildRoundedRectPath(width, height, rawRadius, thickness) {
  const half = thickness / 2;
  const w = Math.max(0, width - thickness);
  const h = Math.max(0, height - thickness);
  const r = Math.min(Math.max(0, rawRadius), w / 2, h / 2);
  const x0 = half;
  const y0 = half;

  return [
    `M ${x0 + r} ${y0}`,
    `L ${x0 + w - r} ${y0}`,
    `A ${r} ${r} 0 0 1 ${x0 + w} ${y0 + r}`,
    `L ${x0 + w} ${y0 + h - r}`,
    `A ${r} ${r} 0 0 1 ${x0 + w - r} ${y0 + h}`,
    `L ${x0 + r} ${y0 + h}`,
    `A ${r} ${r} 0 0 1 ${x0} ${y0 + h - r}`,
    `L ${x0} ${y0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0 + r} ${y0}`,
    'Z',
  ].join(' ');
}

function getApproxPerimeterFraction(rect, clientX, clientY) {
  const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
  const dTop = y;
  const dRight = rect.width - x;
  const dBottom = rect.height - y;
  const dLeft = x;
  const min = Math.min(dTop, dRight, dBottom, dLeft);
  const perim = 2 * (rect.width + rect.height) || 1;
  if (min === dTop) return x / perim;
  if (min === dRight) return (rect.width + y) / perim;
  if (min === dBottom) return (rect.width + rect.height + (rect.width - x)) / perim;
  return (2 * rect.width + rect.height + (rect.height - y)) / perim;
}

export function StarBorder({
  as: Component = 'button',
  color,
  trailColor,
  duration = 4,
  direction = 'clockwise',
  stars = 1,
  trailLength = 0.3,
  thickness = 1,
  radius = 12,
  glow = 0.6,
  sparkle = false,
  hover = 'lap',
  clickPulse = true,
  theme = 'dark',
  backgroundColor,
  textColor,
  borderColor,
  className = '',
  style,
  children,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  onPointerDown,
  ...rest
}) {
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef(null);
  const pathRef = useRef(null);
  const rafRef = useRef(null);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const [perimeter, setPerimeter] = useState(0);
  const [progress, setProgress] = useState(0); // 0..1 normalized lap
  const [hovered, setHovered] = useState(false);
  const [pulses, setPulses] = useState([]); // { id, start, born }
  const lapBoostRef = useRef({ active: false, startTime: 0, startProgress: 0 });
  const lastFrameRef = useRef(0);

  const isDarkTheme = theme !== 'light';
  const resolvedColor = color || (isDarkTheme ? '#ffffff' : '#12211b');
  const resolvedTrailColor = trailColor || resolvedColor;
  const resolvedBg = backgroundColor || (isDarkTheme ? '#11211b' : '#ffffff');
  const resolvedText = textColor || (isDarkTheme ? '#f1f8f4' : '#12211b');
  const resolvedBorder =
    borderColor || (isDarkTheme ? 'rgba(255,255,255,0.16)' : 'rgba(18,33,27,0.14)');

  const starCount = Math.max(1, Math.min(6, Math.round(stars || 1)));
  const clampedGlow = Math.max(0, Math.min(1, glow));
  const clampedTrail = Math.max(0.03, Math.min(0.9, trailLength));
  const dirSign = direction === 'counterclockwise' ? -1 : 1;
  const safeDuration = Math.max(0.4, Number(duration) || 4);

  // Measure element size dynamically with ResizeObserver
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pathD = useMemo(() => {
    if (size.width <= 0 || size.height <= 0) return '';
    return buildRoundedRectPath(size.width, size.height, radius, thickness);
  }, [size.width, size.height, radius, thickness]);

  useEffect(() => {
    if (pathRef.current) {
      try {
        setPerimeter(pathRef.current.getTotalLength());
      } catch {
        setPerimeter(0);
      }
    }
  }, [pathD]);

  // Smooth uniform-pace animation loop (respects prefers-reduced-motion)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const tick = (now) => {
      if (!lastFrameRef.current) lastFrameRef.current = now;
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;

      let speedMultiplier = 1;
      if (lapBoostRef.current.active) {
        const elapsed = (now - lapBoostRef.current.startTime) / 1000;
        const lapDuration = Math.min(1.4, safeDuration * 0.45);
        if (elapsed < lapDuration) {
          // Ease-out burst around the border once
          speedMultiplier = 1 + 2.4 * (1 - elapsed / lapDuration);
        } else {
          lapBoostRef.current.active = false;
        }
      }

      setProgress((prev) => {
        const next = (prev + (dt / safeDuration) * dirSign * speedMultiplier) % 1;
        return next < 0 ? next + 1 : next;
      });

      // Prune finished click pulses
      setPulses((prev) =>
        prev.length === 0 ? prev : prev.filter((p) => now - p.born < 950)
      );

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = 0;
    };
  }, [safeDuration, dirSign]);

  // Opacity & intensity according to `hover` mode
  const isVisible = hover === 'reveal' ? hovered : true;
  const activeGlow =
    hover === 'brighten' && hovered
      ? Math.min(1, clampedGlow + 0.35)
      : clampedGlow;

  const trailPx = perimeter * clampedTrail;
  const clampedRadius = Math.max(0, radius);

  // Head coordinates for sparkle / stardust rendering
  const headPoints = useMemo(() => {
    if (!sparkle || !pathRef.current || perimeter <= 0) return [];
    const pts = [];
    for (let i = 0; i < starCount; i++) {
      const frac = (progress + i / starCount) % 1;
      try {
        const pt = pathRef.current.getPointAtLength(frac * perimeter);
        const tailFrac = (frac - 0.025 * dirSign + 1) % 1;
        const tailPt = pathRef.current.getPointAtLength(tailFrac * perimeter);
        pts.push({ x: pt.x, y: pt.y, tx: tailPt.x, ty: tailPt.y, key: i });
      } catch {
        // Ignore transient geometry errors
      }
    }
    return pts;
  }, [sparkle, progress, perimeter, starCount, dirSign]);

  const handleEnter = (e) => {
    setHovered(true);
    if (hover === 'lap') {
      lapBoostRef.current = {
        active: true,
        startTime: performance.now(),
        startProgress: progress,
      };
    }
    onMouseEnter?.(e);
  };

  const handleLeave = (e) => {
    setHovered(false);
    onMouseLeave?.(e);
  };

  const handleFocus = (e) => {
    setHovered(true);
    if (hover === 'lap') {
      lapBoostRef.current = {
        active: true,
        startTime: performance.now(),
        startProgress: progress,
      };
    }
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    setHovered(false);
    onBlur?.(e);
  };

  const handlePointerDown = (e) => {
    if (clickPulse && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const start = getApproxPerimeterFraction(rect, e.clientX, e.clientY);
      setPulses((prev) => [
        ...prev.slice(-2),
        { id: `${performance.now()}-${Math.random()}`, start, born: performance.now() },
      ]);
    }
    onPointerDown?.(e);
  };

  const effectiveType = Component === 'button' && !rest.type ? 'button' : rest.type;

  return (
    <Component
      ref={rootRef}
      {...rest}
      type={effectiveType}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onPointerDown={handlePointerDown}
      className={cn(
        'relative inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold overflow-visible transition-transform active:scale-[0.98] focus-visible:outline-none',
        className
      )}
      style={{
        backgroundColor: resolvedBg,
        color: resolvedText,
        borderRadius: clampedRadius,
        boxShadow:
          activeGlow > 0 && isVisible
            ? `0 0 ${Math.round(18 * activeGlow)}px -4px ${resolvedColor}55`
            : undefined,
        ...style,
      }}
    >
      {/* Animated SVG Border Layer */}
      {size.width > 0 && size.height > 0 && (
        <svg
          aria-hidden="true"
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          className="pointer-events-none absolute inset-0 overflow-visible"
          style={{
            opacity: isVisible ? 1 : 0,
            transition: 'opacity 220ms ease',
          }}
        >
          <defs>
            <filter id={`sb-glow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur
                stdDeviation={1.2 + activeGlow * 3.8}
                result="blur"
              />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Resting border */}
          <path
            ref={pathRef}
            d={pathD}
            fill="none"
            stroke={resolvedBorder}
            strokeWidth={thickness}
          />

          {/* Orbiting stars & fading trails */}
          {perimeter > 0 &&
            Array.from({ length: starCount }).map((_, idx) => {
              const offsetFrac = (progress + idx / starCount) % 1;
              const dashOffset = -offsetFrac * perimeter;
              return (
                <g key={idx} filter={activeGlow > 0 ? `url(#sb-glow-${uid})` : undefined}>
                  {/* Soft fading tail */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={resolvedTrailColor}
                    strokeWidth={thickness + activeGlow * 0.9}
                    strokeLinecap="round"
                    strokeOpacity={0.35 + activeGlow * 0.25}
                    strokeDasharray={`${trailPx} ${Math.max(1, perimeter - trailPx)}`}
                    strokeDashoffset={dashOffset}
                  />
                  {/* Bright leading star head */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={resolvedColor}
                    strokeWidth={thickness + 0.8}
                    strokeLinecap="round"
                    strokeDasharray={`${Math.max(4, trailPx * 0.22)} ${perimeter}`}
                    strokeDashoffset={dashOffset - trailPx * 0.78 * dirSign}
                  />
                </g>
              );
            })}

          {/* Click pulse wave racing from press point */}
          {perimeter > 0 &&
            pulses.map((p) => {
              const age = Math.min(1, (performance.now() - p.born) / 950);
              const pulseLen = perimeter * (0.28 + age * 0.35);
              return (
                <path
                  key={p.id}
                  d={pathD}
                  fill="none"
                  stroke={resolvedColor}
                  strokeWidth={thickness + 1.6}
                  strokeLinecap="round"
                  strokeOpacity={Math.max(0, (1 - age) * 0.9)}
                  strokeDasharray={`${pulseLen} ${perimeter}`}
                  strokeDashoffset={-((p.start + age * 0.9) % 1) * perimeter}
                  filter={`url(#sb-glow-${uid})`}
                />
              );
            })}

          {/* Optional twinkling sparkle & fine stardust */}
          {sparkle &&
            headPoints.map((pt) => (
              <g key={pt.key}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={2.2 + activeGlow * 1.4}
                  fill={resolvedColor}
                  opacity={0.95}
                  filter={`url(#sb-glow-${uid})`}
                />
                <circle
                  cx={pt.tx}
                  cy={pt.ty}
                  r={1.1}
                  fill={resolvedTrailColor}
                  opacity={0.65}
                />
              </g>
            ))}
        </svg>
      )}

      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </Component>
  );
}
