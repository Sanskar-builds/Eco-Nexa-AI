import { CheckCircle2 } from 'lucide-react';
import { ROLE_LIST } from '../../lib/roles.js';
import { cn } from '../../lib/utils.js';

export function RoleSelectionGrid({ selectedRole, onSelectRole, noir = true }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {ROLE_LIST.map((role) => {
        const Icon = role.icon;
        const isSelected = role.id === selectedRole;
        return (
          <button
            key={role.id}
            type="button"
            onClick={() => onSelectRole?.(role.id)}
            className={cn(
              'text-left rounded-2xl border p-4 transition-all relative overflow-hidden',
              isSelected
                ? noir
                  ? 'border-[#D4AF37]/70 bg-[#181526]/90 shadow-[0_0_24px_rgba(212,175,55,0.18)]'
                  : 'border-[#00E5FF]/70 bg-[#0D1E2E]/90 shadow-[0_0_24px_rgba(0,229,255,0.18)]'
                : 'border-white/10 bg-[#111220]/70 hover:border-white/25 hover:bg-[#17182B]/80'
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center border',
                    isSelected
                      ? noir
                        ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F2DFA8]'
                        : 'border-[#00E5FF]/50 bg-[#00E5FF]/15 text-[#00E5FF]'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  )}
                >
                  {Icon && <Icon className="w-4 h-4" />}
                </span>
                <div>
                  <p className="text-sm font-bold text-white leading-tight">{role.label}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{role.shortLabel}</p>
                </div>
              </div>
              {isSelected && (
                <CheckCircle2
                  className={cn('w-4 h-4 shrink-0', noir ? 'text-[#D4AF37]' : 'text-[#00E5FF]')}
                />
              )}
            </div>
            {role.description && (
              <p className="mt-2.5 text-xs text-slate-400 leading-relaxed line-clamp-2">
                {role.description}
              </p>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default RoleSelectionGrid;
