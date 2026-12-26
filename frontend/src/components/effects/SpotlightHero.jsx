import { useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils.js';
import { EcoParticles } from './EcoParticles.jsx';

/**
 * Aceternity UI-inspired Aurora + Spotlight Hero container.
 * Uses Framer Motion for smooth entrance & mouse-tracking radial spotlight.
 */
export function SpotlightHero({ children, className = '', showParticles = true }) {
  const [spot, setSpot] = useState({ x: 320, y: 120, active: false });

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
      }}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      className={cn(
        'relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F2A1F] via-[#1B4332] to-[#2D6A4F] border border-[#2D6A4F]/60 shadow-[0_14px_40px_rgba(27,67,50,0.2)] text-white',
        className
      )}
    >
      {/* Subtle Aurora blobs */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 30, -15, 0], y: [0, -18, 12, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#52B788]/25 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -25, 20, 0], y: [0, 18, -14, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-28 -left-20 w-72 h-72 rounded-full bg-[#D8F3DC]/15 blur-3xl"
      />

      {/* Interactive Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}px ${spot.y}px, rgba(183, 228, 199, 0.16), transparent 70%)`,
        }}
      />

      {/* Subtle architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #D8F3DC 1px, transparent 1px), linear-gradient(to bottom, #D8F3DC 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* React Bits-style ambient particles */}
      {showParticles && <EcoParticles count={30} />}

      <div className="relative z-10">{children}</div>
    </motion.section>
  );
}
