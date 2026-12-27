import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  AlertOctagon,
  AlertTriangle,
  History,
  RotateCcw,
  Plus,
  FlaskConical,
  Radio,
} from 'lucide-react';
import {
  getSimulatedTankMeta,
  resolveFlowStatus,
} from '../../lib/waterTankMeta.js';
import { formatNumber, formatDate } from '../../lib/format.js';
import { Badge } from '../ui/Badge.jsx';
import { cn } from '../../lib/utils.js';
import './water-tank.css';

function useAnimatedNumber(target, durationMs = 1800) {
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    if (reducedMotion || currentRef.current === target) {
      currentRef.current = target;
      setDisplay(target);
      return undefined;
    }

    const startVal = currentRef.current;
    const delta = target - startVal;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + delta * eased;
      currentRef.current = next;
      setDisplay(Math.round(next));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [durationMs, reducedMotion, target]);

  return display;
}

/**
 * Realistic Glass Liquid Water Tank Card.
 * - Smooth animated dual horizontal surface waves (slow 8.5s / 12s drift).
 * - Liquid column transitions smoothly over 1.85s when tank percentage changes.
 * - Synchronized counting percentage & stored litres readout.
 * - Individual card hover/selection lift without moving neighboring cards.
 */
export function AnimatedWaterTankCard({
  tank,
  simulatedLevel = null,
  onSimulateDelta,
  onResetSimulated,
  onOpenHistory,
  isSelected = false,
  onSelect,
}) {
  const reducedMotion = useReducedMotion();
  const isSimPreview = simulatedLevel !== null;
  const rawPct = isSimPreview ? simulatedLevel : Number(tank.tank_level_percent || 0);
  const pct = Math.max(0, Math.min(100, Math.round(rawPct)));

  const meta = getSimulatedTankMeta(tank.tank_name);
  const storedLiters = Math.round((meta.capacityLiters * pct) / 100);
  const animatedPct = useAnimatedNumber(pct, 1850);
  const animatedStored = useAnimatedNumber(storedLiters, 1850);
  const isLeak = Boolean(tank.leakage_detected);

  // Track previous level to trigger delta badge & ripple pulse on real change
  const prevPctRef = useRef(pct);
  const [pulseState, setPulseState] = useState({ active: false, delta: 0, key: 0 });

  useEffect(() => {
    const prev = prevPctRef.current;
    if (prev !== pct) {
      const delta = pct - prev;
      prevPctRef.current = pct;
      setPulseState((s) => ({ active: true, delta, key: s.key + 1 }));
      const timer = setTimeout(() => {
        setPulseState((s) => ({ ...s, active: false }));
      }, 1850);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [pct]);

  const flow = resolveFlowStatus(
    pulseState.active ? pulseState.delta : 0,
    meta.defaultFlow,
    isLeak
  );

  // Preserves exact capacity rules with rich translucent liquid colors & cyan/blue specular highlights
  const capacityMeta = isLeak
    ? {
        label: 'LEAK DETECTED',
        tone: 'rose',
        liquidTop: '#FB7185',
        liquidMid: '#BE123C',
        liquidBottom: '#4C0519',
        waveBack: 'rgba(255, 160, 175, 0.32)',
        waveFront: 'rgba(251, 113, 133, 0.72)',
        border: '!border-red-500/70',
        glow: 'rgba(255, 92, 108, 0.32)',
      }
    : pct > 90
    ? {
        label: 'High (>90%)',
        tone: 'rose',
        liquidTop: '#FB7185',
        liquidMid: '#E11D48',
        liquidBottom: '#6D1027',
        waveBack: 'rgba(254, 205, 211, 0.34)',
        waveFront: 'rgba(251, 113, 133, 0.70)',
        border: '!border-rose-400/50',
        glow: 'rgba(251, 113, 133, 0.28)',
      }
    : pct >= 50
    ? {
        label: 'Optimal (50–90%)',
        tone: 'emerald',
        liquidTop: '#5EEAD4',
        liquidMid: '#0EA5E9',
        liquidBottom: '#0C4A6E',
        waveBack: 'rgba(186, 230, 253, 0.42)',
        waveFront: 'rgba(56, 189, 248, 0.78)',
        border: '!border-cyan-400/40',
        glow: 'rgba(34, 211, 238, 0.30)',
      }
    : pct >= 20
    ? {
        label: 'Moderate (20–49%)',
        tone: 'amber',
        liquidTop: '#FDE68A',
        liquidMid: '#D97706',
        liquidBottom: '#78350F',
        waveBack: 'rgba(254, 243, 199, 0.35)',
        waveFront: 'rgba(251, 191, 36, 0.72)',
        border: '!border-amber-400/45',
        glow: 'rgba(251, 191, 36, 0.26)',
      }
    : {
        label: 'Critical Low (<20%)',
        tone: 'rose',
        liquidTop: '#FDA4AF',
        liquidMid: '#E11D48',
        liquidBottom: '#6D1027',
        waveBack: 'rgba(254, 205, 211, 0.34)',
        waveFront: 'rgba(251, 113, 133, 0.72)',
        border: '!border-rose-500/55',
        glow: 'rgba(255, 92, 108, 0.30)',
      };

  const FlowIcon =
    flow.status === 'Filling'
      ? ArrowUpRight
      : flow.status === 'Emptying'
      ? ArrowDownRight
      : Minus;

  const isNested = (event) => {
    const t = event?.target;
    const c = event?.currentTarget;
    if (!(t instanceof Element) || !(c instanceof Element)) return false;
    const hit = t.closest('button, a, input, select');
    return Boolean(hit && hit !== c);
  };

  return (
    <div
      data-selected={isSelected ? 'true' : 'false'}
      onClick={(e) => {
        if (isNested(e)) return;
        onSelect?.();
      }}
      className={cn(
        'water-card-lift relative flex flex-col justify-between gap-4 rounded-2xl border p-5 backdrop-blur-2xl cursor-pointer',
        'bg-[#0E131B]/85 shadow-[0_12px_32px_rgba(0,0,0,0.45)]',
        isLeak ? 'tank-leak-pulse' : capacityMeta.border,
        !isLeak && isSimPreview ? 'border-dashed' : '',
        !isLeak && !isSelected ? 'hover:border-cyan-300/55' : ''
      )}
    >
      {/* Subtle top metallic cyan-gold glass hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px rounded-full"
        style={{
          background: isLeak
            ? 'linear-gradient(90deg, transparent, rgba(251,113,133,0.7), transparent)'
            : 'linear-gradient(90deg, transparent, rgba(56,189,248,0.55), rgba(231,191,121,0.45), transparent)',
        }}
      />

      {/* Tank Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold text-[#F8FAFC] truncate">{tank.tank_name}</p>
            {isSimPreview ? (
              <span
                className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/40 px-1.5 py-0.5 text-[9.5px] font-bold"
                title="Previewing simulated level change — not saved to backend"
              >
                <FlaskConical className="w-2.5 h-2.5" />
                SIM
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-0.5 rounded-full bg-cyan-500/12 text-cyan-200 px-1.5 py-0.5 text-[9.5px] font-bold border border-cyan-400/35"
                title="Current level from GET /api/water/tanks"
              >
                <Radio className="w-2.5 h-2.5" />
                LIVE
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#94A3B8] truncate mt-0.5">
            {tank.department_code} · {meta.location}
          </p>
        </div>

        {isLeak ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-red-400/70 bg-red-950/80 px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-red-100">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 water-leak-dot" aria-hidden="true" />
            LEAK
          </span>
        ) : (
          <Badge tone={capacityMeta.tone} dot>{capacityMeta.label}</Badge>
        )}
      </div>

      {/* Realistic Transparent Glass Tank + Telemetry Stats */}
      <div className="flex items-stretch gap-4">
        {/* Graduated Transparent Tank Vessel */}
        <div
          className="relative w-[92px] h-40 rounded-[22px] border overflow-hidden shrink-0"
          style={{
            borderColor: isLeak ? 'rgba(251, 113, 133, 0.55)' : 'rgba(148, 210, 238, 0.34)',
            background:
              'linear-gradient(160deg, rgba(16, 26, 38, 0.92) 0%, rgba(8, 12, 18, 0.96) 100%)',
            boxShadow: `inset 0 2px 12px rgba(255,255,255,0.08), inset 0 -10px 24px rgba(0,0,0,0.65), 0 0 18px ${capacityMeta.glow}`,
          }}
        >
          {/* Graduated scale ticks */}
          {[75, 50, 25].map((mark) => (
            <div
              key={mark}
              style={{ bottom: `${mark}%` }}
              className="absolute inset-x-0 z-20 flex items-center justify-end pr-1.5 pointer-events-none"
            >
              <span className="w-2.5 h-px bg-white/25" />
            </div>
          ))}

          {/* Animated Liquid Column (1.85s smooth rise/fall) */}
          <motion.div
            initial={false}
            animate={{ height: `${Math.max(pct, 2)}%` }}
            transition={{
              duration: reducedMotion ? 0 : 1.85,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-x-0 bottom-0"
            style={{
              background: `linear-gradient(180deg, ${capacityMeta.liquidTop} 0%, ${capacityMeta.liquidMid} 42%, ${capacityMeta.liquidBottom} 100%)`,
              boxShadow: `inset 0 2px 10px rgba(255, 255, 255, 0.25)`,
            }}
          >
            {/* Dual Animated Horizontal SVG Surface Waves */}
            {pct > 2 && (
              <>
                {/* Back softer wave */}
                <div className="pointer-events-none absolute -top-[10px] left-0 w-[200%] h-[14px] overflow-hidden">
                  <svg
                    viewBox="0 0 360 20"
                    preserveAspectRatio="none"
                    className="w-full h-full water-wave-track--back"
                    aria-hidden="true"
                  >
                    <path
                      d="M0,10 C30,2 60,18 90,10 C120,2 150,18 180,10 C210,2 240,18 270,10 C300,2 330,18 360,10 L360,20 L0,20 Z"
                      fill={capacityMeta.waveBack}
                    />
                  </svg>
                </div>

                {/* Front luminous liquid wave */}
                <div className="pointer-events-none absolute -top-[8px] left-0 w-[200%] h-[12px] overflow-hidden">
                  <svg
                    viewBox="0 0 360 20"
                    preserveAspectRatio="none"
                    className="w-full h-full water-wave-track--front"
                    aria-hidden="true"
                  >
                    <path
                      d="M0,9 C30,17 60,1 90,9 C120,17 150,1 180,9 C210,17 240,1 270,9 C300,17 330,1 360,9 L360,20 L0,20 Z"
                      fill={capacityMeta.waveFront}
                    />
                  </svg>
                </div>
              </>
            )}

            {/* One-shot meniscus ripple when value changes */}
            <AnimatePresence>
              {pulseState.active && !reducedMotion && (
                <motion.div
                  key={pulseState.key}
                  initial={{ x: '-35%', opacity: 0.7, scaleY: 1.4 }}
                  animate={{ x: '25%', opacity: 0, scaleY: 0.5 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.4, ease: 'easeOut' }}
                  className="pointer-events-none absolute -top-1 left-0 w-[180%] h-3 rounded-full bg-white/40"
                />
              )}
            </AnimatePresence>

            {/* Subtle internal upward caustics sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 26%, transparent 55%, rgba(0,0,0,0.2) 100%)',
              }}
            />
          </motion.div>

          {/* Outer Vertical Glass Cylinder Reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-2 left-2 w-[7px] rounded-full z-20"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.30) 0%, rgba(186,230,253,0.12) 55%, transparent 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-1.5 h-[2px] rounded-full z-20 bg-white/25"
          />

          {/* High-Contrast Centered Percentage */}
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center pointer-events-none">
            <span
              className="text-[21px] font-extrabold text-white tabular-nums leading-none tracking-tight"
              style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.72)' }}
            >
              {animatedPct}
              <span className="text-[11px] font-semibold text-cyan-100 ml-0.5">%</span>
            </span>
            <AnimatePresence>
              {pulseState.active && pulseState.delta !== 0 && (
                <motion.span
                  key={pulseState.key}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                  className={cn(
                    'mt-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums border backdrop-blur-sm',
                    pulseState.delta > 0
                      ? 'bg-cyan-950/80 border-cyan-300/45 text-cyan-100'
                      : 'bg-amber-950/80 border-amber-300/45 text-amber-100'
                  )}
                >
                  {pulseState.delta > 0 ? `+${pulseState.delta}%` : `${pulseState.delta}%`}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Telemetry Readouts */}
        <div className="flex-1 min-w-0 flex flex-col justify-between text-xs space-y-2">
          <div>
            <div className="flex items-center gap-1">
              <p className="text-[10px] uppercase font-semibold tracking-wide text-[#94A3B8]">Stored Water</p>
              <span className="text-[9px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/25 px-1 rounded">SIM</span>
            </div>
            <p className="font-extrabold text-[#F8FAFC] tabular-nums mt-0.5">
              {formatNumber(animatedStored)}{' '}
              <span className="text-[10.5px] font-normal text-cyan-200/75">/ {formatNumber(meta.capacityLiters)} L</span>
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1">
              <p className="text-[10px] uppercase font-semibold tracking-wide text-[#94A3B8]">Daily Used</p>
              <span className="text-[9px] font-bold text-cyan-200 bg-cyan-500/12 border border-cyan-400/25 px-1 rounded">LIVE</span>
            </div>
            <p className="font-bold text-cyan-100 tabular-nums mt-0.5">
              {formatNumber(tank.liters_consumed)} L
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1">
              <p className="text-[10px] uppercase font-semibold tracking-wide text-[#94A3B8]">Flow Status</p>
              <span className="text-[9px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/25 px-1 rounded">
                {flow.source === 'live-delta' ? 'Δ%' : 'SIM'}
              </span>
            </div>
            <p className="font-semibold text-[#CBD5E1] flex items-center gap-1 mt-0.5">
              <FlowIcon className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
              {flow.status}
              {meta.flowRateLpm > 0 && flow.status !== 'Idle' && (
                <span className="text-[10px] text-[#94A3B8] tabular-nums">
                  (~{meta.flowRateLpm} L/min)
                </span>
              )}
            </p>
          </div>

          <p className="text-[10px] text-[#94A3B8] tabular-nums">
            Updated: {formatDate(tank.record_date)}
          </p>
        </div>
      </div>

      {/* Inline Alert Banner */}
      {(isLeak || pct > 90 || pct < 20) && (
        <div
          className={cn(
            'rounded-xl border px-3 py-2 text-[11px] font-semibold flex items-center gap-2',
            isLeak
              ? 'border-red-400/50 bg-red-950/65 text-red-100'
              : 'border-rose-400/40 bg-rose-950/40 text-rose-200'
          )}
        >
          {isLeak ? (
            <AlertOctagon className="w-3.5 h-3.5 shrink-0 text-red-300" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-300" aria-hidden="true" />
          )}
          <span className="truncate">
            {isLeak
              ? `LEAK DETECTED — ${formatNumber(tank.liters_wasted)} L wasted`
              : pct > 90
              ? 'Above 90% capacity — overflow risk'
              : 'Below 20% capacity — schedule refill'}
          </span>
        </div>
      )}

      {/* Footer Actions: Simulate Step + History */}
      <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" title="Simulate tank level change without altering backend">
          <button
            type="button"
            onClick={() => onSimulateDelta?.(tank.tank_name, pct, -10)}
            disabled={pct <= 0}
            aria-label={`Simulate emptying ${tank.tank_name} by 10%`}
            className="inline-flex items-center justify-center rounded-lg border border-[#34344A] bg-[#151A26] hover:bg-amber-500/20 hover:border-amber-300/60 hover:text-amber-200 disabled:opacity-40 px-2 py-1 text-[10.5px] font-bold text-[#CBD5E1] transition-colors cursor-pointer"
          >
            −10%
          </button>
          <button
            type="button"
            onClick={() => onSimulateDelta?.(tank.tank_name, pct, 10)}
            disabled={pct >= 100}
            aria-label={`Simulate filling ${tank.tank_name} by 10%`}
            className="inline-flex items-center justify-center rounded-lg border border-[#34344A] bg-[#151A26] hover:bg-cyan-500/20 hover:border-cyan-300/60 hover:text-cyan-100 disabled:opacity-40 px-2 py-1 text-[10.5px] font-bold text-[#CBD5E1] transition-colors cursor-pointer"
          >
            <Plus className="w-2.5 h-2.5 mr-0.5" />
            10%
          </button>
          {isSimPreview && (
            <button
              type="button"
              onClick={() => onResetSimulated?.(tank.tank_name)}
              title="Reset back to live backend sensor value"
              aria-label={`Reset ${tank.tank_name} to live level`}
              className="inline-flex items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 p-1 text-amber-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenHistory?.(tank)}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#F2DFA8] hover:bg-[#D4AF37]/15 transition-colors cursor-pointer"
        >
          <History className="w-3.5 h-3.5" aria-hidden="true" />
          History
        </button>
      </div>
    </div>
  );
}
