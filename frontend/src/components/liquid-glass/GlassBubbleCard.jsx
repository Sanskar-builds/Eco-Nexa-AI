import { motion, useReducedMotion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext.jsx';
import { playGlassBubbleSound } from '../../lib/bubbleSound.js';
import { cn } from '../../lib/utils.js';

function isNestedInteractive(event) {
  const target = event?.target;
  const current = event?.currentTarget;
  if (!(target instanceof Element) || !(current instanceof Element)) return false;
  const closestInteractive = target.closest('a, button, input, select, textarea, [role="button"], [role="switch"]');
  return Boolean(closestInteractive && closestInteractive !== current);
}

/**
 * Interactive 3D Bubble Glass Card.
 * - Reads active theme automatically from ThemeContext (Noir Mode gold / Pulse Mode cyan).
 * - Smooth spring press-down + floating lift with layered specular glass reflection.
 * - Plays an optional subtle Web Audio glass ping on genuine click/Enter/Space.
 * - Respects prefers-reduced-motion and avoids hijacking nested links/buttons.
 */
export function GlassBubbleCard({
  children,
  onClick,
  className = '',
  contentClassName = '',
  theme,
  interactive,
  sound = true,
  initial,
  animate,
  style,
  'aria-label': ariaLabel,
  'aria-busy': ariaBusy,
  ...props
}) {
  const reducedMotion = useReducedMotion();
  const themeCtx = useTheme();
  const resolvedTheme = theme || themeCtx?.theme || 'noir';
  const noir = resolvedTheme === 'noir';
  const hasClickHandler = typeof onClick === 'function';
  const isBubbleInteractive = interactive ?? hasClickHandler;

  const handleInteraction = (event) => {
    if (isNestedInteractive(event)) return;
    if (sound) playGlassBubbleSound();
    onClick?.(event);
  };

  return (
    <motion.div
      role={hasClickHandler ? 'button' : undefined}
      tabIndex={hasClickHandler ? 0 : undefined}
      aria-label={ariaLabel}
      aria-busy={ariaBusy}
      initial={initial}
      animate={animate}
      onClick={
        hasClickHandler || (isBubbleInteractive && sound)
          ? handleInteraction
          : undefined
      }
      onKeyDown={(event) => {
        if (hasClickHandler && !isNestedInteractive(event) && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          handleInteraction(event);
        }
      }}
      whileHover={
        reducedMotion || !isBubbleInteractive
          ? undefined
          : { y: -6, scale: 1.018, rotateX: 2.5 }
      }
      whileTap={
        reducedMotion || !isBubbleInteractive
          ? undefined
          : { y: -4, scale: 1.015, rotateX: 1.5 }
      }
      transition={{
        type: 'spring',
        stiffness: 300,
        damping: 18,
        mass: 0.7,
      }}
      style={{
        transformStyle: 'preserve-3d',
        perspective: 1000,
        cursor: hasClickHandler ? 'pointer' : undefined,
        ...style,
      }}
      className={cn(
        'relative isolate overflow-hidden rounded-2xl border backdrop-blur-2xl transition-[border-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2',
        noir
          ? 'bg-[#111414]/88 border-[#D4AF37]/28 hover:border-[#D4AF37]/55 shadow-[0_12px_32px_rgba(0,0,0,0.48),0_0_0_1px_rgba(242,223,168,0.06)_inset] hover:shadow-[0_20px_44px_rgba(0,0,0,0.58),0_0_28px_rgba(212,175,55,0.14)] focus-visible:ring-[#D4AF37]/60'
          : 'bg-[#0B1720]/88 border-[#00E5FF]/28 hover:border-[#00E5FF]/55 shadow-[0_12px_32px_rgba(0,0,0,0.48),0_0_0_1px_rgba(0,229,255,0.06)_inset] hover:shadow-[0_20px_44px_rgba(0,0,0,0.58),0_0_28px_rgba(0,229,255,0.16)] focus-visible:ring-[#00E5FF]/60',
        className
      )}
      {...props}
    >
      {/* Top-left ambient glass dome reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: noir
            ? 'radial-gradient(ellipse at 20% 0%, rgba(242, 223, 168, 0.19), transparent 55%)'
            : 'radial-gradient(ellipse at 20% 0%, rgba(0, 229, 255, 0.17), transparent 55%)',
        }}
      />
      {/* Metallic rim hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-px"
        style={{
          background: noir
            ? 'linear-gradient(90deg, transparent, #D4AF37, transparent)'
            : 'linear-gradient(90deg, transparent, #00E5FF, transparent)',
        }}
      />
      {/* Bottom subtle inner depth shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
        style={{
          background: 'linear-gradient(to top, rgba(0, 0, 0, 0.28), transparent)',
        }}
      />
      <div className={cn('relative z-10', contentClassName)}>{children}</div>
    </motion.div>
  );
}

export default GlassBubbleCard;
