import { forwardRef } from 'react';
import { cn } from '../../lib/utils.js';

export const Input = forwardRef(({ className, type = 'text', ...props }, ref) => {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#D4DDD8] bg-white px-3.5 py-2 text-sm text-[#12211B] placeholder:text-[#8A9B93] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F]/25 focus-visible:border-[#2D6A4F] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
});
Input.displayName = 'Input';
