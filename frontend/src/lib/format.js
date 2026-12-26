export function formatNumber(value, decimals = 0) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0';
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatINR(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonth(ym) {
  if (!ym) return '—';
  const [y, m] = String(ym).split('-');
  if (!y || !m) return ym;
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export const ACTION_CATEGORIES = {
  water_leakage: 'Water Leakage',
  lights_left_on: 'Lights Left ON',
  fans_left_on: 'Fans Left ON',
  waste_collection: 'Waste Collection',
  other_resource_issues: 'Other Resource Issues',
};

export const CATEGORY_LABELS = {
  ...ACTION_CATEGORIES,
  // Backward compatibility with existing backend seeded records
  leaking_tap: 'Water Leakage',
  unnecessary_lights: 'Lights Left ON',
  waste_overflow: 'Waste Collection',
  broken_equipment: 'Other Resource Issues',
  water_shortage: 'Water Leakage',
  other: 'Other Resource Issues',
};

export function labelizeCategory(cat) {
  if (!cat) return 'General';
  return (
    CATEGORY_LABELS[cat] ||
    String(cat)
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export const MONTHS_OPTIONS = [
  { value: '', label: 'All Months' },
  { value: '2026-12', label: 'December 2026' },
  { value: '2026-11', label: 'November 2026' },
  { value: '2026-10', label: 'October 2026' },
];
