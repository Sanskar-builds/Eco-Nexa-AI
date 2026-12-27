import { cn } from '../../lib/utils.js';
import { motion, useReducedMotion } from 'framer-motion';

const motionComponentCache = new Map();

function getMotionComponent(Component) {
  if (typeof Component === 'string') return motion[Component] || motion.div;
  if (!motionComponentCache.has(Component)) motionComponentCache.set(Component, motion.create(Component));
  return motionComponentCache.get(Component);
}

/** Theme-aware frosted information surface. */
export function GlassCard({ as: Component = 'div', className, interactive = true, children, ...props }) {
  const reducedMotion = useReducedMotion();
  const MotionComponent = getMotionComponent(Component);

  return (
    <MotionComponent
      whileHover={interactive && !reducedMotion ? { y: -4, scale: 1.008 } : undefined}
      whileTap={interactive && !reducedMotion ? { y: -4, scale: 1.008 } : undefined}
      transition={{ type: 'spring', stiffness: 340, damping: 24, mass: 0.7 }}
      className={cn('glass-card rounded-2xl border p-5 sm:p-6', interactive && 'glass-card--interactive', className)}
      {...props}
    >
      {children}
    </MotionComponent>
  );
}

