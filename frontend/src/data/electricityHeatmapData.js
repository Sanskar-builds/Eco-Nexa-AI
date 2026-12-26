/**
 * Clearly labelled SIMULATED sensor dataset for the interactive Electricity Room Heatmap.
 * No backend modifications required; ready to swap with live smart-meter & relay telemetry.
 */

export const HEATMAP_DATE_PRESETS = [
  { value: '2026-12-27', label: 'Today (27 Dec 2026)', factor: 1.0, note: 'Peak weekday simulation' },
  { value: '2026-12-26', label: 'Yesterday (26 Dec 2026)', factor: 0.91, note: 'Standard weekday load' },
  { value: '2026-12-25', label: '25 Dec 2026', factor: 0.62, note: 'Reduced holiday schedule' },
  { value: '2026-12-20', label: '20 Dec 2026', factor: 1.08, note: 'Exam prep high-load day' },
];

export const HEATMAP_DEPARTMENTS = [
  { code: 'CSE', name: 'Computer Science & Engg.' },
  { code: 'CSIT', name: 'BTech CSIT' },
  { code: 'ECE', name: 'Electronics & Comm.' },
  { code: 'MECH', name: 'Mechanical Engg.' },
  { code: 'CIVIL', name: 'Civil Engg.' },
];

export const HEATMAP_FLOORS = [1, 2, 3];

export const BASE_ROOM_SENSORS = [
  // CSE Department (4 rooms across Floors 1-3)
  {
    id: 'cse-lab-101',
    department_code: 'CSE',
    department_name: 'Computer Science & Engg.',
    floor: 1,
    room_number: 'Lab-101',
    room_name: 'AI & ML Compute Lab',
    room_type: 'Lab',
    daily_kwh: 96.4,
    daily_baseline_kwh: 68.0,
    monthly_kwh: 2450,
    monthly_baseline_kwh: 1800,
    daily_prev_kwh: 74.2,
    monthly_prev_kwh: 2040,
    peak_hour: '02:00 PM',
    occupancy: '54 / 60',
    devices: {
      fans: { on: 6, total: 6, state: 'ON' },
      lights: { on: 12, total: 12, state: 'ON' },
      other: { on: 58, total: 60, state: 'ON', label: 'Workstations & 4 ACs' },
    },
    alert_message: '36% above baseline — 4 ACs & 58 workstations running continuously.',
    last_updated: 'Just now',
  },
  {
    id: 'cse-104',
    department_code: 'CSE',
    department_name: 'Computer Science & Engg.',
    floor: 1,
    room_number: 'Room-104',
    room_name: 'Lecture Hall 104',
    room_type: 'Classroom',
    daily_kwh: 18.2,
    daily_baseline_kwh: 22.0,
    monthly_kwh: 520,
    monthly_baseline_kwh: 630,
    daily_prev_kwh: 20.5,
    monthly_prev_kwh: 590,
    peak_hour: '10:30 AM',
    occupancy: '12 / 65',
    devices: {
      fans: { on: 2, total: 6, state: 'ON' },
      lights: { on: 2, total: 8, state: 'ON' },
      other: { on: 0, total: 2, state: 'OFF', label: 'Projector & AC' },
    },
    last_updated: '3 mins ago',
  },
  {
    id: 'cse-lab-205',
    department_code: 'CSE',
    department_name: 'Computer Science & Engg.',
    floor: 2,
    room_number: 'Lab-205',
    room_name: 'Cloud & Systems Lab',
    room_type: 'Lab',
    daily_kwh: 62.5,
    daily_baseline_kwh: 54.0,
    monthly_kwh: 1690,
    monthly_baseline_kwh: 1500,
    daily_prev_kwh: 55.0,
    monthly_prev_kwh: 1540,
    peak_hour: '03:15 PM',
    occupancy: '38 / 45',
    devices: {
      fans: { on: 5, total: 6, state: 'ON' },
      lights: { on: 8, total: 10, state: 'ON' },
      other: { on: 39, total: 45, state: 'ON', label: 'Desktop PCs & Server' },
    },
    alert_message: 'Moderate-high load — 15% above daily target during lab batch.',
    last_updated: '2 mins ago',
  },
  {
    id: 'cse-301',
    department_code: 'CSE',
    department_name: 'Computer Science & Engg.',
    floor: 3,
    room_number: 'Sem-301',
    room_name: 'CSE Seminar Hall',
    room_type: 'Seminar Hall',
    daily_kwh: 14.0,
    daily_baseline_kwh: 28.0,
    monthly_kwh: 480,
    monthly_baseline_kwh: 780,
    daily_prev_kwh: 24.0,
    monthly_prev_kwh: 690,
    peak_hour: '11:00 AM',
    occupancy: '0 / 120',
    devices: {
      fans: { on: 0, total: 8, state: 'OFF' },
      lights: { on: 0, total: 16, state: 'OFF' },
      other: { on: 0, total: 4, state: 'OFF', label: 'AV & Split ACs' },
    },
    last_updated: '5 mins ago',
  },

  // CSIT Department (4 rooms across Floors 1-3)
  {
    id: 'csit-201',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    floor: 2,
    room_number: 'CSIT-201',
    room_name: 'Section A Classroom',
    room_type: 'Classroom',
    daily_kwh: 23.4,
    daily_baseline_kwh: 22.0,
    monthly_kwh: 640,
    monthly_baseline_kwh: 620,
    daily_prev_kwh: 21.8,
    monthly_prev_kwh: 615,
    peak_hour: '11:30 AM',
    occupancy: '48 / 60',
    devices: {
      fans: { on: 4, total: 6, state: 'ON' },
      lights: { on: 6, total: 8, state: 'ON' },
      other: { on: 1, total: 2, state: 'ON', label: 'Smart Board & AC' },
    },
    last_updated: '2 mins ago',
  },
  {
    id: 'csit-202',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    floor: 2,
    room_number: 'CSIT-202',
    room_name: 'Section B Classroom',
    room_type: 'Classroom',
    daily_kwh: 34.8,
    daily_baseline_kwh: 23.0,
    monthly_kwh: 910,
    monthly_baseline_kwh: 650,
    daily_prev_kwh: 25.1,
    monthly_prev_kwh: 740,
    peak_hour: '01:45 PM',
    occupancy: '52 / 60',
    devices: {
      fans: { on: 6, total: 6, state: 'ON' },
      lights: { on: 8, total: 8, state: 'ON' },
      other: { on: 2, total: 2, state: 'ON', label: 'Dual ACs & Projector' },
    },
    alert_message: 'High usage — 40%+ above baseline with both ACs left ON after break.',
    last_updated: '1 min ago',
  },
  {
    id: 'csit-203',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    floor: 3,
    room_number: 'CSIT-203',
    room_name: 'Section C Classroom',
    room_type: 'Classroom',
    daily_kwh: 17.5,
    daily_baseline_kwh: 22.0,
    monthly_kwh: 560,
    monthly_baseline_kwh: 620,
    daily_prev_kwh: 19.2,
    monthly_prev_kwh: 590,
    peak_hour: '10:00 AM',
    occupancy: '31 / 60',
    devices: {
      fans: { on: 3, total: 6, state: 'ON' },
      lights: { on: 4, total: 8, state: 'ON' },
      other: { on: 0, total: 2, state: 'OFF', label: 'AC & Display' },
    },
    last_updated: '4 mins ago',
  },
  {
    id: 'csit-lab-101',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    floor: 1,
    room_number: 'Lab-01',
    room_name: 'Full-Stack Web Lab',
    room_type: 'Lab',
    daily_kwh: 69.2,
    daily_baseline_kwh: 52.0,
    monthly_kwh: 1840,
    monthly_baseline_kwh: 1450,
    daily_prev_kwh: 58.6,
    monthly_prev_kwh: 1590,
    peak_hour: '04:00 PM',
    occupancy: '42 / 45',
    devices: {
      fans: { on: 6, total: 6, state: 'ON' },
      lights: { on: 10, total: 10, state: 'ON' },
      other: { on: 42, total: 45, state: 'ON', label: 'Workstations & 3 ACs' },
    },
    alert_message: '27% above baseline — 42 PCs active during afternoon practical.',
    last_updated: 'Just now',
  },

  // ECE Department (4 rooms)
  {
    id: 'ece-102',
    department_code: 'ECE',
    department_name: 'Electronics & Comm.',
    floor: 1,
    room_number: 'VLSI-102',
    room_name: 'VLSI Design Lab',
    room_type: 'Lab',
    daily_kwh: 38.4,
    daily_baseline_kwh: 44.0,
    monthly_kwh: 1120,
    monthly_baseline_kwh: 1280,
    daily_prev_kwh: 41.0,
    monthly_prev_kwh: 1210,
    peak_hour: '11:15 AM',
    occupancy: '28 / 40',
    devices: {
      fans: { on: 3, total: 5, state: 'ON' },
      lights: { on: 6, total: 10, state: 'ON' },
      other: { on: 18, total: 30, state: 'ON', label: 'Scopes & FPGA Kits' },
    },
    last_updated: '3 mins ago',
  },
  {
    id: 'ece-204',
    department_code: 'ECE',
    department_name: 'Electronics & Comm.',
    floor: 2,
    room_number: 'IoT-204',
    room_name: 'Embedded & IoT Lab',
    room_type: 'Lab',
    daily_kwh: 29.8,
    daily_baseline_kwh: 34.0,
    monthly_kwh: 890,
    monthly_baseline_kwh: 980,
    daily_prev_kwh: 32.1,
    monthly_prev_kwh: 940,
    peak_hour: '02:30 PM',
    occupancy: '24 / 35',
    devices: {
      fans: { on: 4, total: 5, state: 'ON' },
      lights: { on: 5, total: 8, state: 'ON' },
      other: { on: 14, total: 25, state: 'ON', label: 'Test Benches' },
    },
    last_updated: '2 mins ago',
  },
  {
    id: 'ece-302',
    department_code: 'ECE',
    department_name: 'Electronics & Comm.',
    floor: 3,
    room_number: 'Room-302',
    room_name: 'Signals Classroom',
    room_type: 'Classroom',
    daily_kwh: 11.4,
    daily_baseline_kwh: 20.0,
    monthly_kwh: 380,
    monthly_baseline_kwh: 560,
    daily_prev_kwh: 16.5,
    monthly_prev_kwh: 490,
    peak_hour: '09:30 AM',
    occupancy: '0 / 60',
    devices: {
      fans: { on: 0, total: 6, state: 'OFF' },
      lights: { on: 1, total: 8, state: 'ON' },
      other: { on: 0, total: 2, state: 'OFF', label: 'Projector & AC' },
    },
    last_updated: '7 mins ago',
  },

  // MECH Department (4 rooms)
  {
    id: 'mech-101',
    department_code: 'MECH',
    department_name: 'Mechanical Engg.',
    floor: 1,
    room_number: 'WS-01',
    room_name: 'CNC & Machining Workshop',
    room_type: 'Workshop',
    daily_kwh: 89.0,
    daily_baseline_kwh: 74.0,
    monthly_kwh: 2290,
    monthly_baseline_kwh: 1980,
    daily_prev_kwh: 78.4,
    monthly_prev_kwh: 2090,
    peak_hour: '12:00 PM',
    occupancy: '34 / 40',
    devices: {
      fans: { on: 8, total: 8, state: 'ON' },
      lights: { on: 14, total: 14, state: 'ON' },
      other: { on: 7, total: 8, state: 'ON', label: 'CNC & Lathe Motors' },
    },
    alert_message: 'High industrial load — 20% above baseline during CNC batch.',
    last_updated: '1 min ago',
  },
  {
    id: 'mech-202',
    department_code: 'MECH',
    department_name: 'Mechanical Engg.',
    floor: 2,
    room_number: 'CAD-202',
    room_name: 'CAD / CAM Lab',
    room_type: 'Lab',
    daily_kwh: 44.5,
    daily_baseline_kwh: 42.0,
    monthly_kwh: 1210,
    monthly_baseline_kwh: 1180,
    daily_prev_kwh: 40.9,
    monthly_prev_kwh: 1170,
    peak_hour: '03:00 PM',
    occupancy: '30 / 40',
    devices: {
      fans: { on: 4, total: 6, state: 'ON' },
      lights: { on: 7, total: 10, state: 'ON' },
      other: { on: 28, total: 35, state: 'ON', label: 'CAD Workstations' },
    },
    last_updated: '4 mins ago',
  },
  {
    id: 'mech-303',
    department_code: 'MECH',
    department_name: 'Mechanical Engg.',
    floor: 3,
    room_number: 'Room-303',
    room_name: 'Thermodynamics Hall',
    room_type: 'Classroom',
    daily_kwh: 19.6,
    daily_baseline_kwh: 22.0,
    monthly_kwh: 590,
    monthly_baseline_kwh: 640,
    daily_prev_kwh: 20.8,
    monthly_prev_kwh: 620,
    peak_hour: '10:45 AM',
    occupancy: '36 / 60',
    devices: {
      fans: { on: 4, total: 6, state: 'ON' },
      lights: { on: 4, total: 8, state: 'ON' },
      other: { on: 1, total: 2, state: 'ON', label: 'Projector' },
    },
    last_updated: '6 mins ago',
  },

  // CIVIL Department (3 rooms)
  {
    id: 'civil-101',
    department_code: 'CIVIL',
    department_name: 'Civil Engg.',
    floor: 1,
    room_number: 'Mat-101',
    room_name: 'Materials Testing Lab',
    room_type: 'Lab',
    daily_kwh: 51.2,
    daily_baseline_kwh: 44.0,
    monthly_kwh: 1380,
    monthly_baseline_kwh: 1200,
    daily_prev_kwh: 43.0,
    monthly_prev_kwh: 1240,
    peak_hour: '01:00 PM',
    occupancy: '22 / 30',
    devices: {
      fans: { on: 5, total: 6, state: 'ON' },
      lights: { on: 8, total: 10, state: 'ON' },
      other: { on: 4, total: 6, state: 'ON', label: 'Compression Rigs' },
    },
    alert_message: '16% spike — heavy testing rig run concurrently with fans/lights.',
    last_updated: '2 mins ago',
  },
  {
    id: 'civil-201',
    department_code: 'CIVIL',
    department_name: 'Civil Engg.',
    floor: 2,
    room_number: 'Surv-201',
    room_name: 'Surveying Classroom',
    room_type: 'Classroom',
    daily_kwh: 15.8,
    daily_baseline_kwh: 20.0,
    monthly_kwh: 470,
    monthly_baseline_kwh: 560,
    daily_prev_kwh: 17.5,
    monthly_prev_kwh: 520,
    peak_hour: '09:45 AM',
    occupancy: '26 / 55',
    devices: {
      fans: { on: 2, total: 6, state: 'ON' },
      lights: { on: 3, total: 8, state: 'ON' },
      other: { on: 0, total: 1, state: 'OFF', label: 'Smart Display' },
    },
    last_updated: '5 mins ago',
  },
  {
    id: 'civil-302',
    department_code: 'CIVIL',
    department_name: 'Civil Engg.',
    floor: 3,
    room_number: 'GIS-302',
    room_name: 'GIS & Drafting Studio',
    room_type: 'Lab',
    daily_kwh: 27.6,
    daily_baseline_kwh: 32.0,
    monthly_kwh: 810,
    monthly_baseline_kwh: 910,
    daily_prev_kwh: 29.0,
    monthly_prev_kwh: 860,
    peak_hour: '02:00 PM',
    occupancy: '19 / 35',
    devices: {
      fans: { on: 3, total: 6, state: 'ON' },
      lights: { on: 6, total: 10, state: 'ON' },
      other: { on: 12, total: 24, state: 'ON', label: 'Drafting PCs' },
    },
    last_updated: '3 mins ago',
  },
];

/**
 * Deterministic date scaling so changing the date filter realistically adjusts
 * simulated sensor readings & device states.
 */
export function buildHeatmapSnapshot(dateStr) {
  const preset = HEATMAP_DATE_PRESETS.find((p) => p.value === dateStr);
  let factor = preset?.factor ?? 1.0;

  if (!preset && dateStr) {
    // Deterministic gentle variance for arbitrary dates
    const sum = String(dateStr)
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    factor = 0.72 + ((sum % 45) / 100);
  }

  return BASE_ROOM_SENSORS.map((room, idx) => {
    const jitter = 0.94 + ((idx * 17) % 13) / 100;
    const scale = factor === 1.0 ? 1.0 : factor * jitter;
    const daily_kwh = +(room.daily_kwh * scale).toFixed(1);
    const monthly_kwh = Math.round(room.monthly_kwh * (factor === 1.0 ? 1.0 : 0.88 + factor * 0.12));

    const fansOn = factor < 0.7 ? Math.max(0, Math.floor(room.devices.fans.on * 0.4)) : room.devices.fans.on;
    const lightsOn = factor < 0.7 ? Math.max(0, Math.floor(room.devices.lights.on * 0.4)) : room.devices.lights.on;
    const otherOn = factor < 0.7 ? Math.max(0, Math.floor(room.devices.other.on * 0.35)) : room.devices.other.on;

    const dailyRatio = room.daily_baseline_kwh > 0 ? daily_kwh / room.daily_baseline_kwh : 1;
    const monthlyRatio = room.monthly_baseline_kwh > 0 ? monthly_kwh / room.monthly_baseline_kwh : 1;

    return {
      ...room,
      daily_kwh,
      monthly_kwh,
      daily_ratio: dailyRatio,
      monthly_ratio: monthlyRatio,
      devices: {
        fans: { ...room.devices.fans, on: fansOn, state: fansOn > 0 ? 'ON' : 'OFF' },
        lights: { ...room.devices.lights, on: lightsOn, state: lightsOn > 0 ? 'ON' : 'OFF' },
        other: { ...room.devices.other, on: otherOn, state: otherOn > 0 ? 'ON' : 'OFF' },
      },
    };
  });
}

/**
 * 5-tier accessible visual intensity mapping for both Light and Dark modes.
 */
export const INTENSITY_LEVELS = [
  {
    id: 'low',
    label: 'Low (<75%)',
    min: 0,
    max: 0.75,
    swatch: '#D8F3DC',
    swatchDark: '#163C2E',
    lightStyle: { backgroundColor: '#EEF9F0', borderColor: '#B7E4C7', color: '#143829' },
    darkStyle: { backgroundColor: '#132E24', borderColor: '#235942', color: '#B7E4C7' },
    badgeTone: 'emerald',
  },
  {
    id: 'normal',
    label: 'Normal (75–95%)',
    min: 0.75,
    max: 0.95,
    swatch: '#95D5B2',
    swatchDark: '#235942',
    lightStyle: { backgroundColor: '#D8F3DC', borderColor: '#74C69D', color: '#123325' },
    darkStyle: { backgroundColor: '#193E30', borderColor: '#2E7256', color: '#D8F3DC' },
    badgeTone: 'emerald',
  },
  {
    id: 'moderate',
    label: 'Moderate (95–112%)',
    min: 0.95,
    max: 1.12,
    swatch: '#FDE68A',
    swatchDark: '#7C5412',
    lightStyle: { backgroundColor: '#FEF3C7', borderColor: '#F59E0B', color: '#78350F' },
    darkStyle: { backgroundColor: '#3B2B0D', borderColor: '#B45309', color: '#FDE68A' },
    badgeTone: 'amber',
  },
  {
    id: 'high',
    label: 'High (112–125%)',
    min: 1.12,
    max: 1.25,
    swatch: '#FDBA74',
    swatchDark: '#9A3412',
    lightStyle: { backgroundColor: '#FFEDD5', borderColor: '#F97316', color: '#7C2D12' },
    darkStyle: { backgroundColor: '#45200E', borderColor: '#EA580C', color: '#FED7AA' },
    badgeTone: 'amber',
  },
  {
    id: 'critical',
    label: 'Critical (≥125%)',
    min: 1.25,
    max: Infinity,
    swatch: '#FCA5A5',
    swatchDark: '#991B1B',
    lightStyle: { backgroundColor: '#FEE2E2', borderColor: '#EF4444', color: '#7F1D1D' },
    darkStyle: { backgroundColor: '#47151C', borderColor: '#DC2626', color: '#FECACA' },
    badgeTone: 'rose',
  },
];

export function getIntensityLevel(ratio) {
  if (ratio >= 1.25) return INTENSITY_LEVELS[4];
  if (ratio >= 1.12) return INTENSITY_LEVELS[3];
  if (ratio >= 0.95) return INTENSITY_LEVELS[2];
  if (ratio >= 0.75) return INTENSITY_LEVELS[1];
  return INTENSITY_LEVELS[0];
}
