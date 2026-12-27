import { useEffect, useRef } from 'react';
import { cn } from '../../lib/utils.js';
import { formatNumber } from '../../lib/format.js';
import './electricity-3d.css';

const MAX_TILT_DEG = 5.5;

/**
 * Pure-CSS GPU-accelerated 3D Glass Card with subtle cursor-responsive tilt.
 * - Zero React re-renders during mouse movement (writes CSS variables directly).
 * - Automatically skips tilt on touch/coarse pointers and prefers-reduced-motion.
 */
export function Room3DCard({
  as: Component = 'div',
  selected = false,
  className = '',
  style,
  children,
  onClick,
  onMouseMove,
  onMouseLeave,
  ...props
}) {
  const cardRef = useRef(null);
  const rafRef = useRef(0);

  const resetTilt = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
    el.style.setProperty('--glare-x', '50%');
    el.style.setProperty('--glare-y', '25%');
    el.style.setProperty('--glare-opacity', '0');
  };

  useEffect(() => resetTilt, []);

  const handleMove = (e) => {
    onMouseMove?.(e);
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(pointer: coarse)')?.matches ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    ) {
      return;
    }

    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const tiltY = (px - 0.5) * 2 * MAX_TILT_DEG;
    const tiltX = (0.5 - py) * 2 * MAX_TILT_DEG;

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      el.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
      el.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
      el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-opacity', '1');
      rafRef.current = 0;
    });
  };

  const handleLeave = (e) => {
    resetTilt();
    onMouseLeave?.(e);
  };

  return (
    <Component
      ref={cardRef}
      data-selected={selected ? 'true' : 'false'}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={style}
      className={cn('elec-3d-card', className)}
      {...props}
    >
      <div className="elec-3d-layer">{children}</div>
    </Component>
  );
}

/** Smooth counting kWh / W value using direct DOM writes (zero React re-renders per frame). */
export function AnimatedKwhValue({ value = 0, decimals = 1, durationMs = 1150, className = '' }) {
  const numeric = Number(value) || 0;
  const spanRef = useRef(null);
  const prevRef = useRef(0);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return undefined;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (reduced) {
      prevRef.current = numeric;
      el.textContent = formatNumber(numeric, decimals);
      return undefined;
    }

    const startVal = prevRef.current;
    const delta = numeric - startVal;
    if (Math.abs(delta) < 0.01) {
      el.textContent = formatNumber(numeric, decimals);
      return undefined;
    }

    const startTime = performance.now();
    let rafId = 0;
    const step = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + delta * eased;
      prevRef.current = next;
      el.textContent = formatNumber(next, decimals);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        prevRef.current = numeric;
        el.textContent = formatNumber(numeric, decimals);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [decimals, durationMs, numeric]);

  return (
    <span ref={spanRef} className={cn('tabular-nums', className)}>
      {formatNumber(numeric, decimals)}
    </span>
  );
}

export default Room3DCard;
