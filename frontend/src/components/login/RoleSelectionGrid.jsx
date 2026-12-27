import { motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { ROLE_LIST } from '../../lib/roles.js';
import { GlassBubbleCard } from '../liquid-glass/GlassBubbleCard.jsx';
import { cn } from '../../lib/utils.js';

const ROLE_DESCRIPTIONS = {
  main_admin: 'Full Campus Control',
  electricity_admin: 'Energy Management',
  water_admin: 'Water Resources',
  waste_admin: 'Waste Management',
};

const ROLE_BADGES = {
  main_admin: 'All Modules',
  electricity_admin: 'kWh & Alerts',
  water_admin: 'Tanks & Leaks',
  waste_admin: 'Bins & Pickups',
};

/**
 * Reusable 3D single-select role grid for the Eco-Nexa AI Login Dashboard.
 * Built with GlassBubbleCard for theme-aware Noir/Pulse reflections, spring physics,
 * and optional crystalline glass click sound.
 */
export function RoleSelectionGrid({ selectedRole, onSelectRole, noir = true }) {
  const reducedMotion = useReducedMotion();

  return (
    <fieldset className="border-0 p-0">
      <legend
        id="role-selection-label"
        className="mb-3 flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase tracking-[0.2em]"
        style={{ color: noir ? 'rgba(242,223,168,0.72)' : 'rgba(158,244,255,0.75)' }}
      >
        <span>Select Admin Workspace</span>
        <span className="font-mono text-[9.5px] tracking-wider text-white/45">4 Roles</span>
      </legend>

      <div
        role="radiogroup"
        aria-labelledby="role-selection-label"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {ROLE_LIST.map((role) => {
          const Icon = role.icon;
          const selected = selectedRole === role.id;

          return (
            <GlassBubbleCard
              key={role.id}
              interactive
              role="radio"
              aria-checked={selected}
              tabIndex={0}
              onClick={() => onSelectRole(role.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectRole(role.id);
                }
              }}
              className={cn(
                'p-4 text-left transition-all duration-200 min-h-[118px]',
                selected
                  ? noir
                    ? '!border-[#D4AF37]/80 !bg-[#16150E]/92 shadow-[0_18px_42px_rgba(0,0,0,0.6),0_0_28px_rgba(212,175,55,0.22)] ring-1 ring-[#D4AF37]/45'
                    : '!border-[#00E5FF]/80 !bg-[#091C26]/92 shadow-[0_18px_42px_rgba(0,0,0,0.6),0_0_28px_rgba(0,229,255,0.24)] ring-1 ring-[#00E5FF]/45'
                  : 'opacity-85 hover:opacity-100'
              )}
              contentClassName="flex flex-col justify-between h-full"
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 shrink-0',
                    selected
                      ? noir
                        ? 'border-[#D4AF37]/60 bg-[#D4AF37]/18 text-[#F2DFA8] shadow-[0_0_18px_rgba(212,175,55,0.24)]'
                        : 'border-[#00E5FF]/60 bg-[#00E5FF]/18 text-[#00E5FF] shadow-[0_0_18px_rgba(0,229,255,0.26)]'
                      : 'border-white/12 bg-black/30 text-white/60'
                  )}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>

                {selected ? (
                  <motion.span
                    initial={reducedMotion ? { scale: 1 } : { scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                    className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-full shadow-md shrink-0',
                      noir ? 'bg-[#D4AF37] text-[#111414]' : 'bg-[#00E5FF] text-[#05090D]'
                    )}
                    aria-hidden="true"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </motion.span>
                ) : (
                  <span
                    className="h-5 w-5 rounded-full border border-white/15 bg-black/25 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="mt-3.5">
                <span className="block text-[13.5px] font-bold tracking-tight text-white leading-snug">
                  {role.label}
                </span>
                <span className="mt-0.5 block text-[11px] text-white/55">
                  {ROLE_DESCRIPTIONS[role.id]}
                </span>
                <span
                  className="mt-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-semibold tracking-wide"
                  style={{
                    borderColor: selected
                      ? noir
                        ? 'rgba(212,175,55,0.45)'
                        : 'rgba(0,229,255,0.45)'
                      : 'rgba(255,255,255,0.12)',
                    backgroundColor: selected
                      ? noir
                        ? 'rgba(212,175,55,0.14)'
                        : 'rgba(0,229,255,0.14)'
                      : 'rgba(255,255,255,0.04)',
                    color: selected
                      ? noir
                        ? '#F2DFA8'
                        : '#9EF4FF'
                      : 'rgba(255,255,255,0.55)',
                  }}
                >
                  {ROLE_BADGES[role.id]}
                </span>
              </div>
            </GlassBubbleCard>
          );
        })}
      </div>

      <p className="mt-3 text-[10.5px] leading-4 text-white/45">
        Workspace selection sets your preference. Authenticated backend permissions always govern actual module access.
      </p>
    </fieldset>
  );
}
