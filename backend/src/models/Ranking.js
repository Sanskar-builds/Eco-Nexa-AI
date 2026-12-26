import { getPool, isMySqlConnected } from '../config/db.js';
import { seedStore } from '../data/seedStore.js';

export const Ranking = {
  async findAll({ month } = {}) {
    if (isMySqlConnected()) {
      let sql = `
        SELECT r.*, d.name AS department_name, d.code AS department_code, d.building
        FROM rankings r
        JOIN departments d ON r.department_id = d.id
        WHERE 1=1
      `;
      const params = [];
      if (month) {
        sql += ' AND r.month = ?';
        params.push(month);
      }
      sql += ' ORDER BY r.total_eco_score DESC';
      const [rows] = await getPool().query(sql, params);
      return rows;
    }

    const deptMap = new Map(seedStore.departments.map((d) => [d.id, d]));
    let rows = [...seedStore.rankings];
    if (month) rows = rows.filter((r) => r.month === month);
    return rows
      .map((r) => {
        const dept = deptMap.get(r.department_id);
        return {
          ...r,
          department_name: dept?.name || 'Unknown',
          department_code: dept?.code || 'N/A',
          building: dept?.building || 'Campus',
        };
      })
      .sort((a, b) => b.total_eco_score - a.total_eco_score);
  },

  async upsertScore(data) {
    const total = Number(
      (
        Number(data.electricity_score) * 0.35 +
        Number(data.water_score) * 0.35 +
        Number(data.waste_score) * 0.2 +
        Number(data.action_bonus || 0)
      ).toFixed(2)
    );

    let badge = 'Green Starter';
    if (total >= 90) badge = 'Eco Champion';
    else if (total >= 85) badge = 'Sustainability Star';
    else if (total >= 75) badge = 'Water & Energy Saver';

    if (isMySqlConnected()) {
      const [result] = await getPool().query(
        `INSERT INTO rankings (department_id, class_or_room, month, electricity_score, water_score, waste_score, action_bonus, total_eco_score, badge, reward_title)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(data.department_id),
          data.class_or_room || null,
          data.month,
          Number(data.electricity_score),
          Number(data.water_score),
          Number(data.waste_score),
          Number(data.action_bonus || 0),
          total,
          badge,
          data.reward_title || 'Monthly Sustainability Recognition',
        ]
      );
      const [rows] = await getPool().query('SELECT * FROM rankings WHERE id = ?', [result.insertId]);
      return rows[0];
    }

    const record = {
      id: seedStore.nextIds.rankings++,
      department_id: Number(data.department_id),
      class_or_room: data.class_or_room || null,
      month: data.month || '2026-12',
      electricity_score: Number(data.electricity_score),
      water_score: Number(data.water_score),
      waste_score: Number(data.waste_score),
      action_bonus: Number(data.action_bonus || 0),
      total_eco_score: total,
      badge,
      reward_title: data.reward_title || 'Monthly Sustainability Recognition',
    };
    seedStore.rankings.push(record);
    return record;
  },
};
