import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  Leaf,
  Package,
  Recycle,
  Truck,
} from 'lucide-react';
import { OVERFLOW_THRESHOLD, WARNING_THRESHOLD } from '../../data/wasteSmartData.js';
import { formatNumber } from '../../lib/format.js';
import { Card } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { cn } from '../../lib/utils.js';

const TYPE_META = {
  Wet: {
    icon: Leaf,
    tone: 'emerald',
    normalBar: 'from-[#7C3AED] to-[#3B82F6]',
  },
  Dry: {
    icon: Package,
    tone: 'slate',
    normalBar: 'from-[#475569] to-[#94A3B8]',
  },
  Recyclable: {
    icon: Recycle,
    tone: 'sky',
    normalBar: 'from-[#2563EB] to-[#60A5FA]',
  },
};

export function SmartBinCard({ bin, onCollect }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(bin.fill_percent || 0))));
  const isOverflow = pct >= OVERFLOW_THRESHOLD;
  const isWarning = !isOverflow && pct >= WARNING_THRESHOLD;
  const estWeightKg = +((Number(bin.capacity_kg || 40) * pct) / 100).toFixed(1);

  const meta = TYPE_META[bin.bin_type] || TYPE_META.Dry;
  const TypeIcon = meta.icon;

  const barGradient = isOverflow
    ? 'from-rose-800 via-rose-600 to-rose-400'
    : isWarning
    ? 'from-amber-800 via-amber-500 to-yellow-300'
    : 'from-emerald-800 via-emerald-500 to-teal-300';

  return (
    <Card
      className={cn(
        'flex flex-col justify-between gap-3.5 transition-all duration-300',
        isOverflow
          ? '!border-rose-500/60 shadow-[0_0_22px_rgba(255,92,108,0.14)]'
          : isWarning
          ? '!border-amber-500/50 shadow-[0_0_18px_rgba(255,181,71,0.10)]'
          : '!border-emerald-500/35'
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm font-extrabold text-[#F8FAFC] tracking-tight">
              {bin.bin_code}
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 border border-amber-300 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800">
              <FlaskConical className="w-2.5 h-2.5" aria-hidden="true" />
              SIM
            </span>
          </div>
          <p className="text-[11px] text-[#94A3B8] truncate mt-0.5">
            {bin.department_code} · {bin.room_or_zone}
          </p>
        </div>

        <Badge tone={meta.tone}>
          <TypeIcon className="w-3 h-3" aria-hidden="true" />
          {bin.bin_type}
        </Badge>
      </div>

      {/* Animated Visual Smart Bin Gauge */}
      <div className="flex items-center gap-4">
        <div className="flex flex-col items-center shrink-0">
          {/* Bin lid */}
          <div
            className={cn(
              'w-16 h-2 rounded-t-md border border-b-0 mb-0.5',
              isOverflow
                ? 'bg-rose-500 border-rose-600'
                : isWarning
                ? 'bg-amber-500 border-amber-600'
                : 'bg-[#7C3AED] border-[#7C3AED]'
            )}
          />
          {/* Bin body with animated fill */}
          <div className="relative w-14 h-24 rounded-b-xl rounded-t-sm border-2 border-[#47475D] bg-[#1B1B30] overflow-hidden shadow-inner">
            {[75, 50, 25].map((mark) => (
              <span
                key={mark}
                style={{ bottom: `${mark}%` }}
                className="absolute right-0 w-2 h-px bg-[#94A3B8]/45 z-10 pointer-events-none"
              />
            ))}
            <motion.div
              initial={{ height: '0%' }}
              animate={{ height: `${Math.max(pct, 3)}%` }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className={cn('absolute inset-x-0 bottom-0 bg-gradient-to-t', barGradient)}
            />
            <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
              <span
                className={cn(
                  'text-sm font-extrabold tabular-nums',
                  pct > 45 ? 'text-white drop-shadow-sm' : 'text-[#F8FAFC]'
                )}
              >
                {pct}%
              </span>
            </div>
          </div>
        </div>

        {/* Bin Metrics */}
        <div className="flex-1 min-w-0 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#94A3B8] text-[10.5px] font-semibold uppercase">Status</span>
            {isOverflow ? (
              <Badge tone="rose" dot>Overflow Risk</Badge>
            ) : isWarning ? (
              <Badge tone="amber" dot>Filling Fast</Badge>
            ) : (
              <Badge tone="emerald">Healthy</Badge>
            )}
          </div>

          <div>
            <p className="text-[10px] uppercase font-semibold text-[#94A3B8]">Estimated Load</p>
            <p className="font-extrabold text-[#F8FAFC] tabular-nums">
              {formatNumber(estWeightKg, 1)}{' '}
              <span className="font-normal text-[#94A3B8] text-[11px]">
                / {bin.capacity_kg} kg
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1 text-[10.5px] text-[#94A3B8]">
            <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate">Emptied: {bin.last_emptied}</span>
          </div>
        </div>
      </div>

      {/* Overflow Alert Note */}
      {isOverflow && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] font-medium text-rose-800 flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{bin.alert_note || `Bin at ${pct}% — dispatch collection immediately.`}</span>
        </div>
      )}

      {/* Collection Action Footer */}
      <div className="pt-2.5 border-t border-[#25253A] flex items-center justify-between gap-2">
        <span className="text-[10.5px] text-[#94A3B8]">
          {pct <= 10 ? 'Recently collected' : isOverflow ? 'Action required' : 'Normal schedule'}
        </span>
        <button
          type="button"
          onClick={() => onCollect?.(bin)}
          disabled={pct <= 10}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold border transition-colors disabled:opacity-50',
            isOverflow
              ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600'
              : 'bg-[#211A35] hover:bg-[#2E1F4D] text-[#7C3AED] border-[#C4B5FD]'
          )}
        >
          {pct <= 10 ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Empty
            </>
          ) : (
            <>
              <Truck className="w-3.5 h-3.5" aria-hidden="true" />
              Mark Collected
            </>
          )}
        </button>
      </div>
    </Card>
  );
}
