import { motion } from 'framer-motion';
import { cn } from '../../lib/utils.js';

/**
 * Magic UI-inspired Shimmer Button with Framer Motion tactile spring press.
 */
export function ShimmerButton({
  children,
  className = '',
  variant = 'light',
  onClick,
  type = 'button',
  disabled = false,
  ...props
}) {
  const styles =
    variant === 'forest'
      ? 'bg-[#7C3AED] text-white border-[#7C3AED] hover:bg-[#6D28D9]'
      : 'bg-[#2E1F4D] text-[#7C3AED] border-white/60 hover:bg-white shadow-lg shadow-black/15';

  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1, scale: 1.015 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'group relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4B5FD] disabled:opacity-60',
        styles,
        className
      )}
      {...props}
    >
      {/* Animated shimmer sweep */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/40 to-transparent"
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
}
