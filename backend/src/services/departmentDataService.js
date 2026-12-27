import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getPool, isMySqlConnected } from '../config/db.js';
import { seedStore } from '../data/seedStore.js';
import { getDepartments } from './trackingService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, '../data/departmentSubmissions.json');

const MAIN_ADMIN_ROLES = new Set(['main_admin', 'admin', 'super_admin']);
const SUBMITTER_ROLES = new Set([
  'main_admin',
  'admin',
  'super_admin',
  'electricity_admin',
  'water_admin',
  'waste_admin',
  'staff',
]);

export function isMainAdminUser(user) {
  return Boolean(user && MAIN_ADMIN_ROLES.has(String(user.role || '').toLowerCase()));
}

export function getAllowedSectionsForUser(user) {
  const role = String(user?.role || '').toLowerCase();
  if (MAIN_ADMIN_ROLES.has(role) || role === 'staff') {
    return ['electricity', 'water', 'waste'];
  }
  if (role.includes('electric')) return ['electricity'];
  if (role.includes('water')) return ['water'];
  if (role.includes('waste')) return ['waste'];
  return [];
}

export function canSubmitDepartmentData(user) {
  return Boolean(user && SUBMITTER_ROLES.has(String(user.role || '').toLowerCase()));
}

function readJsonStore() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonStore(records) {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf8');
}

function parseJsonField(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

function attachDepartmentMeta(records, departments) {
  const deptMap = new Map(departments.map((d) => [Number(d.id), d]));
  return records.map((r) => {
    const dept = deptMap.get(Number(r.department_id));
    return {
      ...r,
      department_id: Number(r.department_id),
      department_name: dept ? dept.name : r.department_name || `Department #${r.department_id}`,
      department_code: dept ? dept.code : r.department_code || 'DEPT',
      building: dept ? dept.building : r.building || '',
      electricity_kwh: r.electricity_kwh !== null && r.electricity_kwh !== undefined ? Number(r.electricity_kwh) : null,
      water_consumed_liters: r.water_consumed_liters !== null && r.water_consumed_liters !== undefined ? Number(r.water_consumed_liters) : null,
      water_wasted_liters: Number(r.water_wasted_liters || 0),
      waste_wet_kg: r.waste_wet_kg !== null && r.waste_wet_kg !== undefined ? Number(r.waste_wet_kg) : null,
      waste_dry_kg: r.waste_dry_kg !== null && r.waste_dry_kg !== undefined ? Number(r.waste_dry_kg) : null,
      waste_recyclable_kg: r.waste_recyclable_kg !== null && r.waste_recyclable_kg !== undefined ? Number(r.waste_recyclable_kg) : null,
      room_readings: parseJsonField(r.room_readings, []),
      tank_details: parseJsonField(r.tank_details, null),
      extra_details: parseJsonField(r.extra_details, {}),
    };
  });
}

function isValidDateStr(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(str || '').trim());
}

export function validateWeeklyPayload(body, allowedSections = ['electricity', 'water', 'waste']) {
  const errors = [];
  const week_start = String(body.week_start || '').trim();
  const week_end = String(body.week_end || '').trim();
  const allowElec = allowedSections.includes('electricity');
  const allowWater = allowedSections.includes('water');
  const allowWaste = allowedSections.includes('waste');

  if (!isValidDateStr(week_start)) errors.push('week_start must be in YYYY-MM-DD format');
  if (!isValidDateStr(week_end)) errors.push('week_end must be in YYYY-MM-DD format');
  if (isValidDateStr(week_start) && isValidDateStr(week_end) && week_start > week_end) {
    errors.push('week_start cannot be after week_end');
  }

  const sectionFields = [];
  if (allowElec) sectionFields.push(['electricity_kwh', 'Electricity (kWh)', true]);
  if (allowWater) {
    sectionFields.push(['water_consumed_liters', 'Water consumed (L)', true]);
    sectionFields.push(['water_wasted_liters', 'Water wasted (L)', false]);
  }
  if (allowWaste) {
    sectionFields.push(['waste_wet_kg', 'Wet waste (kg)', true]);
    sectionFields.push(['waste_dry_kg', 'Dry waste (kg)', true]);
    sectionFields.push(['waste_recyclable_kg', 'Recyclable waste (kg)', true]);
  }

  const parsed = {};
  for (const [key, label, isRequired] of sectionFields) {
    const raw = body[key];
    if (raw === undefined || raw === null || raw === '') {
      if (!isRequired) {
        parsed[key] = 0;
        continue;
      }
      errors.push(`${label} is required`);
      continue;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) {
      errors.push(`${label} must be a non-negative number`);
    } else {
      parsed[key] = +num.toFixed(2);
    }
  }

  // Optional room_readings (only if electricity allowed)
  let room_readings = [];
  if (allowElec && Array.isArray(body.room_readings)) {
    room_readings = body.room_readings
      .filter((r) => r && String(r.room_number || '').trim())
      .map((r) => {
        const kwh = Number(r.kwh_used || 0);
        if (!Number.isFinite(kwh) || kwh < 0) {
          errors.push(`Room ${r.room_number} kWh must be non-negative`);
        }
        return {
          room_number: String(r.room_number).trim(),
          kwh_used: Number.isFinite(kwh) ? +kwh.toFixed(2) : 0,
          notes: String(r.notes || '').trim(),
        };
      });
  }

  // Optional tank_details (only if water allowed)
  let tank_details = null;
  if (allowWater && body.tank_details && typeof body.tank_details === 'object') {
    const tName = String(body.tank_details.tank_name || '').trim();
    const levelRaw = body.tank_details.tank_level_percent;
    const level = levelRaw === '' || levelRaw === undefined || levelRaw === null ? null : Number(levelRaw);
    if (level !== null && (!Number.isFinite(level) || level < 0 || level > 100)) {
      errors.push('Tank level percentage must be between 0 and 100');
    }
    if (tName || level !== null || body.tank_details.leakage_detected) {
      tank_details = {
        tank_name: tName || 'Department Tank',
        tank_level_percent: level !== null ? +level.toFixed(1) : null,
        leakage_detected: Boolean(body.tank_details.leakage_detected),
      };
    }
  }

  // Optional extra_details per section (non-negative numeric validation)
  const rawExtra = body.extra_details && typeof body.extra_details === 'object' ? body.extra_details : {};
  const extra_details = {};
  const parseOptionalNonNeg = (val, label) => {
    if (val === undefined || val === null || val === '') return null;
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) {
      errors.push(`${label} must be a non-negative number`);
      return null;
    }
    return +n.toFixed(2);
  };

  if (rawExtra.working_days !== undefined && rawExtra.working_days !== '') {
    const wd = Number(rawExtra.working_days);
    if (!Number.isFinite(wd) || wd < 0 || wd > 7) {
      errors.push('Working days must be between 0 and 7');
    } else {
      extra_details.working_days = wd;
    }
  }
  const occ = parseOptionalNonNeg(rawExtra.estimated_occupancy, 'Estimated occupancy');
  if (occ !== null) extra_details.estimated_occupancy = Math.round(occ);
  if (rawExtra.coordinator_contact) {
    extra_details.coordinator_contact = String(rawExtra.coordinator_contact).trim();
  }

  if (allowElec) {
    if (rawExtra.meter_number) extra_details.meter_number = String(rawExtra.meter_number).trim();
    const peak = parseOptionalNonNeg(rawExtra.peak_load_kw, 'Peak load (kW)');
    if (peak !== null) extra_details.peak_load_kw = peak;
    const offHrs = parseOptionalNonNeg(rawExtra.off_hours_usage_kwh, 'Off-hours usage (kWh)');
    if (offHrs !== null) extra_details.off_hours_usage_kwh = offHrs;
    const solar = parseOptionalNonNeg(rawExtra.solar_offset_kwh, 'Solar offset (kWh)');
    if (solar !== null) extra_details.solar_offset_kwh = solar;
  }

  if (allowWater) {
    const recycledWater = parseOptionalNonNeg(rawExtra.recycled_water_liters, 'Recycled/rainwater reused (L)');
    if (recycledWater !== null) extra_details.recycled_water_liters = recycledWater;
    const taps = parseOptionalNonNeg(rawExtra.washroom_taps_checked, 'Taps/valves checked');
    if (taps !== null) extra_details.washroom_taps_checked = Math.round(taps);
  }

  if (allowWaste) {
    const ewaste = parseOptionalNonNeg(rawExtra.waste_ewaste_kg, 'E-waste (kg)');
    if (ewaste !== null) extra_details.waste_ewaste_kg = ewaste;
    const compost = parseOptionalNonNeg(rawExtra.composted_kg, 'Composted waste (kg)');
    if (compost !== null) extra_details.composted_kg = compost;
    if (rawExtra.bin_fill_percent !== undefined && rawExtra.bin_fill_percent !== '') {
      const bf = Number(rawExtra.bin_fill_percent);
      if (!Number.isFinite(bf) || bf < 0 || bf > 100) {
        errors.push('Average bin fill % must be between 0 and 100');
      } else {
        extra_details.bin_fill_percent = +bf.toFixed(1);
      }
    }
    if (rawExtra.segregation_compliant !== undefined) {
      extra_details.segregation_compliant = Boolean(rawExtra.segregation_compliant);
    }
  }

  const data = {
    week_start,
    week_end,
    ...parsed,
    extra_details,
    notes: String(body.notes || '').trim(),
  };
  if (allowElec) data.room_readings = room_readings;
  if (allowWater) data.tank_details = tank_details;

  return { errors, data };
}

export async function listWeeklyDepartmentRecords({ department_id, week_start, week_end } = {}) {
  const departments = await getDepartments();

  if (isMySqlConnected()) {
    let sql = 'SELECT * FROM weekly_department_records WHERE 1=1';
    const params = [];
    if (department_id) {
      sql += ' AND department_id = ?';
      params.push(Number(department_id));
    }
    if (week_start) {
      sql += ' AND week_start >= ?';
      params.push(week_start);
    }
    if (week_end) {
      sql += ' AND week_end <= ?';
      params.push(week_end);
    }
    sql += ' ORDER BY week_start DESC, updated_at DESC, id DESC';
    const [rows] = await getPool().query(sql, params);
    return attachDepartmentMeta(rows, departments);
  }

  let rows = readJsonStore();
  if (department_id) {
    rows = rows.filter((r) => Number(r.department_id) === Number(department_id));
  }
  if (week_start) {
    rows = rows.filter((r) => String(r.week_start) >= String(week_start));
  }
  if (week_end) {
    rows = rows.filter((r) => String(r.week_end) <= String(week_end));
  }
  rows.sort((a, b) => String(b.week_start).localeCompare(String(a.week_start)) || Number(b.id) - Number(a.id));
  return attachDepartmentMeta(rows, departments);
}

export async function getWeeklyRecordById(id) {
  const departments = await getDepartments();
  if (isMySqlConnected()) {
    const [rows] = await getPool().query('SELECT * FROM weekly_department_records WHERE id = ? LIMIT 1', [Number(id)]);
    return rows[0] ? attachDepartmentMeta([rows[0]], departments)[0] : null;
  }
  const rows = readJsonStore();
  const found = rows.find((r) => Number(r.id) === Number(id));
  return found ? attachDepartmentMeta([found], departments)[0] : null;
}

export async function createWeeklyDepartmentRecord(department_id, payload, user) {
  const departments = await getDepartments();
  const deptExists = departments.some((d) => Number(d.id) === Number(department_id));
  if (!deptExists) {
    const err = new Error(`Department ID ${department_id} does not exist`);
    err.status = 400;
    throw err;
  }

  if (isMySqlConnected()) {
    const [existing] = await getPool().query(
      'SELECT id FROM weekly_department_records WHERE department_id = ? AND week_start = ? AND week_end = ? LIMIT 1',
      [Number(department_id), payload.week_start, payload.week_end]
    );
    if (existing.length > 0) {
      const err = new Error(
        `A submission already exists for this department for ${payload.week_start} to ${payload.week_end}. Please edit the existing record.`
      );
      err.status = 409;
      err.existingId = existing[0].id;
      throw err;
    }

    const [result] = await getPool().query(
      `INSERT INTO weekly_department_records
       (department_id, week_start, week_end, electricity_kwh, room_readings, water_consumed_liters, water_wasted_liters, tank_details, waste_wet_kg, waste_dry_kg, waste_recyclable_kg, extra_details, notes, submitted_by, submitted_by_name, submitted_by_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(department_id),
        payload.week_start,
        payload.week_end,
        payload.electricity_kwh ?? null,
        payload.room_readings !== undefined ? JSON.stringify(payload.room_readings || []) : null,
        payload.water_consumed_liters ?? null,
        payload.water_wasted_liters ?? 0,
        payload.tank_details !== undefined ? (payload.tank_details ? JSON.stringify(payload.tank_details) : null) : null,
        payload.waste_wet_kg ?? null,
        payload.waste_dry_kg ?? null,
        payload.waste_recyclable_kg ?? null,
        JSON.stringify(payload.extra_details || {}),
        payload.notes || null,
        user?.id || null,
        user?.name || null,
        user?.email || null,
      ]
    );
    return getWeeklyRecordById(result.insertId);
  }

  const rows = readJsonStore();
  const duplicate = rows.find(
    (r) =>
      Number(r.department_id) === Number(department_id) &&
      r.week_start === payload.week_start &&
      r.week_end === payload.week_end
  );
  if (duplicate) {
    const err = new Error(
      `A submission already exists for this department for ${payload.week_start} to ${payload.week_end}. Please edit the existing record.`
    );
    err.status = 409;
    err.existingId = duplicate.id;
    throw err;
  }

  const nextId = rows.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1;
  const now = new Date().toISOString();
  const newRecord = {
    id: nextId,
    department_id: Number(department_id),
    ...payload,
    submitted_by: user?.id || null,
    submitted_by_name: user?.name || null,
    submitted_by_email: user?.email || null,
    created_at: now,
    updated_at: now,
  };
  rows.unshift(newRecord);
  writeJsonStore(rows);
  return attachDepartmentMeta([newRecord], departments)[0];
}

export async function updateWeeklyDepartmentRecord(id, payload, user) {
  const departments = await getDepartments();

  if (isMySqlConnected()) {
    const existing = await getWeeklyRecordById(id);
    if (!existing) return null;

    const [dup] = await getPool().query(
      'SELECT id FROM weekly_department_records WHERE department_id = ? AND week_start = ? AND week_end = ? AND id <> ? LIMIT 1',
      [existing.department_id, payload.week_start, payload.week_end, Number(id)]
    );
    if (dup.length > 0) {
      const err = new Error(
        `Another submission already exists for ${payload.week_start} to ${payload.week_end}.`
      );
      err.status = 409;
      err.existingId = dup[0].id;
      throw err;
    }

    const merged = {
      electricity_kwh: payload.electricity_kwh !== undefined ? payload.electricity_kwh : existing.electricity_kwh,
      room_readings: payload.room_readings !== undefined ? payload.room_readings : existing.room_readings,
      water_consumed_liters: payload.water_consumed_liters !== undefined ? payload.water_consumed_liters : existing.water_consumed_liters,
      water_wasted_liters: payload.water_wasted_liters !== undefined ? payload.water_wasted_liters : existing.water_wasted_liters,
      tank_details: payload.tank_details !== undefined ? payload.tank_details : existing.tank_details,
      waste_wet_kg: payload.waste_wet_kg !== undefined ? payload.waste_wet_kg : existing.waste_wet_kg,
      waste_dry_kg: payload.waste_dry_kg !== undefined ? payload.waste_dry_kg : existing.waste_dry_kg,
      waste_recyclable_kg: payload.waste_recyclable_kg !== undefined ? payload.waste_recyclable_kg : existing.waste_recyclable_kg,
      extra_details: { ...(existing.extra_details || {}), ...(payload.extra_details || {}) },
    };

    await getPool().query(
      `UPDATE weekly_department_records
       SET week_start = ?, week_end = ?, electricity_kwh = ?, room_readings = ?,
           water_consumed_liters = ?, water_wasted_liters = ?, tank_details = ?,
           waste_wet_kg = ?, waste_dry_kg = ?, waste_recyclable_kg = ?,
           extra_details = ?, notes = ?, submitted_by = ?, submitted_by_name = ?, submitted_by_email = ?
       WHERE id = ?`,
      [
        payload.week_start,
        payload.week_end,
        merged.electricity_kwh ?? null,
        merged.room_readings ? JSON.stringify(merged.room_readings) : null,
        merged.water_consumed_liters ?? null,
        merged.water_wasted_liters ?? 0,
        merged.tank_details ? JSON.stringify(merged.tank_details) : null,
        merged.waste_wet_kg ?? null,
        merged.waste_dry_kg ?? null,
        merged.waste_recyclable_kg ?? null,
        JSON.stringify(merged.extra_details || {}),
        payload.notes || existing.notes || null,
        user?.id || existing.submitted_by,
        user?.name || existing.submitted_by_name,
        user?.email || existing.submitted_by_email,
        Number(id),
      ]
    );
    return getWeeklyRecordById(id);
  }

  const rows = readJsonStore();
  const idx = rows.findIndex((r) => Number(r.id) === Number(id));
  if (idx === -1) return null;

  const existing = rows[idx];
  const dup = rows.find(
    (r) =>
      Number(r.id) !== Number(id) &&
      Number(r.department_id) === Number(existing.department_id) &&
      r.week_start === payload.week_start &&
      r.week_end === payload.week_end
  );
  if (dup) {
    const err = new Error(
      `Another submission already exists for ${payload.week_start} to ${payload.week_end}.`
    );
    err.status = 409;
    err.existingId = dup.id;
    throw err;
  }

  const updated = {
    ...existing,
    ...payload,
    extra_details: { ...(existing.extra_details || {}), ...(payload.extra_details || {}) },
    submitted_by: user?.id || existing.submitted_by,
    submitted_by_name: user?.name || existing.submitted_by_name,
    submitted_by_email: user?.email || existing.submitted_by_email,
    updated_at: new Date().toISOString(),
  };
  rows[idx] = updated;
  writeJsonStore(rows);
  return attachDepartmentMeta([updated], departments)[0];
}

/**
 * Builds a strictly isolated Department Data dashboard view from submitted records ONLY.
 * Never returns or mixes seedStore demo records.
 */
export async function getDepartmentDashboardBundle({ department_id, week_start, week_end } = {}) {
  const records = await listWeeklyDepartmentRecords({ department_id, week_start, week_end });

  if (records.length === 0) {
    return {
      source: 'department',
      hasData: false,
      records: [],
      overview: null,
      electricity: [],
      water: [],
      waste: [],
      leaderboard: [],
      impact: { records: [], totals: null },
    };
  }

  const electricity = [];
  const water = [];
  const waste = [];
  const deptAgg = new Map();

  for (const rec of records) {
    const weekLabel = `${rec.week_start} → ${rec.week_end}`;
    const deptKey = Number(rec.department_id);
    if (!deptAgg.has(deptKey)) {
      deptAgg.set(deptKey, {
        department_id: deptKey,
        department_name: rec.department_name,
        department_code: rec.department_code,
        kwh: 0,
        water_consumed: 0,
        water_wasted: 0,
        wet_kg: 0,
        dry_kg: 0,
        recyclable_kg: 0,
        submissions: 0,
      });
    }
    const agg = deptAgg.get(deptKey);
    const hasElec = rec.electricity_kwh !== null && rec.electricity_kwh !== undefined;
    const hasWater = rec.water_consumed_liters !== null && rec.water_consumed_liters !== undefined;
    const hasWaste = rec.waste_wet_kg !== null && rec.waste_wet_kg !== undefined;

    if (hasElec) agg.kwh += rec.electricity_kwh;
    if (hasWater) {
      agg.water_consumed += rec.water_consumed_liters;
      agg.water_wasted += rec.water_wasted_liters;
    }
    if (hasWaste) {
      agg.wet_kg += rec.waste_wet_kg;
      agg.dry_kg += rec.waste_dry_kg || 0;
      agg.recyclable_kg += rec.waste_recyclable_kg || 0;
    }
    agg.submissions += 1;

    if (hasElec) {
      if (Array.isArray(rec.room_readings) && rec.room_readings.length > 0) {
        for (const room of rec.room_readings) {
          electricity.push({
            id: `${rec.id}-${room.room_number}`,
            record_id: rec.id,
            department_id: rec.department_id,
            department_name: rec.department_name,
            department_code: rec.department_code,
            room_number: room.room_number,
            month: weekLabel,
            week_start: rec.week_start,
            week_end: rec.week_end,
            kwh_used: Number(room.kwh_used),
            baseline_kwh: 1800,
            cost_inr: +(Number(room.kwh_used) * 8).toFixed(2),
            is_unusual: Number(room.kwh_used) > 2160,
            alert_message: Number(room.kwh_used) > 2160 ? `High weekly reading in ${room.room_number}` : null,
          });
        }
      } else {
        electricity.push({
          id: rec.id,
          record_id: rec.id,
          department_id: rec.department_id,
          department_name: rec.department_name,
          department_code: rec.department_code,
          room_number: `${rec.department_code} Weekly Total`,
          month: weekLabel,
          week_start: rec.week_start,
          week_end: rec.week_end,
          kwh_used: rec.electricity_kwh,
          baseline_kwh: 1800,
          cost_inr: +(rec.electricity_kwh * 8).toFixed(2),
          is_unusual: rec.electricity_kwh > 2160,
          alert_message: rec.electricity_kwh > 2160 ? `Weekly kWh (${rec.electricity_kwh}) exceeds 2160 kWh` : null,
        });
      }
    }

    if (hasWater) {
      const leakageDetected = Boolean(rec.tank_details?.leakage_detected) || rec.water_wasted_liters > 300;
      water.push({
        id: rec.id,
        record_id: rec.id,
        department_id: rec.department_id,
        department_name: rec.department_name,
        department_code: rec.department_code,
        tank_name: rec.tank_details?.tank_name || `${rec.department_code} Tank`,
        tank_level_percent: rec.tank_details?.tank_level_percent ?? 75,
        liters_consumed: rec.water_consumed_liters,
        liters_wasted: rec.water_wasted_liters,
        leakage_detected: leakageDetected,
        week_start: rec.week_start,
        week_end: rec.week_end,
        recorded_at: rec.updated_at || rec.created_at,
      });
    }

    if (hasWaste) {
      const totalWasteKg = (rec.waste_wet_kg || 0) + (rec.waste_dry_kg || 0);
      waste.push({
        id: rec.id,
        record_id: rec.id,
        department_id: rec.department_id,
        department_name: rec.department_name,
        department_code: rec.department_code,
        wet_waste_kg: rec.waste_wet_kg,
        dry_waste_kg: rec.waste_dry_kg || 0,
        recyclable_kg: rec.waste_recyclable_kg || 0,
        segregation_score: totalWasteKg > 0 ? Math.min(100, Math.round(((rec.waste_recyclable_kg || 0) / totalWasteKg) * 100)) : 0,
        week_start: rec.week_start,
        week_end: rec.week_end,
        recorded_at: rec.updated_at || rec.created_at,
      });
    }
  }

  const totalKwh = +records.reduce((s, r) => s + (r.electricity_kwh || 0), 0).toFixed(2);
  const totalWaterConsumed = +records.reduce((s, r) => s + (r.water_consumed_liters || 0), 0).toFixed(2);
  const totalWaterWasted = +records.reduce((s, r) => s + (r.water_wasted_liters || 0), 0).toFixed(2);
  const totalWet = +records.reduce((s, r) => s + (r.waste_wet_kg || 0), 0).toFixed(2);
  const totalDry = +records.reduce((s, r) => s + (r.waste_dry_kg || 0), 0).toFixed(2);
  const totalRecyclable = +records.reduce((s, r) => s + (r.waste_recyclable_kg || 0), 0).toFixed(2);
  const totalWasteAll = +(totalWet + totalDry).toFixed(2);
  const recyclingRate = totalWasteAll > 0 ? +((totalRecyclable / totalWasteAll) * 100).toFixed(1) : 0;

  const elecAlerts = electricity.filter((e) => e.is_unusual);
  const waterAlerts = water.filter((w) => w.leakage_detected);

  const leaderboard = Array.from(deptAgg.values())
    .map((d) => {
      const deptWaste = d.wet_kg + d.dry_kg;
      const recyclePct = deptWaste > 0 ? Math.min(100, (d.recyclable_kg / deptWaste) * 100) : 70;
      const waterEff = d.water_consumed > 0 ? Math.max(0, 100 - (d.water_wasted / d.water_consumed) * 200) : 80;
      const energyScore = Math.max(40, Math.min(100, 100 - (d.kwh / Math.max(1, d.submissions)) / 60));
      const totalScore = +((recyclePct * 0.4 + waterEff * 0.3 + energyScore * 0.3)).toFixed(1);
      return {
        id: d.department_id,
        department_id: d.department_id,
        department_name: d.department_name,
        department_code: d.department_code,
        electricity_score: +energyScore.toFixed(1),
        energy_score: +energyScore.toFixed(1),
        water_score: +waterEff.toFixed(1),
        waste_score: +recyclePct.toFixed(1),
        total_eco_score: totalScore,
        badge: totalScore >= 85 ? 'Gold Eco Champion' : totalScore >= 70 ? 'Silver Green Star' : 'Bronze Contributor',
        submissions: d.submissions,
      };
    })
    .sort((a, b) => b.total_eco_score - a.total_eco_score);

  const impactRecords = records.map((r) => {
    const recyc = r.waste_recyclable_kg || 0;
    const co2SavedKg = +(recyc * 1.4).toFixed(2);
    const costSavingsInr = +(recyc * 12).toFixed(2);
    return {
      id: r.id,
      department_id: r.department_id,
      department_name: r.department_name,
      department_code: r.department_code,
      title: `Weekly Submission (${r.week_start} → ${r.week_end})`,
      kwh_saved: 0,
      water_saved_liters: 0,
      waste_diverted_kg: recyc,
      co2_saved_kg: co2SavedKg,
      estimated_cost_savings_inr: costSavingsInr,
      verified: true,
    };
  });

  const impactTotals = {
    total_kwh_saved: 0,
    total_water_saved_liters: 0,
    total_waste_diverted_kg: totalRecyclable,
    total_co2_saved_kg: +(totalRecyclable * 1.4).toFixed(2),
    estimated_cost_savings_inr: +(totalRecyclable * 12).toFixed(2),
  };

  return {
    source: 'department',
    hasData: true,
    records,
    overview: {
      electricity: {
        total_kwh: totalKwh,
        unusual_alerts_count: elecAlerts.length,
        alerts: elecAlerts,
        records_count: electricity.length,
      },
      water: {
        total_liters_consumed: totalWaterConsumed,
        total_liters_wasted: totalWaterWasted,
        leakage_alerts_count: waterAlerts.length,
        alerts: waterAlerts,
        tanks_count: water.length,
      },
      waste: {
        total_wet_kg: totalWet,
        total_dry_kg: totalDry,
        total_recyclable_kg: totalRecyclable,
        recycling_rate_pct: recyclingRate,
      },
      complaints: {
        total: 0,
        open: 0,
        resolved: 0,
      },
    },
    electricity,
    water,
    waste,
    leaderboard,
    impact: {
      records: impactRecords,
      totals: impactTotals,
    },
  };
}
