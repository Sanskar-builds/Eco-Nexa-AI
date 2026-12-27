import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

const OPTIONS = [
  { id: 'light', label: 'Light Mode', icon: Sun },
  { id: 'dark', label: 'Dark Mode', icon: Moon },
  { id: 'system', label: 'System Default', icon: Monitor },
];

export function ThemeToggle() {
  const { isDark, preference, setTheme } = useTheme();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`Theme: ${preference} (${isDark ? 'dark' : 'light'})`}
          title="Switch theme (Light / Dark / System)"
          className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#29293E] bg-white text-[#94A3B8] hover:bg-[#0B0B14] hover:text-[#7C3AED] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/50"
        >
          {isDark ? (
            <Moon className="w-[17px] h-[17px] text-[#C4B5FD]" aria-hidden="true" />
          ) : (
            <Sun className="w-[17px] h-[17px]" aria-hidden="true" />
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="animate-dropdown-in z-50 w-44 bg-white rounded-2xl border border-[#34344A] shadow-[0_12px_32px_rgba(124,58,237,0.16)] p-1.5 focus:outline-none"
        >
          {OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = preference === opt.id;
            return (
              <DropdownMenu.Item
                key={opt.id}
                onSelect={() => setTheme(opt.id)}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#E2E8F0] outline-none cursor-pointer data-[highlighted]:bg-[#211A35] data-[highlighted]:text-[#7C3AED] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {opt.label}
                </span>
                {active && <Check className="w-3.5 h-3.5 text-[#7C3AED]" aria-hidden="true" />}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
