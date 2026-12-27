import { cn } from '../../lib/utils.js';

/** Theme-aware frosted information surface. */
export function GlassCard({ as: Component = 'div', className, interactive = false, children, ...props }) {
  return (
    <Component className={cn('glass-card rounded-2xl border p-5 sm:p-6', interactive && 'glass-card--interactive', className)} {...props}>
      {children}
    </Component>
  );
}

