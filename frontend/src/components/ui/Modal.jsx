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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0E241B]/55 backdrop-blur-[2px] animate-fade-in" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
          <Dialog.Content
            className={cn(
              'pointer-events-auto w-full bg-white rounded-2xl border border-[#DCE4DF] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col focus:outline-none animate-dropdown-in',
              sizeClass
            )}
          >
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-[#EDF1EF]">
              <div>
                <Dialog.Title className="text-base font-bold text-[#12211B]">
                  {title}
                </Dialog.Title>
                {subtitle && (
                  <Dialog.Description className="text-xs text-[#61736B] mt-0.5">
                    {subtitle}
                  </Dialog.Description>
                )}
              </div>
              <Dialog.Close
                aria-label="Close dialog"
                className="p-1.5 rounded-lg text-[#61736B] hover:bg-[#F2F5F3] hover:text-[#1B4332] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50"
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
