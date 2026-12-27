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

export async function googleLogin(req, res) {
  try {
    const { credential, id_token, email: inputEmail } = req.body;
    const tokenString = credential || id_token;

    let email = null;
    let avatar = null;

    if (tokenString) {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokenString)}`
      );
      if (!verifyRes.ok) {
        return res.status(401).json({ success: false, message: 'Invalid Google ID token' });
      }
      const googleUser = await verifyRes.json();
      if (process.env.GOOGLE_CLIENT_ID && googleUser.aud !== process.env.GOOGLE_CLIENT_ID) {
        return res.status(401).json({ success: false, message: 'Google token audience mismatch' });
      }
      email = googleUser.email;
      avatar = googleUser.picture || null;
    } else if (inputEmail) {
      email = String(inputEmail).trim();
    } else {
      return res.status(400).json({ success: false, message: 'Please enter your Google email' });
    }

    if (!email) {
      return res.status(400).json({ success: false, message: 'Google account email not found' });
    }

    // Check database for matching user & section role
    let user = null;
    if (isMySqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [email]);
      user = rows[0] || null;
    } else {
      user = seedStore.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: `Email "${email}" is not registered to any campus section in the database.`,
      });
    }

    const userPayload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department_id: user.department_id,
      avatar,
    };

    const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    return res.json({ success: true, token, user: userPayload, provider: 'google' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function listUsers(_req, res) {
  try {
    if (isMySqlConnected()) {
      const [rows] = await getPool().query('SELECT id, name, email, role, department_id FROM users ORDER BY id ASC');
      return res.json({ success: true, data: rows });
    }
    const safeUsers = seedStore.users.map(({ id, name, email, role, department_id }) => ({
      id,
      name,
      email,
      role,
      department_id,
    }));
    return res.json({ success: true, data: safeUsers });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function upsertUserAccess(req, res) {
  try {
    const { name, email, role = 'student', department_id = 1 } = req.body;
    if (!name || !email) {
      return res.status(400).json({ success: false, message: 'Name and email are required' });
    }
    const allowedRoles = ['main_admin', 'electricity_admin', 'water_admin', 'waste_admin', 'student', 'staff', 'maintenance', 'admin'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ success: false, message: `Invalid role. Allowed: ${allowedRoles.join(', ')}` });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(name).trim();

    if (isMySqlConnected()) {
      const [existing] = await getPool().query('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1', [cleanEmail]);
      if (existing.length > 0) {
        await getPool().query('UPDATE users SET name = ?, role = ?, department_id = ? WHERE id = ?', [
          cleanName,
          role,
          Number(department_id),
          existing[0].id,
        ]);
        return res.json({
          success: true,
          message: 'Email access updated',
          data: { id: existing[0].id, name: cleanName, email: cleanEmail, role, department_id: Number(department_id) },
        });
      }
      const placeholderHash = await bcrypt.hash('password123', 10);
      const [result] = await getPool().query(
        'INSERT INTO users (name, email, password_hash, role, department_id) VALUES (?, ?, ?, ?, ?)',
        [cleanName, cleanEmail, placeholderHash, role, Number(department_id)]
      );
      return res.status(201).json({
        success: true,
        message: 'New email added for login',
        data: { id: result.insertId, name: cleanName, email: cleanEmail, role, department_id: Number(department_id) },
      });
    }

    const existing = seedStore.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      existing.name = cleanName;
      existing.role = role;
      existing.department_id = Number(department_id);
      return res.json({
        success: true,
        message: 'Email access updated',
        data: { id: existing.id, name: existing.name, email: existing.email, role: existing.role, department_id: existing.department_id },
      });
    }

    const placeholderHash = await bcrypt.hash('password123', 10);
    const created = {
      id: seedStore.nextIds.users++,
      name: cleanName,
      email: cleanEmail,
      password_hash: placeholderHash,
      role,
      department_id: Number(department_id),
    };
    seedStore.users.push(created);
    return res.status(201).json({
      success: true,
      message: 'New email added for login',
      data: { id: created.id, name: created.name, email: created.email, role: created.role, department_id: created.department_id },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
