import { useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils.js';
import { EcoParticles } from './EcoParticles.jsx';
import { LightStreaks } from './LightStreaks.jsx';

/**
 * Aceternity UI-inspired Aurora + Spotlight Hero container.
 * Uses Framer Motion for smooth entrance & mouse-tracking radial spotlight.
 */
export function SpotlightHero({
  children,
  className = '',
  showParticles = true,
  showStreaks = true,
}) {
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
        'relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B0B14] via-[#7C3AED] to-[#7C3AED] border border-[#7C3AED]/60 shadow-[0_14px_40px_rgba(124,58,237,0.2)] text-white',
        className
      )}
    >
      {/* Subtle Aurora blobs */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 30, -15, 0], y: [0, -18, 12, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#3B82F6]/25 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -25, 20, 0], y: [0, 18, -14, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-28 -left-20 w-72 h-72 rounded-full bg-[#2E1F4D]/15 blur-3xl"
      />

      {/* Interactive Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}px ${spot.y}px, rgba(196, 181, 253, 0.16), transparent 70%)`,
        }}
      />

      {/* Subtle architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #2E1F4D 1px, transparent 1px), linear-gradient(to bottom, #2E1F4D 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Falling violet and blue light streaks */}
      {showStreaks && (
        <LightStreaks
          colors={['#2E1F4D', '#C4B5FD', '#3B82F6', '#FFFFFF']}
          backgroundColor="#3B82F6"
          speed={0.28}
          streakCount={3}
          streakWidth={0.8}
          streakLength={1}
          density={0.55}
          twinkle={0.35}
          glow={0.85}
          backgroundGlow={0.14}
          headGlow={0.65}
          depth={0.55}
          bloom={0.35}
          zoom={3}
          opacity={0.52}
          mouseInteraction
          mouseStrength={0.4}
          mouseRadius={0.45}
          mouseDampening={0.15}
          lens={0.5}
          holdToWarp
          intro
          fade={0.35}
          mixBlendMode="screen"
        />
      )}

      {/* React Bits-style ambient particles */}
      {showParticles && <EcoParticles count={24} />}

      <div className="relative z-10">{children}</div>
    </motion.section>
  );
}
