/**
 * Clearly labelled SIMULATED smart-bin collection schedule & UI helpers.
 * Complements existing INITIAL_SMART_BINS / WASTE_PERIOD_SERIES in wasteDemoData.js.
 */

export const OVERFLOW_THRESHOLD = 85;
export const WARNING_THRESHOLD = 70;

export const BIN_TYPE_OPTIONS = ['Wet', 'Dry', 'Recyclable'];

export const INITIAL_COLLECTION_SCHEDULE = [
  {
    id: 'sch-1',
    time: '07:30 AM',
    route: 'Route A · Morning Sweep',
    zones: 'Main Canteen Kitchen, CSE Lab-101 Pantry',
    stream: 'Wet',
    team: 'Squad Green-1',
    status: 'Priority',
  },
  {
    id: 'sch-2',
    time: '10:00 AM',
    route: 'Route B · Academic Blocks',
    zones: 'CSIT-202 Corridor, VLSI-Lab Entry',
    stream: 'Recyclable',
    team: 'MRF Team-2',
    status: 'In Progress',
  },
  {
    id: 'sch-3',
    time: '01:30 PM',
    route: 'Route C · Workshop & Civil',
    zones: 'Workshop-02 Gate, CAD-Hall Lobby',
    stream: 'Dry',
    team: 'Squad Dry-1',
    status: 'Scheduled',
  },
  {
    id: 'sch-4',
    time: '05:30 PM',
    route: 'Route D · Evening Compost',
    zones: 'Main Canteen, Hostel Dining Wing',
    stream: 'Wet',
    team: 'Compost Unit',
    status: 'Scheduled',
  },
  {
    id: 'sch-5',
    time: '06:30 AM',
    route: 'Route A · Early Pickup',
    zones: 'Admin Block, Library Courtyard',
    stream: 'Dry',
    team: 'Squad Green-1',
    status: 'Completed',
  },
];

export const INITIAL_SIM_COLLECTION_HISTORY = [
  {
    id: 'col-1',
    bin_code: 'BIN-ECE-R1',
    department_code: 'ECE',
    zone: 'VLSI-Lab Entry',
    bin_type: 'Recyclable',
    collected_kg: 18.2,
    collected_at: '2026-12-27 · 08:15 AM',
    team: 'MRF Team-2',
    source: 'Simulated',
  },
  {
    id: 'col-2',
    bin_code: 'BIN-CSIT-R1',
    department_code: 'CSIT',
    zone: 'CSIT-202 Corridor',
    bin_type: 'Recyclable',
    collected_kg: 21.5,
    collected_at: '2026-12-27 · 07:30 AM',
    team: 'MRF Team-2',
    source: 'Simulated',
  },
  {
    id: 'col-3',
    bin_code: 'BIN-CIV-D1',
    department_code: 'CIVIL',
    zone: 'CAD-Hall Lobby',
    bin_type: 'Dry',
    collected_kg: 15.8,
    collected_at: '2026-12-27 · 06:45 AM',
    team: 'Squad Dry-1',
    source: 'Simulated',
  },
];
