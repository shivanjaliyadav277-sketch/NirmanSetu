const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool, withTransaction } = require('../config/db');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');
const { ApiError, asyncHandler, notify } = require('../utils/helpers');
const { ROLE_PROFILES, NEEDS_VERIFICATION } = require('../utils/roles');

const signToken = (user) => jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone || null,
  city: u.city || null,
  state: u.state || null,
  is_verified: !!u.is_verified,
  created_at: u.created_at,
});

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, city, state } = req.body;

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length) throw new ApiError(409, 'An account with this email already exists', { email: 'Email already registered' });

  const hash = await bcrypt.hash(password, 10);
  const verified = NEEDS_VERIFICATION.includes(role) ? 0 : 1;

  const userId = await withTransaction(async (conn) => {
    const [result] = await conn.query(
      'INSERT INTO users (name, email, password_hash, role, phone, city, state, is_verified) VALUES (?,?,?,?,?,?,?,?)',
      [name, email, hash, role, phone || null, city || null, state || null, verified]
    );
    const profile = ROLE_PROFILES[role];
    const cols = ['user_id'];
    const vals = [result.insertId];
    for (const f of profile.fields) {
      if (req.body[f] !== undefined && req.body[f] !== '') {
        cols.push(f);
        vals.push(req.body[f]);
      }
    }
    await conn.query(
      `INSERT INTO ${profile.table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
      vals
    );
    return result.insertId;
  });

  // Let admins know a professional is waiting for verification
  if (verified === 0) {
    const [admins] = await pool.query("SELECT id FROM users WHERE role = 'admin' AND is_active = 1");
    await Promise.all(
      admins.map((a) =>
        notify(a.id, 'New verification request', `${name} registered as ${role}.`, 'verification', '/admin/verify')
      )
    );
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
  res.status(201).json({
    message: verified ? 'Registration successful' : 'Registration successful. An administrator will verify your account.',
    token: signToken(rows[0]),
    user: publicUser(rows[0]),
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  // Same message for unknown email / wrong password (avoids account enumeration)
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new ApiError(401, 'Invalid email or password');
  if (!user.is_active) throw new ApiError(403, 'Your account has been deactivated. Contact the administrator.');

  res.json({ message: 'Login successful', token: signToken(user), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json({ user: publicUser(rows[0]) });
});
