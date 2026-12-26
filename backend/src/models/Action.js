import { getPool, isMySqlConnected } from '../config/db.js';
import { seedStore } from '../data/seedStore.js';

export const Action = {
  async findHistoryByComplaint(complaintId) {
    if (isMySqlConnected()) {
      let sql = 'SELECT * FROM action_history';
      const params = [];
      if (complaintId) {
        sql += ' WHERE complaint_id = ?';
        params.push(Number(complaintId));
      }
      sql += ' ORDER BY created_at DESC';
      const [rows] = await getPool().query(sql, params);
      return rows;
    }

    let rows = [...seedStore.action_history];
    if (complaintId) rows = rows.filter((h) => h.complaint_id === Number(complaintId));
    return rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async logHistory(entry) {
    if (isMySqlConnected()) {
      const [result] = await getPool().query(
        `INSERT INTO action_history (complaint_id, previous_status, new_status, assigned_to, remarks, updated_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          Number(entry.complaint_id),
          entry.previous_status || null,
          entry.new_status,
          entry.assigned_to || null,
          entry.remarks || null,
          entry.updated_by || 'Admin',
        ]
      );
      const [rows] = await getPool().query('SELECT * FROM action_history WHERE id = ?', [result.insertId]);
      return rows[0];
    }

    const record = {
      id: seedStore.nextIds.actionHistory++,
      complaint_id: Number(entry.complaint_id),
      previous_status: entry.previous_status || null,
      new_status: entry.new_status,
      assigned_to: entry.assigned_to || null,
      remarks: entry.remarks || null,
      updated_by: entry.updated_by || 'Admin',
      created_at: new Date().toISOString(),
    };
    seedStore.action_history.unshift(record);
    return record;
  },
};
