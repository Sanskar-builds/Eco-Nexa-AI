import {
  ShieldCheck,
  Zap,
  Droplets,
  Recycle,
} from 'lucide-react';

export const ROLE_IDS = {
  MAIN_ADMIN: 'main_admin',
  ELECTRICITY_ADMIN: 'electricity_admin',
  WATER_ADMIN: 'water_admin',
  WASTE_ADMIN: 'waste_admin',
};

export const ROLES = {
  [ROLE_IDS.MAIN_ADMIN]: {
    id: ROLE_IDS.MAIN_ADMIN,
    label: 'Main Admin',
    shortLabel: 'Main Admin',
    tier: 'Primary',
    isParent: true,
    parentId: null,
    departmentId: 1,
    description: 'Top-level campus admin overseeing Electricity, Water & Waste admins with full access.',
    demoEmail: 'main.admin@econexa.edu',
    demoName: 'Piyush Raj',
    defaultRoute: '/dashboard',
    allowedRoutes: [
      '/',
      '/dashboard',
      '/electricity',
      '/water',
      '/waste',
      '/ai',
      '/impact',
      '/carbon',
      '/leaderboard',
      '/actions',
      '/notifications',
      '/settings',
      '/department-data',
    ],
    badgeTone: 'emerald',
    accentBg: 'bg-[#EEF9F0] text-[#1B4332] border-[#B7E4C7]',
    icon: ShieldCheck,
  },
  [ROLE_IDS.ELECTRICITY_ADMIN]: {
    id: ROLE_IDS.ELECTRICITY_ADMIN,
    label: 'Electricity Admin',
    shortLabel: 'Electricity',
    tier: 'Department',
    isParent: false,
    parentId: ROLE_IDS.MAIN_ADMIN,
    departmentId: 1,
    description: 'Room-level kWh monitoring, spike alerts, impact & energy issues.',
    demoEmail: 'electricity.admin@econexa.edu',
    demoName: 'Sanskar Thakur',
    defaultRoute: '/electricity',
    allowedRoutes: ['/electricity', '/ai', '/impact', '/carbon', '/actions', '/notifications', '/settings', '/department-data'],
    badgeTone: 'amber',
    accentBg: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Zap,
  },
  [ROLE_IDS.WATER_ADMIN]: {
    id: ROLE_IDS.WATER_ADMIN,
    label: 'Water Admin',
    shortLabel: 'Water',
    tier: 'Department',
    isParent: false,
    parentId: ROLE_IDS.MAIN_ADMIN,
    departmentId: 2,
    description: 'Tank levels, consumption, leakage alerts & water complaints.',
    demoEmail: 'water.admin@econexa.edu',
    demoName: 'Meera Nair',
    defaultRoute: '/water',
    allowedRoutes: ['/water', '/ai', '/impact', '/carbon', '/actions', '/notifications', '/settings', '/department-data'],
    badgeTone: 'sky',
    accentBg: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: Droplets,
  },
  [ROLE_IDS.WASTE_ADMIN]: {
    id: ROLE_IDS.WASTE_ADMIN,
    label: 'Waste Admin',
    shortLabel: 'Waste',
    tier: 'Department',
    isParent: false,
    parentId: ROLE_IDS.MAIN_ADMIN,
    departmentId: 3,
    description: 'Wet, dry & recyclable waste logs, leaderboard & waste actions.',
    demoEmail: 'waste.admin@econexa.edu',
    demoName: 'Kabir Joshi',
    defaultRoute: '/waste',
    allowedRoutes: ['/waste', '/leaderboard', '/ai', '/carbon', '/actions', '/notifications', '/settings', '/department-data'],
    badgeTone: 'emerald',
    accentBg: 'bg-[#EEF9F0] text-[#2D6A4F] border-[#B7E4C7]',
    icon: Recycle,
  },
};

export const ROLE_LIST = Object.values(ROLES);
export const PARENT_ROLE = ROLES[ROLE_IDS.MAIN_ADMIN];
export const SUB_ROLES = ROLE_LIST.filter((r) => r.parentId === ROLE_IDS.MAIN_ADMIN);

/**
 * Normalizes backend role strings to frontend role IDs so switching to the
 * real backend API later works seamlessly.
 */
export function normalizeRole(rawRole) {
  if (!rawRole) return ROLE_IDS.MAIN_ADMIN;
  const key = String(rawRole).toLowerCase().trim();
  if (ROLES[key]) return key;
  if (key === 'admin' || key === 'super_admin') return ROLE_IDS.MAIN_ADMIN;
  if (key.includes('electric')) return ROLE_IDS.ELECTRICITY_ADMIN;
  if (key.includes('water')) return ROLE_IDS.WATER_ADMIN;
  if (key.includes('waste')) return ROLE_IDS.WASTE_ADMIN;
  return ROLE_IDS.MAIN_ADMIN;
}

/** True only for roles that have an administrator workspace in this frontend. */
export function isAdminRole(rawRole) {
  if (!rawRole) return false;
  const key = String(rawRole).toLowerCase().trim();
  return Boolean(
    ROLES[key] ||
      key === 'admin' ||
      key === 'super_admin' ||
      key.includes('electric') ||
      key.includes('water') ||
      key.includes('waste')
  );
}

export function getRoleConfig(rawRole) {
  return ROLES[normalizeRole(rawRole)] || ROLES[ROLE_IDS.MAIN_ADMIN];
}

export function canAccessRoute(userRole, pathname) {
  if (!userRole) return true; // Guest preview allowed on public dashboard view
  const cfg = getRoleConfig(userRole);
  const cleanPath = String(pathname || '/').split('?')[0];
  return cfg.allowedRoutes.includes(cleanPath);
}

export function canEditDepartmentData(rawRole) {
  if (!rawRole) return false;
  const key = String(rawRole).toLowerCase().trim();
  if (key === 'student' || key === 'viewer' || key === 'read_only') return false;
  return isAdminRole(key) || key === 'staff';
}

/**
 * Infers a demo role from email prefix if the user signs in via the form
 * without explicitly changing the selected demo role.
 */
export function inferDemoRoleFromEmail(email = '') {
  const lower = email.toLowerCase();
  if (lower.includes('electric')) return ROLE_IDS.ELECTRICITY_ADMIN;
  if (lower.includes('water')) return ROLE_IDS.WATER_ADMIN;
  if (lower.includes('waste')) return ROLE_IDS.WASTE_ADMIN;
  return ROLE_IDS.MAIN_ADMIN;
}
