/**
 * Clearly labelled SIMULATED demo datasets for the Main Admin Dashboard.
 * Supports date filtering: Today, This Week, This Month, and Custom Date.
 */

export const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'custom', label: 'Custom Date' },
];

const SIMULATED_DATASETS = {
  today: {
    periodLabel: 'Today · 24h Hourly Snapshot',
    kpis: {
      electricityKwh: 1240,
      electricityDelta: '-4.2%',
      electricitySub: 'vs 1,294 kWh yesterday',
      waterLiters: 4820,
      waterDelta: '+2.1%',
      waterSub: '290 L wastage flagged',
      wasteKg: 118.5,
      wasteDelta: '-6.0%',
      wasteSub: '46.2% segregated & recycled',
      sustainabilityScore: 84.6,
      scoreDelta: '+1.8 pts',
      scoreLabel: 'Very Good',
    },
    electricitySeries: [
      { label: '06:00', kwh: 110, baseline: 120 },
      { label: '09:00', kwh: 215, baseline: 195 },
      { label: '12:00', kwh: 285, baseline: 250 },
      { label: '15:00', kwh: 260, baseline: 245 },
      { label: '18:00', kwh: 195, baseline: 210 },
      { label: '21:00', kwh: 175, baseline: 185 },
    ],
    waterSeries: [
      { label: '06:00', consumed: 680, wasted: 20 },
      { label: '09:00', consumed: 1020, wasted: 85 },
      { label: '12:00', consumed: 1140, wasted: 95 },
      { label: '15:00', consumed: 860, wasted: 40 },
      { label: '18:00', consumed: 640, wasted: 30 },
      { label: '21:00', consumed: 480, wasted: 20 },
    ],
    wasteSeries: [
      { label: 'Block A', wet: 18, dry: 14, recyclable: 11 },
      { label: 'Block B', wet: 22, dry: 16, recyclable: 10 },
      { label: 'Block C', wet: 9, dry: 8, recyclable: 7 },
      { label: 'Canteen', wet: 26, dry: 10, recyclable: 6 },
    ],
    departments: [
      { code: 'CSE', name: 'Computer Science', electricity: 390, water: 1480, waste: 31.5, score: 78 },
      { code: 'MECH', name: 'Mechanical Engg.', electricity: 340, water: 1260, waste: 36.0, score: 82 },
      { code: 'ECE', name: 'Electronics & Comm.', electricity: 270, water: 1040, waste: 24.0, score: 92 },
      { code: 'CIVIL', name: 'Civil Engg.', electricity: 240, water: 1040, waste: 27.0, score: 86 },
    ],
    alerts: [
      {
        id: 'a-1',
        type: 'electricity',
        severity: 'high',
        title: 'Peak Load Spike · CSE Lab-101',
        detail: '12:00 load hit 285 kWh (14% above hourly baseline).',
        time: '18 mins ago',
        to: '/electricity',
      },
      {
        id: 'a-2',
        type: 'water',
        severity: 'high',
        title: 'Flow Anomaly · Tank-A1 Pipe',
        detail: 'Continuous night-line trickle estimated at 95 L/hr.',
        time: '42 mins ago',
        to: '/water',
      },
      {
        id: 'a-3',
        type: 'waste',
        severity: 'medium',
        title: 'Bin Capacity 88% · Canteen Dry Bin',
        detail: 'Schedule MRF pickup before evening rush.',
        time: '1 hr ago',
        to: '/waste',
      },
    ],
    activities: [
      { id: 'act-1', actor: 'Rohan Kulkarni', role: 'Electricity Admin', action: 'Logged Lab-101 afternoon meter reading (260 kWh).', time: '12 mins ago', tone: 'amber' },
      { id: 'act-2', actor: 'Meera Nair', role: 'Water Admin', action: 'Assigned plumbing inspection for Tank-A1 valve.', time: '35 mins ago', tone: 'sky' },
      { id: 'act-3', actor: 'Kabir Joshi', role: 'Waste Admin', action: 'Recorded 26 kg wet waste transfer to compost pit.', time: '1 hr ago', tone: 'emerald' },
      { id: 'act-4', actor: 'Ananya Deshmukh', role: 'Main Admin', action: 'Reviewed daily sustainability KPIs across 4 blocks.', time: '2 hrs ago', tone: 'forest' },
    ],
  },

  week: {
    periodLabel: 'This Week · Mon–Sun Trend',
    kpis: {
      electricityKwh: 8420,
      electricityDelta: '-5.8%',
      electricitySub: 'vs 8,938 kWh last week',
      waterLiters: 31450,
      waterDelta: '-3.4%',
      waterSub: '1,420 L wastage detected',
      wasteKg: 742.0,
      wasteDelta: '-4.1%',
      wasteSub: '43.5% segregated & recycled',
      sustainabilityScore: 86.2,
      scoreDelta: '+2.4 pts',
      scoreLabel: 'Strong',
    },
    electricitySeries: [
      { label: 'Mon', kwh: 1280, baseline: 1320 },
      { label: 'Tue', kwh: 1340, baseline: 1320 },
      { label: 'Wed', kwh: 1410, baseline: 1320 },
      { label: 'Thu', kwh: 1260, baseline: 1300 },
      { label: 'Fri', kwh: 1220, baseline: 1300 },
      { label: 'Sat', kwh: 980, baseline: 1050 },
      { label: 'Sun', kwh: 930, baseline: 1000 },
    ],
    waterSeries: [
      { label: 'Mon', consumed: 4720, wasted: 180 },
      { label: 'Tue', consumed: 4890, wasted: 260 },
      { label: 'Wed', consumed: 5120, wasted: 390 },
      { label: 'Thu', consumed: 4580, wasted: 190 },
      { label: 'Fri', consumed: 4490, wasted: 170 },
      { label: 'Sat', consumed: 3950, wasted: 120 },
      { label: 'Sun', consumed: 3700, wasted: 110 },
    ],
    wasteSeries: [
      { label: 'Mon', wet: 62, dry: 48, recyclable: 34 },
      { label: 'Tue', wet: 58, dry: 52, recyclable: 38 },
      { label: 'Wed', wet: 65, dry: 49, recyclable: 40 },
      { label: 'Thu', wet: 54, dry: 46, recyclable: 37 },
      { label: 'Fri', wet: 59, dry: 44, recyclable: 36 },
      { label: 'Sat', wet: 42, dry: 33, recyclable: 27 },
      { label: 'Sun', wet: 39, dry: 29, recyclable: 24 },
    ],
    departments: [
      { code: 'CSE', name: 'Computer Science', electricity: 2640, water: 9420, waste: 196.0, score: 79 },
      { code: 'MECH', name: 'Mechanical Engg.', electricity: 2310, water: 8280, waste: 228.0, score: 83 },
      { code: 'ECE', name: 'Electronics & Comm.', electricity: 1840, water: 6950, waste: 152.0, score: 93 },
      { code: 'CIVIL', name: 'Civil Engg.', electricity: 1630, water: 6800, waste: 166.0, score: 88 },
    ],
    alerts: [
      {
        id: 'w-1',
        type: 'electricity',
        severity: 'high',
        title: 'Mid-week Spike · CSE Lab-101',
        detail: 'Wednesday reached 1,410 kWh across Block A labs.',
        time: 'Wed · 16:40',
        to: '/electricity',
      },
      {
        id: 'w-2',
        type: 'water',
        severity: 'high',
        title: 'Tank-A1 Leakage Alert',
        detail: 'Weekly wastage reached 390 L before partial fix.',
        time: 'Wed · 11:20',
        to: '/water',
      },
      {
        id: 'w-3',
        type: 'waste',
        severity: 'medium',
        title: 'Low Segregation · Workshop Gate',
        detail: 'Dry/wet mix rate rose 8% near Mechanical Block B.',
        time: 'Thu · 09:15',
        to: '/waste',
      },
    ],
    activities: [
      { id: 'wa-1', actor: 'Green Hygiene Squad', role: 'Waste Ops', action: 'Cleared & sorted 228 kg scrap from Block B.', time: 'Yesterday', tone: 'emerald' },
      { id: 'wa-2', actor: 'Rohan Kulkarni', role: 'Electricity Admin', action: 'Enabled auto-sleep policy on 40 CSE lab PCs.', time: '2 days ago', tone: 'amber' },
      { id: 'wa-3', actor: 'Meera Nair', role: 'Water Admin', action: 'Completed aerator retrofit check in Block C.', time: '3 days ago', tone: 'sky' },
      { id: 'wa-4', actor: 'Ananya Deshmukh', role: 'Main Admin', action: 'Published weekly eco score snapshot for all 4 blocks.', time: '4 days ago', tone: 'forest' },
    ],
  },

  month: {
    periodLabel: 'This Month · Dec 2026 Overview',
    kpis: {
      electricityKwh: 32840,
      electricityDelta: '-7.4%',
      electricitySub: 'vs 35,460 kWh last month',
      waterLiters: 124600,
      waterDelta: '-4.8%',
      waterSub: '4,890 L wastage flagged',
      wasteKg: 2980,
      wasteDelta: '-6.2%',
      wasteSub: '41.8% segregated & recycled',
      sustainabilityScore: 87.4,
      scoreDelta: '+3.1 pts',
      scoreLabel: 'Excellent',
    },
    electricitySeries: [
      { label: 'Wk 1', kwh: 8920, baseline: 9100 },
      { label: 'Wk 2', kwh: 8460, baseline: 8900 },
      { label: 'Wk 3', kwh: 8140, baseline: 8700 },
      { label: 'Wk 4', kwh: 7320, baseline: 8400 },
    ],
    waterSeries: [
      { label: 'Wk 1', consumed: 33200, wasted: 1480 },
      { label: 'Wk 2', consumed: 31800, wasted: 1290 },
      { label: 'Wk 3', consumed: 30900, wasted: 1180 },
      { label: 'Wk 4', consumed: 28700, wasted: 940 },
    ],
    wasteSeries: [
      { label: 'Wk 1', wet: 420, dry: 340, recyclable: 265 },
      { label: 'Wk 2', wet: 395, dry: 320, recyclable: 280 },
      { label: 'Wk 3', wet: 380, dry: 310, recyclable: 295 },
      { label: 'Wk 4', wet: 355, dry: 280, recyclable: 310 },
    ],
    departments: [
      { code: 'CSE', name: 'Computer Science', electricity: 10240, water: 36800, waste: 785, score: 78 },
      { code: 'MECH', name: 'Mechanical Engg.', electricity: 9120, water: 33400, waste: 920, score: 83 },
      { code: 'ECE', name: 'Electronics & Comm.', electricity: 7180, water: 27900, waste: 615, score: 94 },
      { code: 'CIVIL', name: 'Civil Engg.', electricity: 6300, water: 26500, waste: 660, score: 89 },
    ],
    alerts: [
      {
        id: 'm-1',
        type: 'electricity',
        severity: 'high',
        title: 'Unusual Spike · CSE Lab-101',
        detail: '36% above monthly baseline — HVAC & idle PCs flagged.',
        time: 'Active',
        to: '/electricity',
      },
      {
        id: 'm-2',
        type: 'water',
        severity: 'high',
        title: 'Leakage Detected · Block A Tank-A1',
        detail: '1,450 L wasted; tank dropped to 42% during peak window.',
        time: 'Active',
        to: '/water',
      },
      {
        id: 'm-3',
        type: 'waste',
        severity: 'medium',
        title: 'Compost Opportunity · Block B',
        detail: 'Shift 18% more organic canteen waste to composting unit.',
        time: '2 days ago',
        to: '/waste',
      },
    ],
    activities: [
      { id: 'ma-1', actor: 'Eco-Nexa AI', role: 'AI Engine', action: 'Generated December sustainability forecast (-8% projected kWh).', time: '2 hrs ago', tone: 'forest' },
      { id: 'ma-2', actor: 'Ramesh Plumbing Team', role: 'Maintenance', action: 'Dispatched valve inspection for Block A 2nd floor washroom.', time: '5 hrs ago', tone: 'sky' },
      { id: 'ma-3', actor: 'ECE Department', role: 'Leaderboard', action: 'Ranked #1 Green Champion with 93.5 / 100 Eco Score.', time: 'Yesterday', tone: 'emerald' },
      { id: 'ma-4', actor: 'Rohan Kulkarni', role: 'Electricity Admin', action: 'Verified 420 kWh saved from Block A LED retrofit.', time: '2 days ago', tone: 'amber' },
      { id: 'ma-5', actor: 'Kabir Joshi', role: 'Waste Admin', action: 'Sent 310 kg sorted recyclables to campus MRF facility.', time: '3 days ago', tone: 'emerald' },
    ],
  },
};

/**
 * Returns simulated dataset for the selected preset or custom date range.
 * Custom date ranges deterministically scale metrics based on number of days selected.
 */
export function getSimulatedDashboardData(preset, customFrom, customTo) {
  if (preset !== 'custom') {
    return SIMULATED_DATASETS[preset] || SIMULATED_DATASETS.month;
  }

  const from = customFrom ? new Date(customFrom) : null;
  const to = customTo ? new Date(customTo) : null;
  let days = 7;
  let label = 'Custom Range · 7 days (default)';

  if (from && to && !Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime()) && to >= from) {
    days = Math.max(1, Math.min(90, Math.round((to - from) / 86400000) + 1));
    const fmt = (d) =>
      d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    label = `Custom · ${fmt(from)} – ${fmt(to)} (${days} day${days > 1 ? 's' : ''})`;
  }

  const base = SIMULATED_DATASETS.month;
  const factor = +(days / 30).toFixed(2);
  const scale = (n) => Math.max(1, Math.round(n * factor));

  return {
    ...base,
    periodLabel: label,
    kpis: {
      electricityKwh: scale(base.kpis.electricityKwh),
      electricityDelta: '-5.1%',
      electricitySub: `Simulated over ${days} day${days > 1 ? 's' : ''}`,
      waterLiters: scale(base.kpis.waterLiters),
      waterDelta: '-2.9%',
      waterSub: `${scale(base.kpis.waterLiters * 0.04)} L est. wastage`,
      wasteKg: Math.round(base.kpis.wasteKg * factor * 10) / 10,
      wasteDelta: '-3.8%',
      wasteSub: '42.4% segregated & recycled',
      sustainabilityScore: 86.1,
      scoreDelta: '+2.0 pts',
      scoreLabel: 'Strong',
    },
    electricitySeries: base.electricitySeries.map((pt, i) => ({
      label: `P${i + 1}`,
      kwh: scale(pt.kwh),
      baseline: scale(pt.baseline),
    })),
    waterSeries: base.waterSeries.map((pt, i) => ({
      label: `P${i + 1}`,
      consumed: scale(pt.consumed),
      wasted: scale(pt.wasted),
    })),
    wasteSeries: base.wasteSeries.map((pt, i) => ({
      label: `P${i + 1}`,
      wet: scale(pt.wet),
      dry: scale(pt.dry),
      recyclable: scale(pt.recyclable),
    })),
    departments: base.departments.map((d) => ({
      ...d,
      electricity: scale(d.electricity),
      water: scale(d.water),
      waste: Math.round(d.waste * factor * 10) / 10,
    })),
  };
}
