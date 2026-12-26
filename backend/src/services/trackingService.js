import { getPool, isMySqlConnected } from '../config/db.js';
import { seedStore } from '../data/seedStore.js';

function attachDepartmentName(records) {
  const deptMap = new Map(seedStore.departments.map((d) => [d.id, d]));
  return records.map((r) => {
    const dept = deptMap.get(Number(r.department_id));
    return {
      ...r,
      department_name: dept ? dept.name : r.department_name || 'Unknown',
      department_code: dept ? dept.code : r.department_code || 'N/A',
    };
  });
}

export async function getDepartments() {
  if (isMySqlConnected()) {
    const [rows] = await getPool().query('SELECT * FROM departments ORDER BY id ASC');
    return rows;
  }
  return seedStore.departments;
}

// 1. ELECTRICITY TRACKING
export async function getElectricityRecords({ department_id, month } = {}) {
  if (isMySqlConnected()) {
    let sql = `
      SELECT e.*, d.name AS department_name, d.code AS department_code
      FROM electricity_records e
      JOIN departments d ON e.department_id = d.id
      WHERE 1=1
    `;
    const params = [];
    if (department_id) {
      sql += ' AND e.department_id = ?';
      params.push(Number(department_id));
    }
    if (month) {
      sql += ' AND e.month = ?';
      params.push(month);
    }
    sql += ' ORDER BY e.month DESC, e.id DESC';
    const [rows] = await getPool().query(sql, params);
    return rows;
  }

  let rows = [...seedStore.electricity_records];
  if (department_id) rows = rows.filter((r) => r.department_id === Number(department_id));
  if (month) rows = rows.filter((r) => r.month === month);
  return attachDepartmentName(rows);
}

export function detectApplianceState({ watts, current_amps, voltage = 230, occupancy }) {
  const powerWatts = watts !== undefined ? Number(watts) : current_amps !== undefined ? +(Number(current_amps) * Number(voltage)).toFixed(1) : 0;
  const fan_status = powerWatts >= 45 ? 'ON' : 'OFF';
  const estimated_fans_running = fan_status === 'ON' ? Math.max(1, Math.round(powerWatts / 75)) : 0;
  const occ = occupancy !== undefined ? Number(occupancy) : null;
  const waste_alert = fan_status === 'ON' && occ === 0;
  return { watts: powerWatts, occupancy: occ, fan_status, estimated_fans_running, waste_alert };
}

export async function createElectricityRecord(data) {
  const department_id = Number(data.department_id || 1);
  const kwh_used = Number(data.kwh_used);
  const baseline_kwh = Number(data.baseline_kwh || 1800);
  const cost_inr = Number(data.cost_inr ?? +(kwh_used * 8).toFixed(2));
  const appliance = detectApplianceState({
    watts: data.watts,
    current_amps: data.current_amps,
    voltage: data.voltage,
    occupancy: data.occupancy,
  });
  const is_unusual = kwh_used > baseline_kwh * 1.2 || appliance.waste_alert;
  const alert_message = appliance.waste_alert
    ? `Fan ON (${appliance.watts}W, ~${appliance.estimated_fans_running} fan(s)) in empty ${data.room_number || 'room'}`
    : is_unusual
      ? `Unusual spike: ${kwh_used} kWh exceeds baseline (${baseline_kwh} kWh) by ${Math.round(((kwh_used - baseline_kwh) / baseline_kwh) * 100)}%`
      : null;

  if (isMySqlConnected()) {
    const [result] = await getPool().query(
      `INSERT INTO electricity_records (department_id, room_number, month, kwh_used, baseline_kwh, cost_inr, is_unusual, alert_message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [department_id, data.room_number, data.month, kwh_used, baseline_kwh, cost_inr, is_unusual, alert_message]
    );
    const [rows] = await getPool().query('SELECT * FROM electricity_records WHERE id = ?', [result.insertId]);
    return { ...rows[0], ...appliance };
  }

  const record = {
    id: seedStore.nextIds.electricity++,
    department_id,
    room_number: data.room_number || 'Room-101',
    month: data.month || new Date().toISOString().slice(0, 7),
    kwh_used,
    baseline_kwh,
    ...appliance,
    cost_inr,
    is_unusual,
    alert_message,
  };
  seedStore.electricity_records.unshift(record);
  return attachDepartmentName([record])[0];
}

// 2. WATER TRACKING
export async function getWaterRecords({ department_id, leakage_only } = {}) {
  if (isMySqlConnected()) {
    let sql = `
      SELECT w.*, d.name AS department_name, d.code AS department_code
      FROM water_records w
      JOIN departments d ON w.department_id = d.id
      WHERE 1=1
    `;
    const params = [];
    if (department_id) {
      sql += ' AND w.department_id = ?';
      params.push(Number(department_id));
    }
    if (leakage_only === 'true') {
      sql += ' AND w.leakage_detected = TRUE';
    }
    sql += ' ORDER BY w.record_date DESC, w.id DESC';
    const [rows] = await getPool().query(sql, params);
    return rows;
  }

  let rows = [...seedStore.water_records];
  if (department_id) rows = rows.filter((r) => r.department_id === Number(department_id));
  if (leakage_only === 'true') rows = rows.filter((r) => r.leakage_detected);
  return attachDepartmentName(rows);
}

export async function createWaterRecord(data) {
  const department_id = Number(data.department_id || 1);
  const tank_level_percent = Number(data.tank_level_percent ?? 75);
  const liters_consumed = Number(data.liters_consumed);
  const liters_wasted = Number(data.liters_wasted ?? 0);
  const leakage_detected = Boolean(data.leakage_detected ?? (liters_wasted > 500 || tank_level_percent < 30));
  const record_date = data.record_date || new Date().toISOString().slice(0, 10);

  if (isMySqlConnected()) {
    const [result] = await getPool().query(
      `INSERT INTO water_records (department_id, tank_name, tank_level_percent, liters_consumed, liters_wasted, leakage_detected, record_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [department_id, data.tank_name || 'Main-Tank', tank_level_percent, liters_consumed, liters_wasted, leakage_detected, record_date]
    );
    const [rows] = await getPool().query('SELECT * FROM water_records WHERE id = ?', [result.insertId]);
    return rows[0];
  }

  const record = {
    id: seedStore.nextIds.water++,
    department_id,
    tank_name: data.tank_name || 'Main-Tank',
    tank_level_percent,
    liters_consumed,
    liters_wasted,
    leakage_detected,
    record_date,
  };
  seedStore.water_records.unshift(record);
  return attachDepartmentName([record])[0];
}

// 3. WASTE MANAGEMENT
export async function getWasteRecords({ department_id } = {}) {
  if (isMySqlConnected()) {
    let sql = `
      SELECT ws.*, d.name AS department_name, d.code AS department_code
      FROM waste_records ws
      JOIN departments d ON ws.department_id = d.id
      WHERE 1=1
    `;
    const params = [];
    if (department_id) {
      sql += ' AND ws.department_id = ?';
      params.push(Number(department_id));
    }
    sql += ' ORDER BY ws.record_date DESC, ws.id DESC';
    const [rows] = await getPool().query(sql, params);
    return rows;
  }

  let rows = [...seedStore.waste_records];
  if (department_id) rows = rows.filter((r) => r.department_id === Number(department_id));
  return attachDepartmentName(rows);
}

export async function createWasteRecord(data) {
  const department_id = Number(data.department_id || 1);
  const wet_waste_kg = Number(data.wet_waste_kg ?? 0);
  const dry_waste_kg = Number(data.dry_waste_kg ?? 0);
  const recyclable_kg = Number(data.recyclable_kg ?? +(dry_waste_kg * 0.65).toFixed(2));
  const record_date = data.record_date || new Date().toISOString().slice(0, 10);

  if (isMySqlConnected()) {
    const [result] = await getPool().query(
      `INSERT INTO waste_records (department_id, wet_waste_kg, dry_waste_kg, recyclable_kg, record_date, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [department_id, wet_waste_kg, dry_waste_kg, recyclable_kg, record_date, data.notes || null]
    );
    const [rows] = await getPool().query('SELECT * FROM waste_records WHERE id = ?', [result.insertId]);
    return rows[0];
  }

  const record = {
    id: seedStore.nextIds.waste++,
    department_id,
    wet_waste_kg,
    dry_waste_kg,
    recyclable_kg,
    record_date,
    notes: data.notes || null,
  };
  seedStore.waste_records.unshift(record);
  return attachDepartmentName([record])[0];
}

// COMBINED SUMMARY FOR DASHBOARD & AI
export async function getCampusOverview() {
  const [electricity, water, waste] = await Promise.all([
    getElectricityRecords(),
    getWaterRecords(),
    getWasteRecords(),
  ]);

  const totalKwh = electricity.reduce((sum, r) => sum + Number(r.kwh_used), 0);
  const electricityAlerts = electricity.filter((r) => r.is_unusual);
  const totalWaterLiters = water.reduce((sum, r) => sum + Number(r.liters_consumed), 0);
  const totalWaterWasted = water.reduce((sum, r) => sum + Number(r.liters_wasted), 0);
  const leakageAlerts = water.filter((r) => r.leakage_detected);
  const totalWetKg = waste.reduce((sum, r) => sum + Number(r.wet_waste_kg), 0);
  const totalDryKg = waste.reduce((sum, r) => sum + Number(r.dry_waste_kg), 0);
  const totalRecyclableKg = waste.reduce((sum, r) => sum + Number(r.recyclable_kg), 0);

  return {
    electricity: {
      total_kwh: +totalKwh.toFixed(2),
      unusual_alerts_count: electricityAlerts.length,
      alerts: electricityAlerts,
    },
    water: {
      total_liters_consumed: +totalWaterLiters.toFixed(2),
      total_liters_wasted: +totalWaterWasted.toFixed(2),
      leakage_alerts_count: leakageAlerts.length,
      alerts: leakageAlerts,
    },
    waste: {
      total_wet_kg: +totalWetKg.toFixed(2),
      total_dry_kg: +totalDryKg.toFixed(2),
      total_recyclable_kg: +totalRecyclableKg.toFixed(2),
      recycling_rate_pct: totalWetKg + totalDryKg > 0 ? +((totalRecyclableKg / (totalWetKg + totalDryKg)) * 100).toFixed(1) : 0,
    },
  };
}
