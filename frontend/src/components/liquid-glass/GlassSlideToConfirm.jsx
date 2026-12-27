import { useId, useRef, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils.js';

/** Deliberate range control for high-impact actions; keyboard users can use arrow keys. */
export function GlassSlideToConfirm({ label = 'Slide to confirm', confirmedLabel = 'Confirmed', onConfirm, disabled = false, className }) {
  const [value, setValue] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const id = useId();
  const fired = useRef(false);
  const handleChange = (event) => {
    const next = Number(event.target.value);
    setValue(next);
    if (next >= 100 && !fired.current) {
      fired.current = true;
      setConfirmed(true);
      onConfirm?.();
    }
  };
  return (
    <div className={cn('glass-slide relative isolate flex h-12 items-center overflow-hidden rounded-xl border', disabled && 'opacity-55', className)}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--glass-accent-soft)] transition-[width]" style={{ width: `${value}%` }} />
      <span aria-hidden="true" className="glass-slide__thumb pointer-events-none absolute left-1 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg" style={{ transform: `translate(calc(${value}% - ${value * 0.4}px), -50%)` }}>
        {confirmed ? <Check size={16} /> : <ChevronRight size={16} />}
      </span>
      <span id={id} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
        {confirmed ? <Check size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
        {confirmed ? confirmedLabel : label}
      </span>
      <input
        aria-label={label}
        aria-valuetext={confirmed ? confirmedLabel : `${value}%`}
        aria-describedby={id}
        className="glass-slide__range absolute inset-0 z-20 m-0 h-full w-full cursor-ew-resize opacity-0 disabled:cursor-not-allowed"
        type="range" min="0" max="100" step="1" value={value}
        disabled={disabled || confirmed}
        onChange={handleChange}
        onPointerUp={() => { if (!confirmed) setValue(0); }}
        onKeyUp={() => { if (!confirmed) setValue(0); }}
      />
    </div>
  );
}

