import { forwardRef, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { cn } from '../lib/utils.js';

const sizeClasses = {
  sm: 'min-h-8 px-3 text-xs',
  md: 'min-h-10 px-4 text-sm',
  lg: 'min-h-11 px-6 text-sm',
  xl: 'min-h-12 px-7 text-base',
  icon: 'min-h-9 min-w-9 p-0',
};

/** Frosted glass button with an optional gentle pointer pull. */
export const GlassButton = forwardRef(function GlassButton(
  {
    children,
    className,
    size = 'md',
    material = 'clear',
    tint = 0.12,
    icon,
    iconPosition = 'end',
    pull = true,
    type = 'button',
    disabled = false,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    style,
    ...props
  },
  ref,
) {
  const reducedMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.42 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.42 });

  const handlePointerMove = (event) => {
    onPointerMove?.(event);
    if (!pull || reducedMotion || disabled || event.buttons === 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    rawX.set(Math.max(-12, Math.min(12, (event.clientX - bounds.left - bounds.width / 2) * 0.14)));
    rawY.set(Math.max(-8, Math.min(8, (event.clientY - bounds.top - bounds.height / 2) * 0.14)));
  };

  const handlePointerDown = (event) => {
    if (pull && !reducedMotion && !disabled && event.pointerType === 'mouse') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    onPointerDown?.(event);
  };

  const resetPull = (event) => {
    rawX.set(0);
    rawY.set(0);
    if (event.type === 'pointerup') onPointerUp?.(event);
    else onPointerCancel?.(event);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      style={{ x, y, '--glass-tint': tint, ...style }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetPull}
      onPointerCancel={resetPull}
      whileHover={disabled || reducedMotion ? undefined : { y: -1 }}
      whileTap={disabled || reducedMotion ? undefined : { scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
      className={cn(
        'glass-button inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold disabled:pointer-events-none disabled:opacity-55',
        material === 'tinted' && 'glass-button--tinted',
        sizeClasses[size] ?? sizeClasses.md,
        className,
      )}
      {...props}
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {icon && iconPosition === 'start' && <span className="inline-flex shrink-0">{icon}</span>}
        {children}
        {icon && iconPosition !== 'start' && <span className="inline-flex shrink-0">{icon}</span>}
      </span>
    </motion.button>
  );
});

/** Async glass action button with pending/success states and a theme-aware completion sweep. */
export function GlassActionButton({
  children,
  onAction,
  resetKey,
  pendingLabel = 'Working',
  successLabel = 'Done',
  errorLabel = 'Try again',
  sweep,
  disabled = false,
  ...props
}) {
  const [phase, setPhase] = useState('idle');
  const [origin, setOrigin] = useState(null);
  const resetTimer = useRef(null);
  const actionLocked = useRef(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    actionLocked.current = false;
    setPhase('idle');
    setOrigin(null);
    return () => window.clearTimeout(resetTimer.current);
  }, [resetKey]);

  const runAction = async (event) => {
    if (actionLocked.current || phase === 'pending' || disabled || typeof onAction !== 'function') return;
    actionLocked.current = true;
    window.clearTimeout(resetTimer.current);
    if (sweep && !reducedMotion) {
      const bounds = event.currentTarget.getBoundingClientRect();
      setOrigin({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
    }
    setPhase('pending');
    try {
      const result = await onAction(event);
      if (result === false) {
        setPhase('error');
      } else {
        await sweep?.change?.();
        setPhase('success');
      }
    } catch {
      setPhase('error');
    }
    actionLocked.current = false;
    resetTimer.current = window.setTimeout(() => {
      setPhase('idle');
      setOrigin(null);
    }, 2000);
  };

  const label = phase === 'pending'
    ? pendingLabel
    : phase === 'success'
      ? successLabel
      : phase === 'error'
        ? errorLabel
        : children;

  return (
    <>
      <GlassButton
        {...props}
        disabled={disabled || phase === 'pending'}
        aria-busy={phase === 'pending'}
        aria-live="polite"
        data-state={phase}
        onClick={runAction}
        className={cn(phase === 'success' && 'glass-action-success', props.className)}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={phase}
            className="inline-flex items-center"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
          >
            {typeof label === 'string' && phase !== 'idle'
              ? Array.from(label).map((letter, index) => (
                <motion.span
                  key={`${letter}-${index}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.025, duration: 0.14 }}
                >
                  {letter === ' ' ? '\u00a0' : letter}
                </motion.span>
              ))
              : label}
          </motion.span>
        </AnimatePresence>
      </GlassButton>
      {sweep && origin && phase === 'success' && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none fixed z-[100] rounded-full"
          style={{
            left: origin.x,
            top: origin.y,
            width: 32,
            height: 32,
            background: `conic-gradient(${(sweep.colors ?? ['var(--accent)', 'var(--accent-secondary)', 'var(--accent-text)', 'var(--accent-glow)']).join(', ')})`,
            filter: 'blur(1px)',
          }}
          initial={{ x: '-50%', y: '-50%', scale: 0, opacity: 0.36 }}
          animate={{ scale: Math.max(window.innerWidth, window.innerHeight) / 11, opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          onAnimationComplete={() => setOrigin(null)}
        />
      )}
    </>
  );
}

export { GlassIconButton } from './liquid-glass/GlassIconButton.jsx';
export { GlassTab } from './liquid-glass/GlassTab.jsx';
export { GlassCard } from './liquid-glass/GlassCard.jsx';
export { GlassSlideToConfirm } from './liquid-glass/GlassSlideToConfirm.jsx';
export { GlassTabBar } from './liquid-glass/glass-tab-bar.jsx';
export {
  GlassDateReel,
  GlassDateReelField,
  createDateInputController,
  toLocalDateString,
  toLocalMonthString,
  toLocalDateTimeString,
} from './liquid-glass/GlassDateReel.jsx';
export { GlassBubbleCard } from './liquid-glass/GlassBubbleCard.jsx';

