const { pool, withTransaction } = require('../config/db');
const { ApiError, asyncHandler, like, notify, toInt } = require('../utils/helpers');

const ACTIVE_PROJECT = "p.status IN ('Approved','In Progress')";

// POST /work-openings  (contractor, for one of their assigned projects)
exports.createOpening = asyncHandler(async (req, res) => {
  const { project_id, title, skill_required, workers_needed, daily_wage, description } = req.body;
  const [[project]] = await pool.query('SELECT id, contractor_id, status FROM projects WHERE id = ?', [project_id]);
  if (!project || project.contractor_id !== req.user.id) throw new ApiError(403, 'You can only hire for projects assigned to you');
  if (!['Approved', 'In Progress'].includes(project.status)) throw new ApiError(400, 'Workers can be hired only for approved or running projects');

  const [r] = await pool.query(
    `INSERT INTO work_openings (project_id, contractor_id, title, skill_required, workers_needed, daily_wage, description)
     VALUES (?,?,?,?,?,?,?)`,
    [project_id, req.user.id, title, skill_required, workers_needed, daily_wage, description || null]
  );
  const [[opening]] = await pool.query('SELECT * FROM work_openings WHERE id = ?', [r.insertId]);
  res.status(201).json({ message: 'Work opening posted', opening });
});

// GET /work-openings?q=  workers browse open work, contractors see their own openings
exports.listOpenings = asyncHandler(async (req, res) => {
  const params = [];
  const where = [];
  let extraSelect = '';

  if (req.user.role === 'worker') {
    extraSelect = ', (SELECT wa.status FROM work_applications wa WHERE wa.opening_id = wo.id AND wa.worker_id = ?) AS my_status';
    params.push(req.user.id);
    where.push("wo.status = 'open'", ACTIVE_PROJECT);
  } else {
    where.push('wo.contractor_id = ?');
    params.push(req.user.id);
  }
  if (req.query.q) {
    where.push('(wo.title LIKE ? OR wo.skill_required LIKE ? OR p.location LIKE ?)');
    params.push(like(req.query.q), like(req.query.q), like(req.query.q));
  }

  const [rows] = await pool.query(
    `SELECT wo.*, p.title AS project_title, p.location AS project_location, u.name AS contractor_name, cp.company_name,
            (SELECT COUNT(*) FROM work_applications wa WHERE wa.opening_id = wo.id AND wa.status <> 'withdrawn') AS applicants,
            (SELECT COUNT(*) FROM work_applications wa WHERE wa.opening_id = wo.id AND wa.status = 'pending') AS pending_applicants,
            (SELECT COUNT(*) FROM work_applications wa WHERE wa.opening_id = wo.id AND wa.status IN ('accepted','in_progress','completed')) AS hired
            ${extraSelect}
     FROM work_openings wo
     JOIN projects p ON p.id = wo.project_id
     JOIN users u ON u.id = wo.contractor_id
     LEFT JOIN contractor_profiles cp ON cp.user_id = wo.contractor_id
     WHERE ${where.join(' AND ')}
     ORDER BY wo.created_at DESC LIMIT 200`,
    // extraSelect placeholder comes first in the SQL text, so its parameter must come first too
    params
  );
  res.json({ openings: rows });
});

// PATCH /work-openings/:id/status  (contractor owner)
exports.setOpeningStatus = asyncHandler(async (req, res) => {
  const [[o]] = await pool.query('SELECT * FROM work_openings WHERE id = ?', [req.params.id]);
  if (!o) throw new ApiError(404, 'Opening not found');
  if (o.contractor_id !== req.user.id) throw new ApiError(403, 'This opening belongs to another contractor');
  await pool.query('UPDATE work_openings SET status = ? WHERE id = ?', [req.body.status, o.id]);
  res.json({ message: `Opening ${req.body.status === 'open' ? 'reopened' : 'closed'}` });
});

// GET /work-openings/:id/applications  (contractor owner)
exports.listApplicants = asyncHandler(async (req, res) => {
  const [[o]] = await pool.query('SELECT * FROM work_openings WHERE id = ?', [req.params.id]);
  if (!o) throw new ApiError(404, 'Opening not found');
  if (o.contractor_id !== req.user.id) throw new ApiError(403, 'This opening belongs to another contractor');
  const [rows] = await pool.query(
    `SELECT wa.*, u.name AS worker_name, u.phone AS worker_phone, u.city AS worker_city,
            wp.skill, wp.skills_detail, wp.experience_years, wp.daily_wage AS expected_wage
     FROM work_applications wa
     JOIN users u ON u.id = wa.worker_id
     LEFT JOIN worker_profiles wp ON wp.user_id = wa.worker_id
     WHERE wa.opening_id = ? AND wa.status <> 'withdrawn'
     ORDER BY wa.created_at DESC`,
    [o.id]
  );
  res.json({ opening: o, applications: rows });
});

// POST /work-openings/:id/apply  (worker)
exports.apply = asyncHandler(async (req, res) => {
  const [[o]] = await pool.query(
    `SELECT wo.*, p.title AS project_title, p.status AS project_status
     FROM work_openings wo JOIN projects p ON p.id = wo.project_id WHERE wo.id = ?`,
    [req.params.id]
  );
  if (!o) throw new ApiError(404, 'Opening not found');
  if (o.status !== 'open' || !['Approved', 'In Progress'].includes(o.project_status)) {
    throw new ApiError(400, 'This opening is closed');
  }
  const [dup] = await pool.query('SELECT id FROM work_applications WHERE opening_id = ? AND worker_id = ?', [o.id, req.user.id]);
  if (dup.length) throw new ApiError(409, 'You have already applied for this work');

  await pool.query('INSERT INTO work_applications (opening_id, worker_id, message) VALUES (?,?,?)', [o.id, req.user.id, req.body.message || null]);
  await notify(o.contractor_id, 'New work application', `${req.user.name} applied for "${o.title}" on ${o.project_title}.`, 'work', '/contractor/workforce');
  res.status(201).json({ message: 'Application sent to the contractor' });
});

// GET /work-applications/mine?status=a,b  (worker)
exports.mine = asyncHandler(async (req, res) => {
  const params = [req.user.id];
  let extra = '';
  const wanted = String(req.query.status || '').split(',').filter(Boolean);
  if (wanted.length) {
    extra = 'AND wa.status IN (?)';
    params.push(wanted);
  }
  const [rows] = await pool.query(
    `SELECT wa.*, wo.title, wo.skill_required, wo.daily_wage, wo.contractor_id,
            p.title AS project_title, p.location AS project_location, u.name AS contractor_name, cp.company_name
     FROM work_applications wa
     JOIN work_openings wo ON wo.id = wa.opening_id
     JOIN projects p ON p.id = wo.project_id
     JOIN users u ON u.id = wo.contractor_id
     LEFT JOIN contractor_profiles cp ON cp.user_id = wo.contractor_id
     WHERE wa.worker_id = ? ${extra}
     ORDER BY wa.updated_at DESC`,
    params
  );
  res.json({ applications: rows });
});

// PATCH /work-applications/:id/decision  (contractor owner)  status: accepted | rejected
exports.decide = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const info = await withTransaction(async (conn) => {
    const [[a]] = await conn.query(
      `SELECT wa.*, wo.contractor_id, wo.title, wo.workers_needed
       FROM work_applications wa JOIN work_openings wo ON wo.id = wa.opening_id WHERE wa.id = ? FOR UPDATE`,
      [req.params.id]
    );
    if (!a) throw new ApiError(404, 'Application not found');
    if (a.contractor_id !== req.user.id) throw new ApiError(403, 'This application is for another contractor');
    if (a.status !== 'pending') throw new ApiError(400, `This application is already ${a.status}`);

    await conn.query('UPDATE work_applications SET status = ? WHERE id = ?', [status, a.id]);

    // Close the opening once enough workers are hired
    if (status === 'accepted') {
      const [[{ hired }]] = await conn.query(
        "SELECT COUNT(*) AS hired FROM work_applications WHERE opening_id = ? AND status IN ('accepted','in_progress','completed')",
        [a.opening_id]
      );
      if (hired >= a.workers_needed) await conn.query("UPDATE work_openings SET status = 'closed' WHERE id = ?", [a.opening_id]);
    }
    return a;
  });
  await notify(info.worker_id, `Application ${status}`, `Your application for "${info.title}" was ${status}.`, 'work', '/worker/applications');
  res.json({ message: `Application ${status}` });
});

// PATCH /work-applications/:id/withdraw  (worker, pending only)
exports.withdraw = asyncHandler(async (req, res) => {
  const [[a]] = await pool.query('SELECT * FROM work_applications WHERE id = ?', [req.params.id]);
  if (!a) throw new ApiError(404, 'Application not found');
  if (a.worker_id !== req.user.id) throw new ApiError(403, 'This is not your application');
  if (a.status !== 'pending') throw new ApiError(400, `A ${a.status} application cannot be withdrawn`);
  await pool.query("UPDATE work_applications SET status = 'withdrawn' WHERE id = ?", [a.id]);
  res.json({ message: 'Application withdrawn' });
});

// PATCH /work-applications/:id/work-status  (worker)  accepted -> in_progress -> completed
exports.workStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const NEXT = { accepted: ['in_progress'], in_progress: ['completed'] };
  const [[a]] = await pool.query(
    'SELECT wa.*, wo.contractor_id, wo.title FROM work_applications wa JOIN work_openings wo ON wo.id = wa.opening_id WHERE wa.id = ?',
    [toInt(req.params.id)]
  );
  if (!a) throw new ApiError(404, 'Application not found');
  if (a.worker_id !== req.user.id) throw new ApiError(403, 'This is not your work');
  if (!(NEXT[a.status] || []).includes(status)) throw new ApiError(400, `Work that is ${a.status} cannot be set to ${status}`);
  await pool.query('UPDATE work_applications SET status = ? WHERE id = ?', [status, a.id]);
  await notify(a.contractor_id, 'Work status updated', `${req.user.name}: "${a.title}" is now ${status.replace('_', ' ')}.`, 'work', '/contractor/workforce');
  res.json({ message: status === 'completed' ? 'Work marked as completed' : 'Work started' });
});
