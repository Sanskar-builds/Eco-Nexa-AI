/**
 * Clearly labelled DEMO / Simulated sensor data for the Water Monitoring Dashboard.
 * Ready to swap with live backend telemetry from GET /api/water, /api/water/tanks & Socket.IO.
 */

export const WATER_DEMO_DEPARTMENTS = [
  { code: 'CSIT', name: 'BTech CSIT' },
  { code: 'CSE', name: 'Computer Science & Engg.' },
  { code: 'MECH', name: 'Mechanical Engg.' },
  { code: 'ECE', name: 'Electronics & Comm.' },
  { code: 'CIVIL', name: 'Civil Engg.' },
];

/**
 * Overhead & underground tanks with simulated level, flow status, and stored water age.
 * `stored_age_hours: null` intentionally demonstrates graceful handling when age sensor data is unavailable.
 */
export const DEMO_WATER_TANKS = [
  {
    id: 'tank-a1',
    tank_name: 'Tank-A1',
    location: 'Block A · Rooftop',
    department_code: 'CSE',
    department_name: 'Computer Science & Engg.',
    capacity_liters: 10000,
    tank_level_percent: 42,
    tank_status: 'Leakage',
    pump_active: false,
    daily_consumed_liters: 6900,
    liters_wasted: 1450,
    leakage_detected: true,
    stored_age_hours: 38,
    record_date: '2026-12-27',
    leak_note: 'Continuous pipe drop detected on 2nd floor washroom riser.',
  },
  {
    id: 'tank-csit',
    tank_name: 'Tank-CS1',
    location: 'CSIT Block · Rooftop',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    capacity_liters: 8000,
    tank_level_percent: 86,
    tank_status: 'Filling',
    pump_active: true,
    daily_consumed_liters: 4450,
    liters_wasted: 110,
    leakage_detected: false,
    stored_age_hours: 6,
    record_date: '2026-12-27',
    leak_note: null,
  },
  {
    id: 'tank-b1',
    tank_name: 'Tank-B1',
    location: 'Block B · Overhead',
    department_code: 'MECH',
    department_name: 'Mechanical Engg.',
    capacity_liters: 10000,
    tank_level_percent: 84,
    tank_status: 'Normal',
    pump_active: false,
    daily_consumed_liters: 3800,
    liters_wasted: 120,
    leakage_detected: false,
    stored_age_hours: 18,
    record_date: '2026-12-27',
    leak_note: null,
  },
  {
    id: 'tank-c1',
    tank_name: 'Tank-C1',
    location: 'Block C · Overhead',
    department_code: 'ECE',
    department_name: 'Electronics & Comm.',
    capacity_liters: 7500,
    tank_level_percent: 94,
    tank_status: 'Full',
    pump_active: false,
    daily_consumed_liters: 2900,
    liters_wasted: 80,
    leakage_detected: false,
    stored_age_hours: 11,
    record_date: '2026-12-27',
    leak_note: null,
  },
  {
    id: 'tank-d1',
    tank_name: 'Tank-D1',
    location: 'Block D · Rooftop',
    department_code: 'CIVIL',
    department_name: 'Civil Engg.',
    capacity_liters: 8000,
    tank_level_percent: 18,
    tank_status: 'Low',
    pump_active: true,
    daily_consumed_liters: 3100,
    liters_wasted: 240,
    leakage_detected: false,
    stored_age_hours: 52,
    record_date: '2026-12-27',
    leak_note: null,
  },
  {
    id: 'tank-res',
    tank_name: 'Reserve-UG',
    location: 'Main Yard · Underground',
    department_code: 'CIVIL',
    department_name: 'Civil Engg.',
    capacity_liters: 15000,
    tank_level_percent: 4,
    tank_status: 'Empty',
    pump_active: false,
    daily_consumed_liters: 950,
    liters_wasted: 540,
    leakage_detected: true,
    stored_age_hours: null, // Intentionally unavailable to show graceful UI fallback
    record_date: '2026-12-27',
    leak_note: 'Float valve stuck near drain line — refill halted pending check.',
  },
];

export const DAILY_WATER_SERIES = [
  { label: '06:00', consumed: 1420, wasted: 90 },
  { label: '09:00', consumed: 3850, wasted: 420 },
  { label: '12:00', consumed: 4920, wasted: 610 },
  { label: '15:00', consumed: 4180, wasted: 490 },
  { label: '18:00', consumed: 3260, wasted: 340 },
  { label: '21:00', consumed: 2470, wasted: 290 },
  { label: '00:00', consumed: 2000, wasted: 300 },
];

export const MONTHLY_WATER_SERIES = [
  { label: 'Jul', consumed: 582000, wasted: 31200 },
  { label: 'Aug', consumed: 618000, wasted: 34800 },
  { label: 'Sep', consumed: 594000, wasted: 29100 },
  { label: 'Oct', consumed: 642000, wasted: 41600 },
  { label: 'Nov', consumed: 605000, wasted: 32900 },
  { label: 'Dec', consumed: 628000, wasted: 36400 },
];

export const DEMO_WATER_HISTORY = [
  { id: 'wh-1', tank_name: 'Tank-A1', department_code: 'CSE', record_date: '2026-12-27', tank_status: 'Leakage', tank_level_percent: 42, liters_consumed: 6900, liters_wasted: 1450, stored_age_hours: 38, leakage_detected: true },
  { id: 'wh-2', tank_name: 'Tank-CS1', department_code: 'CSIT', record_date: '2026-12-27', tank_status: 'Filling', tank_level_percent: 86, liters_consumed: 4450, liters_wasted: 110, stored_age_hours: 6, leakage_detected: false },
  { id: 'wh-3', tank_name: 'Tank-B1', department_code: 'MECH', record_date: '2026-12-27', tank_status: 'Normal', tank_level_percent: 84, liters_consumed: 3800, liters_wasted: 120, stored_age_hours: 18, leakage_detected: false },
  { id: 'wh-4', tank_name: 'Tank-C1', department_code: 'ECE', record_date: '2026-12-27', tank_status: 'Full', tank_level_percent: 94, liters_consumed: 2900, liters_wasted: 80, stored_age_hours: 11, leakage_detected: false },
  { id: 'wh-5', tank_name: 'Tank-D1', department_code: 'CIVIL', record_date: '2026-12-27', tank_status: 'Low', tank_level_percent: 18, liters_consumed: 3100, liters_wasted: 240, stored_age_hours: 52, leakage_detected: false },
  { id: 'wh-6', tank_name: 'Reserve-UG', department_code: 'CIVIL', record_date: '2026-12-27', tank_status: 'Empty', tank_level_percent: 4, liters_consumed: 950, liters_wasted: 540, stored_age_hours: null, leakage_detected: true },
  { id: 'wh-7', tank_name: 'Tank-A1', department_code: 'CSE', record_date: '2026-12-26', tank_status: 'Normal', tank_level_percent: 78, liters_consumed: 4200, liters_wasted: 180, stored_age_hours: 14, leakage_detected: false },
  { id: 'wh-8', tank_name: 'Tank-CS1', department_code: 'CSIT', record_date: '2026-12-26', tank_status: 'Normal', tank_level_percent: 72, liters_consumed: 4180, liters_wasted: 95, stored_age_hours: 12, leakage_detected: false },
];

export function formatWaterAge(hours) {
  if (hours === null || hours === undefined || Number.isNaN(Number(hours))) {
    return 'N/A';
  }
  const h = Number(hours);
  if (h < 24) return `${h} hr${h !== 1 ? 's' : ''}`;
  const days = Math.floor(h / 24);
  const rem = h % 24;
  return rem > 0 ? `${days}d ${rem}h` : `${days}d`;
}
