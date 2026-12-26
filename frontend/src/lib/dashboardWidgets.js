import {
  Building2,
  Recycle,
  DoorOpen,
  Droplets,
  AlertTriangle,
  Activity,
  ClipboardCheck,
  Trophy,
} from 'lucide-react';

export const WIDGET_STORAGE_KEY = 'econexa_dashboard_widgets_v1';

export const GRID_BREAKPOINTS = { lg: 1024, md: 768, sm: 560, xs: 360, xxs: 0 };
export const GRID_COLS = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
export const GRID_MARGIN = {
  lg: [18, 18],
  md: [16, 16],
  sm: [14, 14],
  xs: [12, 12],
  xxs: [12, 12],
};
export const GRID_ROW_HEIGHT = 56;

export const WIDGET_CATALOG = [
  {
    id: 'dept-resources',
    title: 'Department-wise Resource Usage',
    description: 'Electricity (kWh) vs Water (×10 L scaled) bar comparison across departments.',
    icon: Building2,
  },
  {
    id: 'waste-composition',
    title: 'Waste Composition',
    description: 'Wet, dry, and recyclable waste breakdown with summary weight cards.',
    icon: Recycle,
  },
  {
    id: 'room-electricity',
    title: 'Room Electricity vs Baseline',
    description: 'Spot monitored labs and classrooms exceeding their baseline kWh target.',
    icon: DoorOpen,
  },
  {
    id: 'water-tanks',
    title: 'Water Tank Snapshot',
    description: 'Live tank levels and leakage badges from the water telemetry API.',
    icon: Droplets,
  },
  {
    id: 'active-alerts',
    title: 'Active Anomalies & Alerts',
    description: 'Priority electricity spikes and water leakage incidents needing action.',
    icon: AlertTriangle,
  },
  {
    id: 'recent-activities',
    title: 'Recent Activities',
    description: 'Combined audit timeline of backend ticket updates and live Socket.IO events.',
    icon: Activity,
  },
  {
    id: 'recent-complaints',
    title: 'Recent Campus Complaints',
    description: 'Latest maintenance tickets with category, priority, and status badges.',
    icon: ClipboardCheck,
  },
  {
    id: 'top-performer',
    title: 'Top Green Performer',
    description: 'Spotlight card featuring the #1 ranked department and category scores.',
    icon: Trophy,
  },
];

export const DEFAULT_ACTIVE_WIDGETS = WIDGET_CATALOG.map((w) => w.id);

export const DEFAULT_LAYOUTS = {
  lg: [
    { i: 'dept-resources', x: 0, y: 0, w: 8, h: 6, minW: 4, minH: 4 },
    { i: 'waste-composition', x: 8, y: 0, w: 4, h: 6, minW: 3, minH: 5 },
    { i: 'room-electricity', x: 0, y: 6, w: 6, h: 5, minW: 4, minH: 4 },
    { i: 'water-tanks', x: 6, y: 6, w: 6, h: 5, minW: 3, minH: 4 },
    { i: 'active-alerts', x: 0, y: 11, w: 6, h: 5, minW: 3, minH: 3 },
    { i: 'recent-activities', x: 6, y: 11, w: 6, h: 5, minW: 3, minH: 3 },
    { i: 'recent-complaints', x: 0, y: 16, w: 8, h: 6, minW: 5, minH: 4 },
    { i: 'top-performer', x: 8, y: 16, w: 4, h: 6, minW: 3, minH: 4 },
  ],
  md: [
    { i: 'dept-resources', x: 0, y: 0, w: 6, h: 6, minW: 4, minH: 4 },
    { i: 'waste-composition', x: 6, y: 0, w: 4, h: 6, minW: 3, minH: 5 },
    { i: 'room-electricity', x: 0, y: 6, w: 5, h: 5, minW: 4, minH: 4 },
    { i: 'water-tanks', x: 5, y: 6, w: 5, h: 5, minW: 3, minH: 4 },
    { i: 'active-alerts', x: 0, y: 11, w: 5, h: 5, minW: 3, minH: 3 },
    { i: 'recent-activities', x: 5, y: 11, w: 5, h: 5, minW: 3, minH: 3 },
    { i: 'recent-complaints', x: 0, y: 16, w: 6, h: 6, minW: 4, minH: 4 },
    { i: 'top-performer', x: 6, y: 16, w: 4, h: 6, minW: 3, minH: 4 },
  ],
  sm: [
    { i: 'dept-resources', x: 0, y: 0, w: 6, h: 6, minW: 3, minH: 4 },
    { i: 'waste-composition', x: 0, y: 6, w: 6, h: 6, minW: 3, minH: 5 },
    { i: 'room-electricity', x: 0, y: 12, w: 6, h: 5, minW: 3, minH: 4 },
    { i: 'water-tanks', x: 0, y: 17, w: 6, h: 5, minW: 3, minH: 4 },
    { i: 'active-alerts', x: 0, y: 22, w: 6, h: 4, minW: 3, minH: 3 },
    { i: 'recent-activities', x: 0, y: 26, w: 6, h: 5, minW: 3, minH: 3 },
    { i: 'recent-complaints', x: 0, y: 31, w: 6, h: 6, minW: 3, minH: 4 },
    { i: 'top-performer', x: 0, y: 37, w: 6, h: 5, minW: 3, minH: 4 },
  ],
  xs: [
    { i: 'dept-resources', x: 0, y: 0, w: 4, h: 6, minW: 2, minH: 4 },
    { i: 'waste-composition', x: 0, y: 6, w: 4, h: 6, minW: 2, minH: 5 },
    { i: 'room-electricity', x: 0, y: 12, w: 4, h: 5, minW: 2, minH: 4 },
    { i: 'water-tanks', x: 0, y: 17, w: 4, h: 5, minW: 2, minH: 4 },
    { i: 'active-alerts', x: 0, y: 22, w: 4, h: 4, minW: 2, minH: 3 },
    { i: 'recent-activities', x: 0, y: 26, w: 4, h: 5, minW: 2, minH: 3 },
    { i: 'recent-complaints', x: 0, y: 31, w: 4, h: 6, minW: 2, minH: 4 },
    { i: 'top-performer', x: 0, y: 37, w: 4, h: 5, minW: 2, minH: 4 },
  ],
  xxs: [
    { i: 'dept-resources', x: 0, y: 0, w: 2, h: 6, minW: 2, minH: 4 },
    { i: 'waste-composition', x: 0, y: 6, w: 2, h: 6, minW: 2, minH: 5 },
    { i: 'room-electricity', x: 0, y: 12, w: 2, h: 5, minW: 2, minH: 4 },
    { i: 'water-tanks', x: 0, y: 17, w: 2, h: 5, minW: 2, minH: 4 },
    { i: 'active-alerts', x: 0, y: 22, w: 2, h: 4, minW: 2, minH: 3 },
    { i: 'recent-activities', x: 0, y: 26, w: 2, h: 5, minW: 2, minH: 3 },
    { i: 'recent-complaints', x: 0, y: 31, w: 2, h: 6, minW: 2, minH: 4 },
    { i: 'top-performer', x: 0, y: 37, w: 2, h: 5, minW: 2, minH: 4 },
  ],
};

const VALID_IDS = new Set(DEFAULT_ACTIVE_WIDGETS);

export function cloneDefaultLayouts() {
  const out = {};
  Object.keys(DEFAULT_LAYOUTS).forEach((bp) => {
    out[bp] = DEFAULT_LAYOUTS[bp].map((item) => ({ ...item }));
  });
  return out;
}

function normalizeBreakpointItems(bp, savedItems) {
  const defaults = DEFAULT_LAYOUTS[bp] || DEFAULT_LAYOUTS.lg;
  const savedMap = new Map();
  if (Array.isArray(savedItems)) {
    savedItems.forEach((it) => {
      if (it && typeof it.i === 'string' && VALID_IDS.has(it.i)) {
        const x = Number(it.x);
        const y = Number(it.y);
        const w = Number(it.w);
        const h = Number(it.h);
        if (
          Number.isFinite(x) &&
          Number.isFinite(y) &&
          Number.isFinite(w) &&
          Number.isFinite(h) &&
          w >= 1 &&
          h >= 1
        ) {
          savedMap.set(it.i, { x, y, w, h });
        }
      }
    });
  }

  return defaults.map((def) => {
    const saved = savedMap.get(def.i);
    if (!saved) return { ...def };
    const maxCols = GRID_COLS[bp] || 12;
    const clampedW = Math.min(maxCols, Math.max(def.minW || 1, Math.round(saved.w)));
    const clampedX = Math.max(0, Math.min(maxCols - clampedW, Math.round(saved.x)));
    const clampedH = Math.max(def.minH || 1, Math.round(saved.h));
    const clampedY = Math.max(0, Math.round(saved.y));
    return {
      ...def,
      x: clampedX,
      y: clampedY,
      w: clampedW,
      h: clampedH,
    };
  });
}

export function loadWidgetPreferences() {
  try {
    const raw = localStorage.getItem(WIDGET_STORAGE_KEY);
    if (!raw) {
      return {
        activeIds: [...DEFAULT_ACTIVE_WIDGETS],
        layouts: cloneDefaultLayouts(),
      };
    }
    const parsed = JSON.parse(raw);
    const activeIds = Array.isArray(parsed?.activeIds)
      ? Array.from(new Set(parsed.activeIds.filter((id) => VALID_IDS.has(id))))
      : [...DEFAULT_ACTIVE_WIDGETS];

    const layouts = {};
    Object.keys(DEFAULT_LAYOUTS).forEach((bp) => {
      layouts[bp] = normalizeBreakpointItems(bp, parsed?.layouts?.[bp]);
    });

    return { activeIds, layouts };
  } catch {
    return {
      activeIds: [...DEFAULT_ACTIVE_WIDGETS],
      layouts: cloneDefaultLayouts(),
    };
  }
}

export function saveWidgetPreferences(prefs) {
  try {
    localStorage.setItem(WIDGET_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private mode errors safely
  }
}

export function clearWidgetPreferences() {
  try {
    localStorage.removeItem(WIDGET_STORAGE_KEY);
  } catch {
    // Ignore storage errors safely
  }
}

/**
 * Merges updated grid items for a single breakpoint back into the full layouts map
 * while preserving saved positions for any hidden widgets.
 */
export function mergeBreakpointLayout(prevLayouts, bp, updatedItems) {
  const defaults = DEFAULT_LAYOUTS[bp] || DEFAULT_LAYOUTS.lg;
  const defaultMap = new Map(defaults.map((d) => [d.i, d]));
  const updatedMap = new Map();
  if (Array.isArray(updatedItems)) {
    updatedItems.forEach((it) => {
      if (it && typeof it.i === 'string' && VALID_IDS.has(it.i)) {
        const def = defaultMap.get(it.i) || {};
        updatedMap.set(it.i, {
          ...def,
          i: it.i,
          x: it.x,
          y: it.y,
          w: it.w,
          h: it.h,
        });
      }
    });
  }

  const prevList = Array.isArray(prevLayouts?.[bp]) ? prevLayouts[bp] : defaults;
  const nextList = prevList.map((item) => updatedMap.get(item.i) || { ...item });
  return {
    ...prevLayouts,
    [bp]: nextList,
  };
}
