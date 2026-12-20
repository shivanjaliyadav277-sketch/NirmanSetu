const { pool } = require('../config/db');
const { ApiError, asyncHandler, notify, toInt } = require('../utils/helpers');

// POST /projects/:id/inspections  (verified government officer)
exports.create = asyncHandler(async (req, res) => {
  const { inspection_date, result, remarks } = req.body;
  const [[project]] = await pool.query('SELECT id, title, client_id, contractor_id FROM projects WHERE id = ?', [toInt(req.params.id)]);
  if (!project) throw new ApiError(404, 'Project not found');

  const [r] = await pool.query(
    'INSERT INTO inspection_records (project_id, officer_id, inspection_date, result, remarks) VALUES (?,?,?,?,?)',
    [project.id, req.user.id, inspection_date, result, remarks]
  );
  const text = `Inspection of "${project.title}": ${result.replace('_', ' ')}.`;
  await notify(project.client_id, 'Inspection recorded', text, 'inspection', '/client/projects');
  if (project.contractor_id) await notify(project.contractor_id, 'Inspection recorded', text, 'inspection', '/contractor/projects');
  res.status(201).json({ message: 'Inspection record saved', id: r.insertId });
});

// GET /projects/:id/inspections
// Visible to government, admin, the project's client and its assigned contractor/architect.
exports.listForProject = asyncHandler(async (req, res) => {
  const [[project]] = await pool.query('SELECT id, client_id, contractor_id, architect_id FROM projects WHERE id = ?', [
    toInt(req.params.id),
  ]);
  if (!project) throw new ApiError(404, 'Project not found');
  const { role, id, is_verified } = req.user;
  const allowed =
    role === 'admin' ||
    (role === 'government' && is_verified) ||
    project.client_id === id ||
    project.contractor_id === id ||
    project.architect_id === id;
  if (!allowed) throw new ApiError(403, 'You do not have access to these inspection records');

  const [rows] = await pool.query(
    `SELECT i.*, u.name AS officer_name FROM inspection_records i JOIN users u ON u.id = i.officer_id
     WHERE i.project_id = ? ORDER BY i.inspection_date DESC, i.id DESC`,
    [project.id]
  );
  res.json({ inspections: rows });
});

// GET /inspections  (government, admin)  ?result=
exports.listAll = asyncHandler(async (req, res) => {
  const params = [];
  let where = '';
  if (['passed', 'needs_attention', 'failed'].includes(req.query.result)) {
    where = 'WHERE i.result = ?';
    params.push(req.query.result);
  }
  const [rows] = await pool.query(
    `SELECT i.*, p.title AS project_title, p.location AS project_location, u.name AS officer_name
     FROM inspection_records i JOIN projects p ON p.id = i.project_id JOIN users u ON u.id = i.officer_id
     ${where} ORDER BY i.inspection_date DESC, i.id DESC LIMIT 200`,
    params
  );
  res.json({ inspections: rows });
});

// GET /government/report - data for the monitoring report (the frontend prints/exports it)
exports.report = asyncHandler(async (req, res) => {
  const [projects] = await pool.query(
    `SELECT p.id, p.title, p.project_type, p.location, p.budget, p.agreed_budget, p.status, p.progress,
            p.start_date, p.expected_end_date,
            cl.name AS client_name, co.name AS contractor_name, cp.company_name AS contractor_company,
            (SELECT COUNT(*) FROM inspection_records i WHERE i.project_id = p.id) AS inspections_count,
            (SELECT i.result FROM inspection_records i WHERE i.project_id = p.id
               ORDER BY i.inspection_date DESC, i.id DESC LIMIT 1) AS last_inspection_result
     FROM projects p
     JOIN users cl ON cl.id = p.client_id
     LEFT JOIN users co ON co.id = p.contractor_id
     LEFT JOIN contractor_profiles cp ON cp.user_id = p.contractor_id
     WHERE p.status <> 'Cancelled' ORDER BY p.created_at DESC`
  );

  const today = new Date().toISOString().slice(0, 10);
  const byStatus = {};
  let totalBudget = 0;
  let progressSum = 0;
  let delayed = 0;
  projects.forEach((p) => {
    byStatus[p.status] = (byStatus[p.status] || 0) + 1;
    totalBudget += p.budget;
    progressSum += p.progress;
    p.is_delayed = ['Approved', 'In Progress'].includes(p.status) && p.expected_end_date < today;
    if (p.is_delayed) delayed += 1;
  });

  res.json({
    generated_at: new Date().toISOString(),
    generated_by: req.user.name,
    summary: {
      total_projects: projects.length,
      by_status: byStatus,
      total_budget: totalBudget,
      average_progress: projects.length ? Math.round(progressSum / projects.length) : 0,
      delayed_projects: delayed,
    },
    projects,
  });
});
