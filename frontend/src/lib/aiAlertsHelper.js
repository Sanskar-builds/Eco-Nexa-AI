/**
 * Normalizes strictly REAL backend anomaly alerts (electricity, water, waste)
 * and persists local "Mark as Reviewed" history in localStorage.
 * NEVER fabricates or invents anomalies or claims predictions are verified.
 */

export const REVIEWED_ALERTS_KEY = 'econexa_reviewed_alerts_v1';

export function loadReviewedAlerts() {
  try {
    const raw = localStorage.getItem(REVIEWED_ALERTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveReviewedAlerts(map) {
  try {
    localStorage.setItem(REVIEWED_ALERTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors safely
  }
}

/**
 * Combines live backend alert records into a unified, deduplicated array.
 * Only includes records returned directly by backend endpoints.
 */
export function normalizeBackendAlerts({
  electricityAlerts = [],
  waterLeakages = [],
  classroomAlerts = [],
  aiUnusual = [],
  wasteAnalysis = null,
}) {
  const list = [];
  const seenKeys = new Set();

  // 1. Live electricity spikes from GET /api/electricity/unusual
  electricityAlerts.forEach((a) => {
    const id = `elec-${a.id ?? `${a.department_code}-${a.room_number}-${a.month}`}`;
    seenKeys.add(id);
    const ratio =
      Number(a.baseline_kwh) > 0
        ? Number(a.kwh_used || 0) / Number(a.baseline_kwh)
        : 1.25;
    const severity = ratio >= 1.35 ? 'Critical' : ratio >= 1.2 ? 'High' : 'Medium';
    list.push({
      id,
      type: 'electricity',
      severity,
      department: a.department_code || 'General',
      location: `${a.department_code || 'Dept'} · ${a.room_number || 'Room'}`,
      date: a.month || (a.record_date ? String(a.record_date).slice(0, 10) : ''),
      title: 'Electricity Consumption Spike',
      detail:
        a.alert_message ||
        `Usage ${a.kwh_used} kWh vs baseline ${a.baseline_kwh} kWh`,
      suggestedAction: 'Inspect HVAC/lights & log a maintenance ticket under Actions.',
      actionRoute: '/electricity',
      sourceEndpoint: 'GET /api/electricity/unusual',
    });
  });

  // 2. Live classroom after-hours alerts from GET /api/electricity/classroom-alerts
  classroomAlerts.forEach((ca, idx) => {
    const id = `class-${ca.id ?? `${ca.room_number}-${ca.timestamp || idx}`}`;
    if (seenKeys.has(id)) return;
    seenKeys.add(id);
    list.push({
      id,
      type: 'electricity',
      severity: 'Medium',
      department: ca.department_code || 'Academic',
      location: ca.room_number || 'Classroom',
      date: ca.timestamp ? String(ca.timestamp).slice(0, 10) : '',
      title: 'After-Hours Classroom Power Alert',
      detail:
        ca.message ||
        `Power active (${ca.watts ?? 0} W) outside scheduled class hours.`,
      suggestedAction: 'Verify room schedule & turn off idle fans/lights.',
      actionRoute: '/electricity',
      sourceEndpoint: 'GET /api/electricity/classroom-alerts',
    });
  });

  // 3. Live water leakages from GET /api/water/leakages
  waterLeakages.forEach((w) => {
    const id = `water-${w.id ?? `${w.department_code}-${w.tank_name}-${w.record_date}`}`;
    seenKeys.add(id);
    const wasted = Number(w.liters_wasted || 0);
    const level = Number(w.tank_level_percent ?? 100);
    const severity = wasted >= 1000 || level < 30 ? 'Critical' : 'High';
    list.push({
      id,
      type: 'water',
      severity,
      department: w.department_code || 'General',
      location: `${w.department_code || 'Dept'} · ${w.tank_name || 'Tank'}`,
      date: w.record_date ? String(w.record_date).slice(0, 10) : '',
      title: 'Water Leakage Detected',
      detail: `${wasted} L wasted · Tank level at ${w.tank_level_percent ?? '—'}%`,
      suggestedAction: 'Dispatch plumbing staff immediately to inspect valve & pipeline.',
      actionRoute: '/water',
      sourceEndpoint: 'GET /api/water/leakages',
    });
  });

  // 4. Any waste anomalies explicitly flagged by backend POST /api/ai/waste-analysis
  const backendWasteAlerts =
    wasteAnalysis?.alerts || wasteAnalysis?.anomalies || wasteAnalysis?.high_waste_alerts || [];
  if (Array.isArray(backendWasteAlerts)) {
    backendWasteAlerts.forEach((wa, idx) => {
      const id = `waste-${wa.id ?? idx}`;
      if (seenKeys.has(id)) return;
      seenKeys.add(id);
      list.push({
        id,
        type: 'waste',
        severity: wa.severity || 'High',
        department: wa.department_code || wa.department || 'Campus',
        location: wa.location || wa.department_code || 'Waste Zone',
        date: wa.date || '',
        title: wa.title || 'Unusual Waste Generation',
        detail: typeof wa === 'string' ? wa : wa.detail || wa.message || 'Flagged by backend waste analysis.',
        suggestedAction: 'Audit wet/dry segregation & schedule pickup.',
        actionRoute: '/waste',
        sourceEndpoint: 'POST /api/ai/waste-analysis',
      });
    });
  }

  // 5. Fallback / extra alerts directly from GET /api/ai/analysis unusual_consumption
  aiUnusual.forEach((u, idx) => {
    const type = u.type === 'water' ? 'water' : u.type === 'waste' ? 'waste' : 'electricity';
    // Avoid duplicating identical alerts already pulled from dedicated endpoints
    const duplicate = list.some(
      (existing) =>
        existing.type === type &&
        u.location &&
        existing.location.toLowerCase().includes(String(u.location).toLowerCase().split('(')[0].trim())
    );
    if (duplicate) return;
    const id = `ai-${type}-${idx}-${u.location || 'loc'}`;
    list.push({
      id,
      type,
      severity: type === 'water' ? 'High' : 'Medium',
      department: u.department_code || 'Campus',
      location: u.location || 'Campus',
      date: u.date || '',
      title:
        type === 'water'
          ? 'Water Anomaly (AI Analysis)'
          : type === 'waste'
          ? 'Waste Anomaly (AI Analysis)'
          : 'Electricity Anomaly (AI Analysis)',
      detail: u.detail || 'Flagged by GET /api/ai/analysis',
      suggestedAction: 'Inspect corresponding resource dashboard and assign a ticket.',
      actionRoute: type === 'water' ? '/water' : type === 'waste' ? '/waste' : '/electricity',
      sourceEndpoint: 'GET /api/ai/analysis',
    });
  });

  // Sort Critical -> High -> Medium
  const order = { Critical: 0, High: 1, Medium: 2 };
  return list.sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3));
}
