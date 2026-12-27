import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils.js';

/** Accessible glass slider with an async-safe, one-shot completion callback. */
export function GlassSlideToConfirm({
  label = 'Slide to confirm',
  pendingLabel = 'Opening…',
  confirmedLabel = 'Confirmed',
  errorLabel = 'Try again',
  onConfirm,
  disabled = false,
  className,
}) {
  const [value, setValue] = useState(0);
  const [phase, setPhase] = useState('idle');
  const id = useId();
  const fired = useRef(false);
  const errorTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(errorTimer.current), []);

  const resetAfterFailure = () => {
    fired.current = false;
    setValue(0);
    setPhase('error');
    window.clearTimeout(errorTimer.current);
    errorTimer.current = window.setTimeout(() => setPhase('idle'), 1100);
  };

  const handleChange = (event) => {
    if (phase === 'pending' || phase === 'success' || disabled) return;
    const next = Number(event.target.value);
    setValue(next);
    if (next >= 100 && !fired.current && typeof onConfirm === 'function') {
      fired.current = true;
      setPhase('pending');
      Promise.resolve()
        .then(() => onConfirm())
        .then((result) => {
          if (result === false) throw new Error('Slide transition did not complete');
          setPhase('success');
        })
        .catch(resetAfterFailure);
    }
  };

  const confirmed = phase === 'success';
  const visibleLabel = phase === 'pending' ? pendingLabel
    : confirmed ? confirmedLabel
      : phase === 'error' ? errorLabel : label;

  return (
    <div className={cn('glass-slide relative isolate flex h-14 items-center overflow-hidden rounded-2xl border', phase === 'success' && 'glass-slide--success', disabled && 'opacity-55', className)}>
      <motion.span aria-hidden="true" className="glass-slide__fill pointer-events-none absolute inset-y-0 left-0" animate={{ width: `${value}%` }} transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
      <motion.span
        aria-hidden="true"
        className="glass-slide__thumb pointer-events-none absolute top-1/2 z-10 flex size-11 items-center justify-center rounded-xl"
        animate={{ left: `clamp(4px, ${value}%, calc(100% - 48px))` }}
        transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.6 }}
      >
        {confirmed ? <Check size={17} strokeWidth={2.5} /> : <ChevronRight size={17} strokeWidth={2.2} />}
      </motion.span>
      {phase === 'success' && (
        <motion.span
          aria-hidden="true"
          className="glass-slide__success-flare pointer-events-none absolute inset-0 z-[5] rounded-2xl"
          initial={{ opacity: 0.72, scale: 0.94 }}
          animate={{ opacity: 0, scale: 1.08 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      )}
      <span id={id} aria-live="polite" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 pl-12 pr-3 text-center text-[11px] font-bold tracking-[.22em] text-[var(--text-secondary)] sm:text-xs">
        {confirmed ? <Check size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
        {visibleLabel}
      </span>
      <input
        aria-label={label}
        aria-valuetext={confirmed ? confirmedLabel : phase === 'pending' ? pendingLabel : `${value}%`}
        aria-describedby={id}
        aria-valuenow={value}
        className="glass-slide__range absolute inset-0 z-20 m-0 h-full w-full cursor-ew-resize opacity-0 disabled:cursor-not-allowed"
        type="range" min="0" max="100" step="1" value={value}
        disabled={disabled || phase === 'pending' || confirmed}
        onChange={handleChange}
        onPointerUp={() => { if (phase !== 'pending' && !confirmed && value < 100) setValue(0); }}
        onPointerCancel={() => { if (phase !== 'pending' && !confirmed) setValue(0); }}
        onBlur={() => { if (phase !== 'pending' && !confirmed && value < 100) setValue(0); }}
      />
    </div>
  );
}

