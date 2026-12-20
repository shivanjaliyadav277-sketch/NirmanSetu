const { pool } = require('../config/db');
const { ApiError, asyncHandler, notify, toInt, like } = require('../utils/helpers');

// GET /admin/users?role=&verified=0|1&active=0|1&q=&page=&limit=
exports.listUsers = asyncHandler(async (req, res) => {
  const where = ["u.role <> 'admin'"];
  const params = [];
  if (req.query.role) {
    where.push('u.role = ?');
    params.push(req.query.role);
  }
  if (req.query.verified === '0' || req.query.verified === '1') {
    where.push('u.is_verified = ?');
    params.push(Number(req.query.verified));
  }
  if (req.query.active === '0' || req.query.active === '1') {
    where.push('u.is_active = ?');
    params.push(Number(req.query.active));
  }
  if (req.query.q) {
    where.push('(u.name LIKE ? OR u.email LIKE ? OR u.city LIKE ?)');
    params.push(like(req.query.q), like(req.query.q), like(req.query.q));
  }
  const limit = Math.min(toInt(req.query.limit, 50), 100);
  const page = Math.max(toInt(req.query.page, 1), 1);
  const clause = `WHERE ${where.join(' AND ')}`;

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users u ${clause}`, params);
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.phone, u.city, u.state, u.is_verified, u.is_active, u.created_at
     FROM users u ${clause} ORDER BY u.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  );
  res.json({
    users: rows.map((u) => ({ ...u, is_verified: !!u.is_verified, is_active: !!u.is_active })),
    total,
    page,
    limit,
  });
});

async function findManagedUser(id) {
  const [[user]] = await pool.query('SELECT id, name, role FROM users WHERE id = ?', [id]);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(403, 'Administrator accounts cannot be changed here');
  return user;
}

// PATCH /admin/users/:id/verify  { is_verified: 1|0 }
exports.verifyUser = asyncHandler(async (req, res) => {
  const user = await findManagedUser(toInt(req.params.id));
  const value = req.body.is_verified ? 1 : 0;
  await pool.query('UPDATE users SET is_verified = ? WHERE id = ?', [value, user.id]);
  await notify(
    user.id,
    value ? 'Account verified' : 'Verification removed',
    value ? 'Your account has been verified by the administrator.' : 'Your verification status was removed by the administrator.',
    'verification',
    '/profile'
  );
  res.json({ message: value ? `${user.name} verified` : `Verification removed for ${user.name}` });
});

// PATCH /admin/users/:id/active  { is_active: 1|0 }
exports.setActive = asyncHandler(async (req, res) => {
  const user = await findManagedUser(toInt(req.params.id));
  const value = req.body.is_active ? 1 : 0;
  await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [value, user.id]);
  res.json({ message: value ? `${user.name} activated` : `${user.name} deactivated` });
});

// POST /admin/categories  { name, type }
exports.createCategory = asyncHandler(async (req, res) => {
  const { name, type } = req.body;
  const [r] = await pool.query('INSERT INTO categories (name, type) VALUES (?, ?)', [name, type]);
  res.status(201).json({ message: 'Category added', category: { id: r.insertId, name, type } });
});

// DELETE /admin/categories/:id
exports.deleteCategory = asyncHandler(async (req, res) => {
  const [r] = await pool.query('DELETE FROM categories WHERE id = ?', [toInt(req.params.id)]);
  if (!r.affectedRows) throw new ApiError(404, 'Category not found');
  res.json({ message: 'Category deleted' });
});

// GET /admin/contact-messages
exports.contactMessages = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 100');
  res.json({ messages: rows });
});
