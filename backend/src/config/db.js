import mysql from 'mysql2/promise';

let pool = null;
let mysqlConnected = false;

export async function initDb() {
  if (!process.env.DB_HOST) {
    console.log('[DB] DB_HOST not set. Running in in-memory hackathon demo mode.');
    return false;
  }

  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ecocampus_ai',
      waitForConnections: true,
      connectionLimit: 10,
    });
    const conn = await pool.getConnection();
    await conn.ping();
    await conn.query(`
      CREATE TABLE IF NOT EXISTS weekly_department_records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        department_id INT NOT NULL,
        week_start DATE NOT NULL,
        week_end DATE NOT NULL,
        electricity_kwh DECIMAL(10, 2) NULL,
        room_readings JSON NULL,
        water_consumed_liters DECIMAL(12, 2) NULL,
        water_wasted_liters DECIMAL(12, 2) NOT NULL DEFAULT 0,
        tank_details JSON NULL,
        waste_wet_kg DECIMAL(10, 2) NULL,
        waste_dry_kg DECIMAL(10, 2) NULL,
        waste_recyclable_kg DECIMAL(10, 2) NULL,
        extra_details JSON NULL,
        notes TEXT NULL,
        submitted_by INT NULL,
        submitted_by_name VARCHAR(120) NULL,
        submitted_by_email VARCHAR(190) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_dept_week (department_id, week_start, week_end)
      )
    `);
    conn.release();
    mysqlConnected = true;
    console.log('[DB] Connected to MySQL:', process.env.DB_NAME || 'ecocampus_ai');
    return true;
  } catch (err) {
    console.warn('[DB] MySQL unavailable, using in-memory demo store:', err.message);
    pool = null;
    mysqlConnected = false;
    return false;
  }
}

export function getPool() {
  return pool;
}

export function isMySqlConnected() {
  return mysqlConnected;
}
