import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { Leaf } from 'lucide-react';
import { useTheme } from './ThemeContext.jsx';
import { playGlassBubbleSound } from '../lib/bubbleSound.js';

const CurtainRevealContext = createContext({
  enterWithCurtain: (callback) => callback?.(),
});

export function useCurtainReveal() {
  return useContext(CurtainRevealContext);
}

/**
 * Full-screen luxury dual-panel curtain reveal played smoothly after login succeeds.
 * - Noir Mode: deep matte black velvet-glass curtains with metallic gold vertical seam.
 * - Pulse Mode: obsidian glass curtains with electric cyan vertical seam.
 * - Never blocks or bypasses authentication — triggered only after auth succeeds.
 */
export function CurtainRevealProvider({ children }) {
  const { theme } = useTheme();
  const noir = theme !== 'pulse';
  const reducedMotion = useReducedMotion();

  const [phase, setPhase] = useState('idle'); // 'idle' | 'closing' | 'hold' | 'opening'
  const [meta, setMeta] = useState({ label: 'Dashboard', subtitle: 'Opening workspace…' });
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const enterWithCurtain = useCallback(
    (onNavigate, info = {}) => {
      clearTimers();

      if (reducedMotion) {
        onNavigate?.();
        return;
      }

      setMeta({
        label: info.label || 'Eco-Nexa AI',
        subtitle: info.subtitle || 'Opening workspace…',
      });
      setPhase('closing');
      playGlassBubbleSound();

      // Switch route while curtains are closed across the screen
      timersRef.current.push(
        window.setTimeout(() => {
          onNavigate?.();
          setPhase('hold');
        }, 420)
      );

      // Part both curtains smoothly open to reveal the live dashboard
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase('opening');
        }, 760)
      );

      // Fully remove overlay after curtains clear the viewport
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase('idle');
        }, 1680)
      );
    },
    [reducedMotion]
  );

  const isVisible = phase !== 'idle';
  const isClosed = phase === 'closing' || phase === 'hold';

  const accent = noir ? '#D4AF37' : '#00E5FF';
  const accentSoft = noir ? '#F2DFA8' : '#9EF4FF';
  const panelBg = noir
    ? 'linear-gradient(135deg, #060707 0%, #0E0D0A 55%, #16130B 100%)'
    : 'linear-gradient(135deg, #04080C 0%, #07131D 55%, #0A1D29 100%)';

  return (
    <CurtainRevealContext.Provider value={{ enterWithCurtain }}>
      {children}

      <AnimatePresence>
        {isVisible && (
          <div
            data-curtain-reveal={phase}
            aria-live="polite"
            aria-label={`Entering ${meta.label}`}
            className="fixed inset-0 z-[9998] pointer-events-none overflow-hidden"
          >
            {/* Left Curtain Panel */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: isClosed ? '0%' : '-100%' }}
              transition={{
                duration: isClosed ? 0.38 : 0.86,
                ease: isClosed ? [0.22, 1, 0.36, 1] : [0.76, 0, 0.24, 1],
              }}
              style={{
                background: panelBg,
                boxShadow: `inset -1px 0 0 ${accent}88, 24px 0 60px rgba(0,0,0,0.72)`,
              }}
              className="absolute inset-y-0 left-0 w-1/2"
            >
              {/* Subtle vertical velvet fold sheen */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-45"
                style={{
                  background: `repeating-linear-gradient(90deg, transparent 0px, rgba(255,255,255,0.015) 38px, transparent 76px)`,
                }}
              />
              {/* Metallic center seam edge */}
              <span
                aria-hidden="true"
                className="absolute inset-y-0 right-0 w-[2px]"
                style={{
                  background: `linear-gradient(180deg, transparent 0%, ${accent} 30%, ${accentSoft} 50%, ${accent} 70%, transparent 100%)`,
                  boxShadow: `0 0 22px ${accent}`,
                }}
              />
            </motion.div>

            {/* Right Curtain Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: isClosed ? '0%' : '100%' }}
              transition={{
                duration: isClosed ? 0.38 : 0.86,
                ease: isClosed ? [0.22, 1, 0.36, 1] : [0.76, 0, 0.24, 1],
              }}
              style={{
                background: panelBg,
                boxShadow: `inset 1px 0 0 ${accent}88, -24px 0 60px rgba(0,0,0,0.72)`,
              }}
              className="absolute inset-y-0 right-0 w-1/2"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-45"
                style={{
                  background: `repeating-linear-gradient(90deg, transparent 0px, rgba(255,255,255,0.015) 38px, transparent 76px)`,
                }}
              />
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-[2px]"
                style={{
                  background: `linear-gradient(180deg, transparent 0%, ${accent} 30%, ${accentSoft} 50%, ${accent} 70%, transparent 100%)`,
                  boxShadow: `0 0 22px ${accent}`,
                }}
              />
            </motion.div>

            {/* Center Emblem & Entering Status */}
            <motion.div
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{
                opacity: phase === 'hold' ? 1 : phase === 'closing' ? 0.9 : 0,
                scale: phase === 'opening' ? 1.1 : 1,
              }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center text-center px-6"
            >
              {/* Soft theme-matched bloom keeps the reveal cinematic without adding another animation loop. */}
              <motion.span
                aria-hidden="true"
                animate={{ opacity: phase === 'hold' ? 0.72 : 0, scale: phase === 'hold' ? 1 : 0.72 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute h-64 w-64 rounded-full blur-3xl"
                style={{ background: `radial-gradient(circle, ${accent}30 0%, ${accent}0D 42%, transparent 72%)` }}
              />
              <span
                className="flex h-16 w-16 items-center justify-center rounded-2xl border backdrop-blur-xl mb-4"
                style={{
                  borderColor: `${accent}88`,
                  background: `linear-gradient(145deg, ${accent}30, rgba(255,255,255,0.035) 58%, ${accent}12)`,
                  boxShadow: `0 0 42px ${accent}48, 0 18px 48px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.22)`,
                }}
              >
                <Leaf className="h-8 w-8" style={{ color: accentSoft }} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <p
                className="text-xs font-bold uppercase tracking-[0.34em]"
                style={{ color: accentSoft }}
              >
                Eco-Nexa AI
              </p>
              <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                {meta.label}
              </h2>
              <p className="mt-1 text-xs text-white/60">{meta.subtitle}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </CurtainRevealContext.Provider>
  );
}
