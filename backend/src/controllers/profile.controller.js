const bcrypt = require('bcrypt');
const { pool, withTransaction } = require('../config/db');
const { ApiError, asyncHandler } = require('../utils/helpers');
const { ROLE_PROFILES } = require('../utils/roles');

async function loadProfile(userId, role) {
  const [users] = await pool.query(
    'SELECT id, name, email, role, phone, city, state, is_verified, created_at FROM users WHERE id = ?',
    [userId]
  );
  if (!users[0]) return null;
  const cfg = ROLE_PROFILES[role];
  let profile = {};
  if (cfg) {
    const [rows] = await pool.query(`SELECT * FROM ${cfg.table} WHERE user_id = ?`, [userId]);
    profile = rows[0] || {};
    delete profile.user_id;
  }
  return { ...users[0], is_verified: !!users[0].is_verified, profile };
}

exports.getProfile = asyncHandler(async (req, res) => {
  res.json({ profile: await loadProfile(req.user.id, req.user.role) });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, city, state } = req.body;
  const cfg = ROLE_PROFILES[req.user.role];
  const extra = req.body.profile || {};

  await withTransaction(async (conn) => {
    await conn.query('UPDATE users SET name = ?, phone = ?, city = ?, state = ? WHERE id = ?', [
      name,
      phone || null,
      city || null,
      state || null,
      req.user.id,
    ]);

    if (cfg) {
      const sets = [];
      const vals = [];
      for (const f of cfg.fields) {
        if (extra[f] !== undefined) {
          let v = extra[f] === '' ? null : extra[f];
          if (['experience_years'].includes(f)) {
            v = Number(v ?? 0);
            if (!Number.isInteger(v) || v < 0 || v > 80) throw new ApiError(400, 'Experience must be between 0 and 80 years');
          }
          if (f === 'daily_wage' && v !== null) {
            v = Number(v);
            if (!Number.isFinite(v) || v < 0) throw new ApiError(400, 'Daily wage must be a positive number');
          }
          if (f === 'availability' && !['available', 'busy'].includes(v)) throw new ApiError(400, 'Invalid availability');
          sets.push(`${f} = ?`);
          vals.push(v);
        }
      }
      if (sets.length) {
        // Profile row may be missing for older accounts: upsert
        await conn.query(`INSERT IGNORE INTO ${cfg.table} (user_id) VALUES (?)`, [req.user.id]);
        await conn.query(`UPDATE ${cfg.table} SET ${sets.join(', ')} WHERE user_id = ?`, [...vals, req.user.id]);
      }
    }
  });

  res.json({ message: 'Profile updated', profile: await loadProfile(req.user.id, req.user.role) });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(current_password, rows[0].password_hash))) {
    throw new ApiError(400, 'Current password is incorrect', { current_password: 'Incorrect password' });
  }
  const hash = await bcrypt.hash(new_password, 10);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  res.json({ message: 'Password changed successfully' });
});

exports.loadProfile = loadProfile;
