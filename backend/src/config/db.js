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
