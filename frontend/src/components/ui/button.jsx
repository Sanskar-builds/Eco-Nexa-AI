import { forwardRef } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils.js';
import { GlassButton } from '../liquid-glass.jsx';

const buttonVariants = cva(
  'glass-button inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/50 disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        default: 'glass-button--tinted text-white',
        secondary: 'text-[#F8FAFC] border border-[#A78BFA]/50 hover:border-[#A78BFA]',
        outline: 'text-[#CBD5E1] hover:border-[#A78BFA]',
        ghost: 'text-[#94A3B8] hover:bg-[#211A35] hover:text-[#7C3AED]',
        destructive: 'glass-button--danger text-white',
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
    const Comp = asChild ? Slot : GlassButton;
    return (
      <Comp
        ref={ref}
        {...(!asChild && { size: size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : size === 'icon' ? 'icon' : 'md' })}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
export { buttonVariants };
