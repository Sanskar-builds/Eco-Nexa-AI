/**
 * Clearly labelled DEMO / Simulated sensor data for Electricity Monitoring Dashboard.
 * Ready to swap with live backend telemetry from GET /api/electricity & Socket.IO.
 */

export const ELECTRICITY_PERIODS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export const DEMO_DEPARTMENTS = [
  { code: 'CSIT', name: 'BTech CSIT' },
  { code: 'CSE', name: 'Computer Science & Engg.' },
  { code: 'MECH', name: 'Mechanical Engg.' },
  { code: 'ECE', name: 'Electronics & Comm.' },
  { code: 'CIVIL', name: 'Civil Engg.' },
];

/**
 * Each unit represents a classroom or lab with simulated smart-meter & relay telemetry.
 * Base values represent MONTHLY kWh; daily/weekly scale deterministically.
 */
export const DEMO_ELECTRICITY_UNITS = [
  {
    id: 'csit-a',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    room_number: 'CSIT-201',
    room_type: 'Classroom',
    class_section: 'BTech CSIT - A',
    monthly_kwh: 640,
    baseline_kwh: 620,
    devices: { fans_on: 4, fans_total: 6, lights_on: 6, lights_total: 8, ac_on: 1, ac_total: 2, pcs_on: 1, pcs_total: 1 },
    last_updated: '2 mins ago',
  },
  {
    id: 'csit-b',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    room_number: 'CSIT-202',
    room_type: 'Classroom',
    class_section: 'BTech CSIT - B',
    monthly_kwh: 890,
    baseline_kwh: 650,
    devices: { fans_on: 6, fans_total: 6, lights_on: 8, lights_total: 8, ac_on: 2, ac_total: 2, pcs_on: 1, pcs_total: 1 },
    alert_message: '37% above baseline — AC & lights left ON after lecture',
    last_updated: '1 min ago',
  },
  {
    id: 'csit-c',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    room_number: 'CSIT-203',
    room_type: 'Classroom',
    class_section: 'BTech CSIT - C',
    monthly_kwh: 590,
    baseline_kwh: 620,
    devices: { fans_on: 3, fans_total: 6, lights_on: 4, lights_total: 8, ac_on: 0, ac_total: 2, pcs_on: 1, pcs_total: 1 },
    last_updated: '4 mins ago',
  },
  {
    id: 'csit-d',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    room_number: 'CSIT-204',
    room_type: 'Classroom',
    class_section: 'BTech CSIT - D',
    monthly_kwh: 710,
    baseline_kwh: 640,
    devices: { fans_on: 5, fans_total: 6, lights_on: 6, lights_total: 8, ac_on: 1, ac_total: 2, pcs_on: 1, pcs_total: 1 },
    last_updated: '3 mins ago',
  },
  {
    id: 'csit-lab-1',
    department_code: 'CSIT',
    department_name: 'BTech CSIT',
    room_number: 'CSIT-Lab-01',
    room_type: 'Lab',
    class_section: 'BTech CSIT - A',
    monthly_kwh: 1820,
    baseline_kwh: 1450,
    devices: { fans_on: 6, fans_total: 6, lights_on: 10, lights_total: 10, ac_on: 3, ac_total: 3, pcs_on: 42, pcs_total: 45 },
    alert_message: '26% spike — 42 workstations & 3 ACs active during break',
    last_updated: 'Just now',
  },
  {
    id: 'cse-lab-101',
    department_code: 'CSE',
    department_name: 'Computer Science & Engg.',
    room_number: 'Lab-101',
    room_type: 'Lab',
    class_section: 'BTech CSE - A',
    monthly_kwh: 2450,
    baseline_kwh: 1800,
    devices: { fans_on: 6, fans_total: 6, lights_on: 12, lights_total: 12, ac_on: 4, ac_total: 4, pcs_on: 58, pcs_total: 60 },
    alert_message: '36% spike above baseline in CSE Lab-101',
    last_updated: '1 min ago',
  },
  {
    id: 'cse-room-104',
    department_code: 'CSE',
    department_name: 'Computer Science & Engg.',
    room_number: 'Room-104',
    room_type: 'Classroom',
    class_section: 'BTech CSE - B',
    monthly_kwh: 610,
    baseline_kwh: 630,
    devices: { fans_on: 2, fans_total: 6, lights_on: 2, lights_total: 8, ac_on: 0, ac_total: 2, pcs_on: 0, pcs_total: 1 },
    last_updated: '6 mins ago',
  },
  {
    id: 'mech-ws-02',
    department_code: 'MECH',
    department_name: 'Mechanical Engg.',
    room_number: 'Workshop-02',
    room_type: 'Lab',
    class_section: 'BTech MECH - A',
    monthly_kwh: 2100,
    baseline_kwh: 2000,
    devices: { fans_on: 8, fans_total: 8, lights_on: 14, lights_total: 16, ac_on: 0, ac_total: 0, pcs_on: 12, pcs_total: 15 },
    last_updated: '3 mins ago',
  },
  {
    id: 'ece-vlsi',
    department_code: 'ECE',
    department_name: 'Electronics & Comm.',
    room_number: 'VLSI-Lab',
    room_type: 'Lab',
    class_section: 'BTech ECE - A',
    monthly_kwh: 1420,
    baseline_kwh: 1500,
    devices: { fans_on: 4, fans_total: 6, lights_on: 8, lights_total: 10, ac_on: 2, ac_total: 3, pcs_on: 22, pcs_total: 30 },
    last_updated: '5 mins ago',
  },
  {
    id: 'civil-cad',
    department_code: 'CIVIL',
    department_name: 'Civil Engg.',
    room_number: 'CAD-Hall',
    room_type: 'Lab',
    class_section: 'BTech CIVIL - A',
    monthly_kwh: 1180,
    baseline_kwh: 1250,
    devices: { fans_on: 4, fans_total: 6, lights_on: 6, lights_total: 10, ac_on: 1, ac_total: 2, pcs_on: 18, pcs_total: 28 },
    last_updated: '7 mins ago',
  },
];

export const PERIOD_SCALE = {
  daily: { factor: 1 / 30, unitLabel: 'kWh / day', tariffPerKwh: 8 },
  weekly: { factor: 7 / 30, unitLabel: 'kWh / week', tariffPerKwh: 8 },
  monthly: { factor: 1, unitLabel: 'kWh / month', tariffPerKwh: 8 },
};

export const HISTORICAL_SERIES = {
  daily: [
    { label: '06:00', kwh: 14, baseline: 16 },
    { label: '09:00', kwh: 48, baseline: 42 },
    { label: '12:00', kwh: 69, baseline: 56 },
    { label: '15:00', kwh: 61, baseline: 54 },
    { label: '18:00', kwh: 38, baseline: 40 },
    { label: '21:00', kwh: 22, baseline: 26 },
  ],
  weekly: [
    { label: 'Mon', kwh: 492, baseline: 460 },
    { label: 'Tue', kwh: 518, baseline: 460 },
    { label: 'Wed', kwh: 545, baseline: 460 },
    { label: 'Thu', kwh: 470, baseline: 455 },
    { label: 'Fri', kwh: 455, baseline: 455 },
    { label: 'Sat', kwh: 310, baseline: 340 },
    { label: 'Sun', kwh: 250, baseline: 280 },
  ],
  monthly: [
    { label: 'Jul', kwh: 11200, baseline: 11800 },
    { label: 'Aug', kwh: 12150, baseline: 12000 },
    { label: 'Sep', kwh: 11840, baseline: 11900 },
    { label: 'Oct', kwh: 12640, baseline: 12100 },
    { label: 'Nov', kwh: 11920, baseline: 12000 },
    { label: 'Dec', kwh: 12410, baseline: 11850 },
  ],
};
