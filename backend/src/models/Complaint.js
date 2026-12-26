import { getPool, isMySqlConnected } from '../config/db.js';
import { seedStore } from '../data/seedStore.js';

export const Complaint = {
  async findAll({ status, category, department_id } = {}) {
    if (isMySqlConnected()) {
      let sql = 'SELECT * FROM complaints WHERE 1=1';
      const params = [];
      if (status) {
        sql += ' AND status = ?';
        params.push(status);
      }
      if (category) {
        sql += ' AND category = ?';
        params.push(category);
      }
      if (department_id) {
        sql += ' AND department_id = ?';
        params.push(Number(department_id));
      }
      sql += ' ORDER BY created_at DESC';
      const [rows] = await getPool().query(sql, params);
      return rows;
    }

    let rows = [...seedStore.complaints];
    if (status) rows = rows.filter((c) => c.status === status);
    if (category) rows = rows.filter((c) => c.category === category);
    if (department_id) rows = rows.filter((c) => c.department_id === Number(department_id));
    return rows;
  },

  async findById(id) {
    if (isMySqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM complaints WHERE id = ?', [Number(id)]);
      return rows[0] || null;
    }
    return seedStore.complaints.find((c) => c.id === Number(id)) || null;
  },

  async create(data) {
    if (isMySqlConnected()) {
      const [result] = await getPool().query(
        `INSERT INTO complaints (title, category, description, department_id, location, reported_by, reporter_role, priority, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
        [
          data.title,
          data.category || 'other',
          data.description || '',
          data.department_id ? Number(data.department_id) : null,
          data.location,
          data.reported_by || 'Anonymous',
          data.reporter_role || 'student',
          data.priority || 'medium',
        ]
      );
      return this.findById(result.insertId);
    }

    const now = new Date().toISOString();
    const record = {
      id: seedStore.nextIds.complaints++,
      title: data.title,
      category: data.category || 'other',
      description: data.description || '',
      department_id: data.department_id ? Number(data.department_id) : null,
      location: data.location,
      reported_by: data.reported_by || 'Anonymous',
      reporter_role: data.reporter_role || 'student',
      priority: data.priority || 'medium',
      status: 'Pending',
      assigned_to: null,
      created_at: now,
      updated_at: now,
    };
    seedStore.complaints.unshift(record);
    return record;
  },

  async updateStatus(id, { status, assigned_to }) {
    if (isMySqlConnected()) {
      await getPool().query(
        `UPDATE complaints SET status = COALESCE(?, status), assigned_to = COALESCE(?, assigned_to) WHERE id = ?`,
        [status || null, assigned_to || null, Number(id)]
      );
      return this.findById(id);
    }

    const item = seedStore.complaints.find((c) => c.id === Number(id));
    if (!item) return null;
    if (status) item.status = status;
    if (assigned_to !== undefined) item.assigned_to = assigned_to;
    item.updated_at = new Date().toISOString();
    return item;
  },
};
