import { motion } from 'framer-motion';
import { cn } from '../../lib/utils.js';

export function GlassBubbleCard({
  children,
  className = '',
  contentClassName = '',
  interactive = false,
  onClick,
  ...rest
}) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={interactive ? { y: -2, scale: 1.005 } : undefined}
      whileTap={interactive ? { scale: 0.99 } : undefined}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className={cn(
        'relative overflow-hidden rounded-2xl border border-white/10 bg-[#121322]/75 backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.28)]',
        interactive && 'cursor-pointer hover:border-[#D4AF37]/40 transition-colors',
        className,
        contentClassName
      )}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export default GlassBubbleCard;
