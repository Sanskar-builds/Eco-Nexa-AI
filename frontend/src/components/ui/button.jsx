import { forwardRef } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils.js';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50 disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        default: 'bg-[#1B4332] text-white hover:bg-[#2D6A4F] active:bg-[#133124] shadow-sm',
        secondary: 'bg-[#EEF9F0] text-[#1B4332] border border-[#B7E4C7] hover:bg-[#D8F3DC]',
        outline: 'bg-white border border-[#D4DDD8] text-[#2E4038] hover:bg-[#F5F7F6] hover:border-[#B7E4C7]',
        ghost: 'text-[#4B5D55] hover:bg-[#EEF9F0] hover:text-[#1B4332]',
        destructive: 'bg-rose-600 text-white hover:bg-rose-700',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 px-3 text-xs rounded-lg',
        lg: 'h-11 px-6 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export const Button = forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
export { buttonVariants };
