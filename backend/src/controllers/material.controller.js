const { pool } = require('../config/db');
const { ApiError, asyncHandler, like, toInt } = require('../utils/helpers');

const SELECT = `
  SELECT m.*, u.name AS supplier_name, sp.business_name, u.city AS supplier_city
  FROM materials m
  JOIN users u ON u.id = m.supplier_id
  LEFT JOIN supplier_profiles sp ON sp.user_id = m.supplier_id`;

async function ownMaterial(id, userId) {
  const [[m]] = await pool.query('SELECT * FROM materials WHERE id = ?', [id]);
  if (!m) throw new ApiError(404, 'Material not found');
  if (m.supplier_id !== userId) throw new ApiError(403, 'This material belongs to another supplier');
  return m;
}

// GET /materials?mine=1&q=&category=
// Suppliers see all of their own items; everyone else sees active, in-stock items.
exports.list = asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.mine && req.user.role === 'supplier') {
    where.push('m.supplier_id = ?');
    params.push(req.user.id);
  } else {
    where.push('m.is_active = 1');
  }
  if (req.query.category) {
    where.push('m.category = ?');
    params.push(req.query.category);
  }
  if (req.query.q) {
    where.push('(m.name LIKE ? OR m.category LIKE ? OR m.description LIKE ?)');
    params.push(like(req.query.q), like(req.query.q), like(req.query.q));
  }
  const [rows] = await pool.query(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY m.updated_at DESC LIMIT 200`, params);
  res.json({ materials: rows.map((m) => ({ ...m, is_active: !!m.is_active })) });
});

// POST /materials  (supplier)
exports.create = asyncHandler(async (req, res) => {
  const { name, category, unit, price, stock, description } = req.body;
  const [r] = await pool.query(
    'INSERT INTO materials (supplier_id, name, category, unit, price, stock, description) VALUES (?,?,?,?,?,?,?)',
    [req.user.id, name, category, unit, price, stock ?? 0, description || null]
  );
  const [[m]] = await pool.query('SELECT * FROM materials WHERE id = ?', [r.insertId]);
  res.status(201).json({ message: 'Material added', material: m });
});

// PUT /materials/:id  (supplier owner)
exports.update = asyncHandler(async (req, res) => {
  const m = await ownMaterial(toInt(req.params.id), req.user.id);
  const { name, category, unit, price, stock, description, is_active } = req.body;
  await pool.query(
    'UPDATE materials SET name=?, category=?, unit=?, price=?, stock=?, description=?, is_active=? WHERE id=?',
    [name, category, unit, price, stock ?? m.stock, description || null, is_active ?? m.is_active, m.id]
  );
  const [[row]] = await pool.query('SELECT * FROM materials WHERE id = ?', [m.id]);
  res.json({ message: 'Material updated', material: row });
});

// PATCH /materials/:id/price  (supplier owner) - quick price / stock change
exports.setPrice = asyncHandler(async (req, res) => {
  const m = await ownMaterial(toInt(req.params.id), req.user.id);
  const { price, stock } = req.body;
  await pool.query('UPDATE materials SET price = ?, stock = ? WHERE id = ?', [price, stock ?? m.stock, m.id]);
  const [[row]] = await pool.query('SELECT * FROM materials WHERE id = ?', [m.id]);
  res.json({ message: 'Price updated', material: row });
});

// DELETE /materials/:id  (supplier owner). Items that already have orders are hidden instead of deleted.
exports.remove = asyncHandler(async (req, res) => {
  const m = await ownMaterial(toInt(req.params.id), req.user.id);
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM orders WHERE material_id = ?', [m.id]);
  if (n > 0) {
    await pool.query('UPDATE materials SET is_active = 0 WHERE id = ?', [m.id]);
    return res.json({ message: 'This material has orders, so it was hidden instead of deleted' });
  }
  await pool.query('DELETE FROM materials WHERE id = ?', [m.id]);
  res.json({ message: 'Material deleted' });
});
