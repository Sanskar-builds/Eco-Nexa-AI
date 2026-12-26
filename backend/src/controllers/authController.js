import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPool, isMySqlConnected } from '../config/db.js';
import { seedStore } from '../data/seedStore.js';

const JWT_SECRET = process.env.JWT_SECRET || 'ecocampus_hackathon_secret_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    let user = null;
    if (isMySqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
      user = rows[0] || null;
    } else {
      user = seedStore.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const payload = { id: user.id, name: user.name, email: user.email, role: user.role, department_id: user.department_id };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    return res.json({ success: true, token, user: payload });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function register(req, res) {
  try {
    const { name, email, password, role = 'student', department_id = 1 } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }
    const allowedRoles = ['student', 'staff', 'maintenance', 'admin'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ success: false, message: `Invalid role. Allowed: ${allowedRoles.join(', ')}` });
    }

    const password_hash = await bcrypt.hash(password, 10);

    if (isMySqlConnected()) {
      const [existing] = await getPool().query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(409).json({ success: false, message: 'Email already registered' });
      }
      const [result] = await getPool().query(
        'INSERT INTO users (name, email, password_hash, role, department_id) VALUES (?, ?, ?, ?, ?)',
        [name, email, password_hash, role, department_id]
      );
      const user = { id: result.insertId, name, email, role, department_id };
      const token = jwt.sign(user, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
      return res.status(201).json({ success: true, token, user });
    }

    const exists = seedStore.users.some((u) => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }
    const newUser = { id: seedStore.nextIds.users++, name, email, password_hash, role, department_id };
    seedStore.users.push(newUser);
    const user = { id: newUser.id, name, email, role, department_id };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return res.status(201).json({ success: true, token, user });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export function getProfile(req, res) {
  return res.json({ success: true, user: req.user });
}
