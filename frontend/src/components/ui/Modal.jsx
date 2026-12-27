import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

/**
 * Accessible Modal powered by shadcn/ui pattern (@radix-ui/react-dialog).
 * Provides built-in focus trapping, portal rendering, Escape handling, and ARIA roles.
 */
export function Modal({ open, onClose, title, subtitle, children, size = 'md' }) {
  const sizeClass = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
  }[size];

  return (
    <Dialog.Root
      open={Boolean(open)}
      onOpenChange={(next) => {
        if (!next) onClose?.();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B0B14]/55 backdrop-blur-[2px] animate-fade-in" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
          <Dialog.Content
            className={cn(
              'pointer-events-auto w-full bg-white rounded-2xl border border-[#34344A] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col focus:outline-none animate-dropdown-in',
              sizeClass
            )}
          >
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-[#25253A]">
              <div>
                <Dialog.Title className="text-base font-bold text-[#F8FAFC]">
                  {title}
                </Dialog.Title>
                {subtitle && (
                  <Dialog.Description className="text-xs text-[#94A3B8] mt-0.5">
                    {subtitle}
                  </Dialog.Description>
                )}
              </div>
              <Dialog.Close
                aria-label="Close dialog"
                className="p-1.5 rounded-lg text-[#94A3B8] hover:bg-[#1B1B30] hover:text-[#7C3AED] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/50"
              >
                <X className="w-4 h-4" />
              </Dialog.Close>
            </div>
            <div className="px-6 py-5 overflow-y-auto">{children}</div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
