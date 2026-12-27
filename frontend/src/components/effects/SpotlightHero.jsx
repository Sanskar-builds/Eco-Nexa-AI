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
        'relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#080E14] via-[#0B1720] to-[#101E28] border border-[#1B2933] shadow-[0_14px_40px_rgba(0,0,0,0.48)] text-[#F4F7FA]',
        className
      )}
    >
      {/* Subtle Midnight Aura blobs */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 24, -12, 0], y: [0, -14, 10, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#00E5FF]/10 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -20, 16, 0], y: [0, 14, -12, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-28 -left-20 w-72 h-72 rounded-full bg-[#00B8D4]/10 blur-3xl"
      />

      {/* Interactive Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}px ${spot.y}px, rgba(0, 229, 255, 0.12), transparent 70%)`,
        }}
      />

      {/* Subtle architectural grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #00E5FF 1px, transparent 1px), linear-gradient(to bottom, #00E5FF 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Subtle ambient light streaks */}
      {showStreaks && (
        <LightStreaks
          colors={['#00E5FF', '#00B8D4', '#20D6A0', '#7EEFFF']}
          backgroundColor="#080E14"
          speed={0.2}
          streakCount={2}
          streakWidth={0.7}
          streakLength={0.9}
          density={0.42}
          twinkle={0.25}
          glow={0.55}
          backgroundGlow={0.08}
          headGlow={0.45}
          depth={0.55}
          bloom={0.25}
          zoom={3}
          opacity={0.3}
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
