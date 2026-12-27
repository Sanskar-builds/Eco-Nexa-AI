/**
 * Clearly separated SIMULATED tank metadata & fallback history for Animated Water Tank Monitoring.
 * Real sensor fields (`tank_level_percent`, `liters_consumed`, `liters_wasted`, `leakage_detected`, `record_date`)
 * always come directly from GET /api/water/tanks and GET /api/water.
 */

export const LOW_LEVEL_THRESHOLD = 35;

const SIMULATED_TANK_CAPACITIES = {
  'Tank-A1': { capacityLiters: 10000, defaultFlow: 'emptying', flowRateLpm: 18, location: 'Block A · Roof' },
  'Tank-B1': { capacityLiters: 8000, defaultFlow: 'filling', flowRateLpm: 24, location: 'Block B · Roof' },
  'Tank-C1': { capacityLiters: 12000, defaultFlow: 'idle', flowRateLpm: 0, location: 'Block C · Overhead' },
  'Tank-D1': { capacityLiters: 9000, defaultFlow: 'emptying', flowRateLpm: 14, location: 'Hostel Wing · Roof' },
};

/**
 * Returns clearly marked simulated capacity & default flow state for a tank name.
 */
export function getSimulatedTankMeta(tankName) {
  if (SIMULATED_TANK_CAPACITIES[tankName]) {
    return SIMULATED_TANK_CAPACITIES[tankName];
  }
  return {
    capacityLiters: 10000,
    defaultFlow: 'idle',
    flowRateLpm: 0,
    location: 'Campus Overhead Tank',
  };
}

/**
 * Derives filling / emptying / idle state.
 * Prefers actual delta when level changed; otherwise falls back to simulated default flow.
 */
export function resolveFlowStatus(deltaPct, defaultFlow = 'idle', leakageDetected = false) {
  if (deltaPct > 0) return { status: 'Filling', source: 'live-delta', tone: 'sky' };
  if (deltaPct < 0) return { status: 'Emptying', source: 'live-delta', tone: 'amber' };
  if (leakageDetected) return { status: 'Emptying', source: 'simulated', tone: 'rose' };
  if (defaultFlow === 'filling') return { status: 'Filling', source: 'simulated', tone: 'sky' };
  if (defaultFlow === 'emptying') return { status: 'Emptying', source: 'simulated', tone: 'amber' };
  return { status: 'Idle', source: 'simulated', tone: 'slate' };
}

/**
 * Builds a 7-day trend combining real backend records (tagged `Live`) with clearly
 * marked simulated baseline points when fewer than 3 backend readings exist for a tank.
 */
export function buildTankHistorySeries(tank, liveRecords = []) {
  const tankLive = liveRecords
    .filter((r) => r.tank_name === tank.tank_name)
    .sort((a, b) => String(a.record_date).localeCompare(String(b.record_date)));

  const currentPct = Math.max(0, Math.min(100, Number(tank.tank_level_percent || 0)));
  const currentConsumed = Number(tank.liters_consumed || 0);

  if (tankLive.length >= 3) {
    return {
      isSimulatedFallback: false,
      points: tankLive.map((r) => ({
        date: String(r.record_date).slice(5),
        fullDate: String(r.record_date),
        level: Number(r.tank_level_percent || 0),
        consumed: Number(r.liters_consumed || 0),
        wasted: Number(r.liters_wasted || 0),
        source: 'Live API',
      })),
    };
  }

  // Deterministic clearly labelled 7-day simulated series ending on the real latest reading
  const offsets = [-12, -5, 4, -8, 6, -3, 0];
  const consOffsets = [0.84, 0.96, 1.08, 0.91, 1.12, 0.95, 1.0];
  const labels = ['Day -6', 'Day -5', 'Day -4', 'Day -3', 'Day -2', 'Yesterday', 'Latest (Live)'];

  const seed = String(tank.tank_name || 'tank')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return {
    isSimulatedFallback: true,
    points: labels.map((label, i) => {
      const isLast = i === labels.length - 1;
      const jitter = ((seed + i * 7) % 9) - 4;
      const simLevel = isLast
        ? currentPct
        : Math.max(12, Math.min(98, Math.round(currentPct + offsets[i] + jitter)));
      const simCons = isLast
        ? currentConsumed
        : Math.max(0, Math.round((currentConsumed || 2400) * consOffsets[i]));
      return {
        date: label,
        fullDate: isLast ? String(tank.record_date || 'Latest') : label,
        level: simLevel,
        consumed: simCons,
        wasted: isLast ? Number(tank.liters_wasted || 0) : Math.round(simCons * 0.04),
        source: isLast ? 'Live API' : 'Simulated',
      };
    }),
  };
}
