import { forwardRef } from 'react';
import { cn } from '../../lib/utils.js';

export const Input = forwardRef(({ className, type = 'text', ...props }, ref) => {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#34344A] bg-white px-3.5 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]/25 focus-visible:border-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
});
Input.displayName = 'Input';
