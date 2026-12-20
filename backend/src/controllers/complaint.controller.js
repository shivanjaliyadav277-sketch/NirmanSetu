const { pool } = require('../config/db');
const { ApiError, asyncHandler, notify, toInt } = require('../utils/helpers');

// POST /complaints  (any non-admin user)  { subject, description, project_id? }
exports.create = asyncHandler(async (req, res) => {
  const { subject, description, project_id } = req.body;
  if (project_id) {
    const [p] = await pool.query('SELECT id FROM projects WHERE id = ?', [project_id]);
    if (!p.length) throw new ApiError(400, 'Selected project does not exist', { project_id: 'Project not found' });
  }
  const [r] = await pool.query('INSERT INTO complaints (user_id, project_id, subject, description) VALUES (?,?,?,?)', [
    req.user.id,
    project_id || null,
    subject,
    description,
  ]);
  const [admins] = await pool.query("SELECT id FROM users WHERE role = 'admin' AND is_active = 1");
  await Promise.all(admins.map((a) => notify(a.id, 'New complaint', `${req.user.name}: ${subject}`, 'complaint', '/admin/complaints')));
  res.status(201).json({ message: 'Complaint submitted', id: r.insertId });
});

// GET /complaints/mine
exports.mine = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.*, p.title AS project_title FROM complaints c LEFT JOIN projects p ON p.id = c.project_id
     WHERE c.user_id = ? ORDER BY c.id DESC`,
    [req.user.id]
  );
  res.json({ complaints: rows });
});

// GET /complaints  (admin)  ?status=
exports.list = asyncHandler(async (req, res) => {
  const params = [];
  let where = '';
  if (['open', 'in_review', 'resolved', 'rejected'].includes(req.query.status)) {
    where = 'WHERE c.status = ?';
    params.push(req.query.status);
  }
  const [rows] = await pool.query(
    `SELECT c.*, u.name AS user_name, u.role AS user_role, p.title AS project_title
     FROM complaints c JOIN users u ON u.id = c.user_id LEFT JOIN projects p ON p.id = c.project_id
     ${where} ORDER BY c.id DESC LIMIT 200`,
    params
  );
  res.json({ complaints: rows });
});

// PATCH /complaints/:id  (admin)  { status, admin_response }
exports.respond = asyncHandler(async (req, res) => {
  const { status, admin_response } = req.body;
  const [[c]] = await pool.query('SELECT id, user_id, subject FROM complaints WHERE id = ?', [toInt(req.params.id)]);
  if (!c) throw new ApiError(404, 'Complaint not found');
  await pool.query('UPDATE complaints SET status = ?, admin_response = ? WHERE id = ?', [status, admin_response || null, c.id]);
  await notify(c.user_id, 'Complaint updated', `Your complaint "${c.subject}" is now ${status.replace('_', ' ')}.`, 'complaint', '/complaints');
  res.json({ message: 'Complaint updated' });
});
