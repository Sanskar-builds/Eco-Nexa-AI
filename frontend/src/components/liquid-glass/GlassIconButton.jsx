import { forwardRef } from 'react';
import { cn } from '../../lib/utils.js';

/** Accessible icon-only action. Always provide a concise accessible label. */
export const GlassIconButton = forwardRef(function GlassIconButton(
  { className, label, size = 'md', children, ...props }, ref,
) {
  const sizes = { sm: 'size-8', md: 'size-10', lg: 'size-12' };
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn('glass-icon-button glass-button inline-flex shrink-0 items-center justify-center rounded-xl', sizes[size] ?? sizes.md, className)}
      {...props}
    >
      <span className="relative z-10 inline-flex items-center justify-center">{children}</span>
    </button>
  );
});

