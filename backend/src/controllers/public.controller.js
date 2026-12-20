const { pool } = require('../config/db');
const { asyncHandler, like, toInt } = require('../utils/helpers');
const { ROLE_PROFILES, PROFESSIONAL_ROLES } = require('../utils/roles');

// GET /public/professionals?role=contractor|architect|worker|supplier&q=&city=
// Only verified, active professionals are listed. Email/phone are never exposed.
exports.professionals = asyncHandler(async (req, res) => {
  const role = PROFESSIONAL_ROLES.includes(req.query.role) ? req.query.role : 'contractor';
  const { table } = ROLE_PROFILES[role]; // whitelisted table name
  const where = ['u.role = ?', 'u.is_active = 1', 'u.is_verified = 1'];
  const params = [role];
  if (req.query.q) {
    where.push('(u.name LIKE ? OR u.city LIKE ?)');
    params.push(like(req.query.q), like(req.query.q));
  }
  if (req.query.city) {
    where.push('u.city LIKE ?');
    params.push(like(req.query.city));
  }
  const limit = Math.min(toInt(req.query.limit, 50), 100);
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.role, u.city, u.state, u.created_at, p.*
     FROM users u LEFT JOIN ${table} p ON p.user_id = u.id
     WHERE ${where.join(' AND ')} ORDER BY u.created_at DESC LIMIT ?`,
    [...params, limit]
  );
  res.json({ professionals: rows.map(({ user_id, ...r }) => ({ ...r, id: user_id || r.id })) });
});

// GET /public/projects?type=&status=&q=&limit=
exports.projects = asyncHandler(async (req, res) => {
  const where = ["p.status <> 'Cancelled'"];
  const params = [];
  if (req.query.type) {
    where.push('p.project_type = ?');
    params.push(req.query.type);
  }
  if (req.query.status) {
    where.push('p.status = ?');
    params.push(req.query.status);
  }
  if (req.query.q) {
    where.push('(p.title LIKE ? OR p.location LIKE ?)');
    params.push(like(req.query.q), like(req.query.q));
  }
  const limit = Math.min(toInt(req.query.limit, 24), 60);
  const [rows] = await pool.query(
    `SELECT p.id, p.title, p.project_type, p.location, p.budget, p.status, p.progress, p.expected_end_date,
            (SELECT image_path FROM project_images WHERE project_id = p.id ORDER BY id LIMIT 1) AS image
     FROM projects p WHERE ${where.join(' AND ')} ORDER BY p.created_at DESC LIMIT ?`,
    [...params, limit]
  );
  res.json({ projects: rows.map((r) => ({ ...r, image: r.image ? `/uploads/${r.image}` : null })) });
});

// GET /public/stats - numbers for the home page
exports.stats = asyncHandler(async (req, res) => {
  const [[s]] = await pool.query(`SELECT
    (SELECT COUNT(*) FROM projects WHERE status <> 'Cancelled') AS projects,
    (SELECT COUNT(*) FROM projects WHERE status = 'Completed') AS completed_projects,
    (SELECT COUNT(*) FROM users WHERE role = 'contractor' AND is_active = 1) AS contractors,
    (SELECT COUNT(*) FROM users WHERE role IN ('contractor','architect','worker','supplier') AND is_active = 1) AS professionals,
    (SELECT COUNT(*) FROM users WHERE role = 'client' AND is_active = 1) AS clients`);
  res.json({ stats: s });
});

// GET /public/categories?type=project|material
exports.categories = asyncHandler(async (req, res) => {
  const type = ['project', 'material'].includes(req.query.type) ? req.query.type : null;
  const [rows] = await pool.query(
    `SELECT id, name, type FROM categories ${type ? 'WHERE type = ?' : ''} ORDER BY name`,
    type ? [type] : []
  );
  res.json({ categories: rows });
});

// POST /public/contact
exports.contact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  await pool.query('INSERT INTO contact_messages (name, email, subject, message) VALUES (?,?,?,?)', [name, email, subject, message]);
  res.status(201).json({ message: 'Thank you! Your message has been sent. We will get back to you soon.' });
});
