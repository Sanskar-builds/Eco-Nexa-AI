import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  LOW_LEVEL_THRESHOLD,
  getSimulatedTankMeta,
  resolveFlowStatus,
} from '../../lib/waterTankMeta.js';
import { formatNumber, formatDate } from '../../lib/format.js';
import { Card } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { cn } from '../../lib/utils.js';

/**
 * Animated Water Tank Card.
 * IMPORTANT: Water level & surface ripple animate ONLY when `levelPercent` actually changes.
 * At rest, the water sits completely still (zero distracting idle infinite loops).
 */
export function AnimatedWaterTankCard({
  tank,
  simulatedLevel = null,
  onSimulateDelta,
  onResetSimulated,
  onOpenHistory,
}) {
  const isSimPreview = simulatedLevel !== null;
  const rawPct = isSimPreview ? simulatedLevel : Number(tank.tank_level_percent || 0);
  const pct = Math.max(0, Math.min(100, Math.round(rawPct)));

  const meta = getSimulatedTankMeta(tank.tank_name);
  const storedLiters = Math.round((meta.capacityLiters * pct) / 100);
  const isLow = pct < LOW_LEVEL_THRESHOLD;
  const isLeak = Boolean(tank.leakage_detected);

  // Track previous level to trigger one-shot transition & ripple ONLY on real data change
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
      }, 1250);
      return () => clearTimeout(timer);
    }
  }, [pct]);

  const flow = resolveFlowStatus(
    pulseState.active ? pulseState.delta : 0,
    meta.defaultFlow,
    isLeak
  );

  const fillGradient = isLeak
    ? 'from-rose-600 via-rose-500 to-rose-400'
    : isLow
    ? 'from-amber-600 via-amber-500 to-amber-400'
    : 'from-[#1B4332] via-[#0284C7] to-[#38BDF8]';

  const FlowIcon =
    flow.status === 'Filling'
      ? ArrowUpRight
      : flow.status === 'Emptying'
      ? ArrowDownRight
      : Minus;

  return (
    <Card
      className={cn(
        'flex flex-col justify-between gap-4 transition-shadow',
        isLeak
          ? '!border-rose-300 ring-1 ring-rose-100'
          : isLow
          ? '!border-amber-300 ring-1 ring-amber-100'
          : isSimPreview
          ? '!border-amber-300 border-dashed'
          : ''
      )}
    >
      {/* Tank Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold text-[#12211B] truncate">{tank.tank_name}</p>
            {isSimPreview ? (
              <span
                className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 px-1.5 py-0.5 text-[9.5px] font-bold"
                title="Previewing simulated level change — not saved to backend"
              >
                <FlaskConical className="w-2.5 h-2.5" />
                SIM
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-0.5 rounded-full bg-[#EEF9F0] text-[#1B4332] px-1.5 py-0.5 text-[9.5px] font-bold border border-[#B7E4C7]"
                title="Current level from GET /api/water/tanks"
              >
                <Radio className="w-2.5 h-2.5" />
                LIVE
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#61736B] truncate">
            {tank.department_code} · {meta.location}
          </p>
        </div>

        {isLeak ? (
          <Badge tone="rose" dot>Leakage</Badge>
        ) : isLow ? (
          <Badge tone="amber" dot>Low Level</Badge>
        ) : (
          <Badge tone={flow.tone}>
            <FlowIcon className="w-3 h-3" aria-hidden="true" />
            {flow.status}
          </Badge>
        )}
      </div>

      {/* Visual Animated Tank + Telemetry Stats */}
      <div className="flex items-stretch gap-4">
        {/* Graduated Visual Tank Container */}
        <div className="relative w-[78px] h-36 rounded-2xl border-2 border-[#C7D6CE] bg-[#F2F5F3] overflow-hidden shrink-0 shadow-inner">
          {/* Scale tick marks */}
          {[75, 50, 25].map((mark) => (
            <div
              key={mark}
              style={{ bottom: `${mark}%` }}
              className="absolute inset-x-0 z-10 flex items-center justify-end pr-1 pointer-events-none"
            >
              <span className="w-2 h-px bg-[#61736B]/45" />
            </div>
          ))}

          {/* Water column — animates smoothly ONLY when pct changes */}
          <motion.div
            initial={false}
            animate={{ height: `${Math.max(pct, 2)}%` }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'absolute inset-x-0 bottom-0 bg-gradient-to-t',
              fillGradient
            )}
          >
            {/* One-shot meniscus ripple when value changes */}
            <AnimatePresence>
              {pulseState.active && (
                <motion.div
                  key={pulseState.key}
                  initial={{ x: '-35%', opacity: 0.85, scaleY: 1.5 }}
                  animate={{ x: '20%', opacity: 0, scaleY: 0.6 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.15, ease: 'easeOut' }}
                  className="pointer-events-none absolute -top-2 left-0 w-[180%] h-4 rounded-full bg-white/45"
                />
              )}
            </AnimatePresence>
          </motion.div>

          {/* Subtle static top sheen line when calm */}
          {pct > 4 && (
            <motion.div
              initial={false}
              animate={{ bottom: `calc(${Math.max(pct, 2)}% - 2px)` }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-x-0 h-[3px] bg-white/40 z-10"
            />
          )}

          {/* Crisp centered percentage readout */}
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none">
            <span
              className={cn(
                'text-lg font-extrabold tabular-nums leading-none drop-shadow-sm',
                pct > 42 ? 'text-white' : 'text-[#12211B]'
              )}
            >
              {pct}%
            </span>
            <AnimatePresence>
              {pulseState.active && pulseState.delta !== 0 && (
                <motion.span
                  key={pulseState.key}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3 }}
                  className={cn(
                    'mt-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums',
                    pulseState.delta > 0
                      ? 'bg-sky-900/75 text-sky-100'
                      : 'bg-amber-900/75 text-amber-100'
                  )}
                >
                  {pulseState.delta > 0 ? `+${pulseState.delta}%` : `${pulseState.delta}%`}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Metrics with Explicit Live vs Simulated Labels */}
        <div className="flex-1 min-w-0 flex flex-col justify-between text-xs space-y-2">
          <div>
            <div className="flex items-center gap-1">
              <p className="text-[10px] uppercase font-semibold text-[#73857D]">Stored Water</p>
              <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1 rounded">SIM</span>
            </div>
            <p className="font-extrabold text-[#12211B] tabular-nums">
              {formatNumber(storedLiters)} <span className="text-[10.5px] font-normal text-[#61736B]">/ {formatNumber(meta.capacityLiters)} L</span>
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1">
              <p className="text-[10px] uppercase font-semibold text-[#73857D]">Daily Used</p>
              <span className="text-[9px] font-bold text-[#1B4332] bg-[#EEF9F0] px-1 rounded">LIVE</span>
            </div>
            <p className="font-bold text-[#12211B] tabular-nums">
              {formatNumber(tank.liters_consumed)} L
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1">
              <p className="text-[10px] uppercase font-semibold text-[#73857D]">Flow Status</p>
              <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1 rounded">
                {flow.source === 'live-delta' ? 'Δ%' : 'SIM'}
              </span>
            </div>
            <p className="font-semibold text-[#2E4038] flex items-center gap-1">
              <FlowIcon className="w-3.5 h-3.5 shrink-0" />
              {flow.status}
              {meta.flowRateLpm > 0 && flow.status !== 'Idle' && (
                <span className="text-[10px] text-[#73857D] tabular-nums">
                  (~{meta.flowRateLpm} L/min)
                </span>
              )}
            </p>
          </div>

          <p className="text-[10px] text-[#73857D] tabular-nums">
            Updated: {formatDate(tank.record_date)}
          </p>
        </div>
      </div>

      {/* Inline Alert Banner (Leakage or Low Level) */}
      {(isLeak || isLow) && (
        <div
          className={cn(
            'rounded-xl border px-3 py-2 text-[11px] font-medium flex items-center gap-2',
            isLeak
              ? 'border-rose-200 bg-rose-50/80 text-rose-800'
              : 'border-amber-200 bg-amber-50/80 text-amber-800'
          )}
        >
          {isLeak ? (
            <AlertOctagon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">
            {isLeak
              ? `Leakage: ${formatNumber(tank.liters_wasted)} L wasted`
              : `Low water level (<${LOW_LEVEL_THRESHOLD}%) — schedule refill`}
          </span>
        </div>
      )}

      {/* Footer Actions: Simulate Step + History */}
      <div className="pt-2.5 border-t border-[#EDF1EF] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1" title="Simulate tank level change without altering backend">
          <button
            type="button"
            onClick={() => onSimulateDelta?.(tank.tank_name, pct, -10)}
            disabled={pct <= 0}
            aria-label={`Simulate emptying ${tank.tank_name} by 10%`}
            className="inline-flex items-center justify-center rounded-lg border border-[#D4DDD8] bg-[#F8FAF9] hover:bg-amber-50 hover:border-amber-300 disabled:opacity-40 px-1.5 py-1 text-[10.5px] font-bold text-[#2E4038] transition-colors"
          >
            −10%
          </button>
          <button
            type="button"
            onClick={() => onSimulateDelta?.(tank.tank_name, pct, 10)}
            disabled={pct >= 100}
            aria-label={`Simulate filling ${tank.tank_name} by 10%`}
            className="inline-flex items-center justify-center rounded-lg border border-[#D4DDD8] bg-[#F8FAF9] hover:bg-sky-50 hover:border-sky-300 disabled:opacity-40 px-1.5 py-1 text-[10.5px] font-bold text-[#2E4038] transition-colors"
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
              className="inline-flex items-center justify-center rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 p-1 text-amber-800 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenHistory?.(tank)}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#1B4332] hover:bg-[#EEF9F0] transition-colors"
        >
          <History className="w-3.5 h-3.5" aria-hidden="true" />
          History
        </button>
      </div>
    </Card>
  );
}
