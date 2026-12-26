import { getPool, isMySqlConnected } from '../config/db.js';
import { seedStore } from '../data/seedStore.js';

export const ImpactRecord = {
  async findAll() {
    if (isMySqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM impact_records ORDER BY created_at DESC');
      return rows;
    }
    return [...seedStore.impact_records];
  },

  async create(record) {
    if (isMySqlConnected()) {
      const [result] = await getPool().query(
        `INSERT INTO impact_records (
          department_id, scenario_name, baseline_kwh, proposed_electricity_reduction_pct,
          estimated_kwh_saved, verified_kwh_saved, baseline_water_liters,
          proposed_water_reduction_pct, estimated_water_saved_liters, verified_water_saved_liters,
          estimated_cost_savings_inr, co2_reduced_kg, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.department_id || null,
          record.scenario_name,
          record.baseline_kwh,
          record.proposed_electricity_reduction_pct,
          record.estimated_kwh_saved,
          record.verified_kwh_saved || 0,
          record.baseline_water_liters,
          record.proposed_water_reduction_pct,
          record.estimated_water_saved_liters,
          record.verified_water_saved_liters || 0,
          record.estimated_cost_savings_inr,
          record.co2_reduced_kg,
          record.status || 'estimated',
        ]
      );
      const [rows] = await getPool().query('SELECT * FROM impact_records WHERE id = ?', [result.insertId]);
      return rows[0];
    }

    const newRecord = {
      id: seedStore.nextIds.impact++,
      ...record,
      created_at: new Date().toISOString(),
    };
    seedStore.impact_records.unshift(newRecord);
    return newRecord;
  },

  async verify(id, { verified_kwh_saved, verified_water_saved_liters }) {
    if (isMySqlConnected()) {
      await getPool().query(
        `UPDATE impact_records
         SET verified_kwh_saved = ?, verified_water_saved_liters = ?, status = 'verified'
         WHERE id = ?`,
        [verified_kwh_saved, verified_water_saved_liters, Number(id)]
      );
      const [rows] = await getPool().query('SELECT * FROM impact_records WHERE id = ?', [Number(id)]);
      return rows[0] || null;
    }

    const item = seedStore.impact_records.find((r) => r.id === Number(id));
    if (!item) return null;
    item.verified_kwh_saved = Number(verified_kwh_saved);
    item.verified_water_saved_liters = Number(verified_water_saved_liters);
    item.status = 'verified';
    return item;
  },
};
