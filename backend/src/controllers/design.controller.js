const fs = require('fs');
const path = require('path');
const { pool, withTransaction } = require('../config/db');
const { ApiError, asyncHandler, notify, toInt } = require('../utils/helpers');
const { removeFiles, UPLOAD_DIR } = require('../middleware/upload');

const withUrl = (d) => ({ ...d, url: `/uploads/${d.file_path}` });

// ---------------------------------------------------------------------
// Design documents & portfolio
// ---------------------------------------------------------------------

// POST /designs  (architect)  multipart: file, title, description, kind, project_id
exports.upload = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please choose a file to upload');
  const { title, description, kind = 'document', project_id } = req.body;

  let project = null;
  if (project_id) {
    const [[p]] = await pool.query('SELECT id, client_id, title, architect_id FROM projects WHERE id = ?', [project_id]);
    if (!p || p.architect_id !== req.user.id) {
      removeFiles([req.file]);
      throw new ApiError(403, 'You can attach documents only to projects assigned to you');
    }
    project = p;
  }
  if (kind === 'document' && !project) {
    removeFiles([req.file]);
    throw new ApiError(400, 'Choose the project this document belongs to');
  }

  const [r] = await pool.query(
    'INSERT INTO design_documents (architect_id, project_id, kind, title, description, file_path) VALUES (?,?,?,?,?,?)',
    [req.user.id, project ? project.id : null, kind, title, description || null, req.file.filename]
  );
  if (project) {
    await notify(project.client_id, 'New design document', `${req.user.name} shared "${title}" for "${project.title}".`, 'design', '/client/projects');
  }
  const [[row]] = await pool.query('SELECT * FROM design_documents WHERE id = ?', [r.insertId]);
  res.status(201).json({ message: kind === 'portfolio' ? 'Added to your portfolio' : 'Document uploaded', design: withUrl(row) });
});

// GET /designs?kind=portfolio|document  (architect)
exports.listMine = asyncHandler(async (req, res) => {
  const params = [req.user.id];
  let extra = '';
  if (['portfolio', 'document'].includes(req.query.kind)) {
    extra = 'AND d.kind = ?';
    params.push(req.query.kind);
  }
  const [rows] = await pool.query(
    `SELECT d.*, p.title AS project_title FROM design_documents d
     LEFT JOIN projects p ON p.id = d.project_id
     WHERE d.architect_id = ? ${extra} ORDER BY d.created_at DESC`,
    params
  );
  res.json({ designs: rows.map(withUrl) });
});

// DELETE /designs/:id  (architect owner)
exports.remove = asyncHandler(async (req, res) => {
  const [[d]] = await pool.query('SELECT * FROM design_documents WHERE id = ?', [toInt(req.params.id)]);
  if (!d) throw new ApiError(404, 'File not found');
  if (d.architect_id !== req.user.id) throw new ApiError(403, 'This file belongs to another architect');
  await pool.query('DELETE FROM design_documents WHERE id = ?', [d.id]);
  fs.unlink(path.join(UPLOAD_DIR, d.file_path), () => {});
  res.json({ message: 'File deleted' });
});

// GET /projects/:id/designs  (owner client, assigned architect/contractor, admin)
exports.listForProject = asyncHandler(async (req, res) => {
  const [[p]] = await pool.query('SELECT id, client_id, architect_id, contractor_id FROM projects WHERE id = ?', [req.params.id]);
  if (!p) throw new ApiError(404, 'Project not found');
  const { id, role } = req.user;
  const allowed = role === 'admin' || [p.client_id, p.architect_id, p.contractor_id].includes(id);
  if (!allowed) throw new ApiError(403, 'You do not have access to these documents');
  const [rows] = await pool.query(
    `SELECT d.*, u.name AS architect_name FROM design_documents d JOIN users u ON u.id = d.architect_id
     WHERE d.project_id = ? ORDER BY d.created_at DESC`,
    [p.id]
  );
  res.json({ designs: rows.map(withUrl) });
});

// ---------------------------------------------------------------------
// Design proposals
// ---------------------------------------------------------------------

// POST /projects/:id/design-proposals  (architect)
exports.submitProposal = asyncHandler(async (req, res) => {
  const { title, description, proposed_fee, duration_days } = req.body;
  const [[p]] = await pool.query('SELECT id, client_id, title, status, architect_id FROM projects WHERE id = ?', [req.params.id]);
  if (!p) throw new ApiError(404, 'Project not found');
  if (p.architect_id || ['Completed', 'Cancelled'].includes(p.status)) {
    throw new ApiError(400, 'This project is no longer accepting design proposals');
  }
  const [dup] = await pool.query('SELECT id FROM design_proposals WHERE project_id = ? AND architect_id = ?', [p.id, req.user.id]);
  if (dup.length) throw new ApiError(409, 'You have already sent a design proposal for this project');

  const [r] = await pool.query(
    'INSERT INTO design_proposals (project_id, architect_id, title, description, proposed_fee, duration_days) VALUES (?,?,?,?,?,?)',
    [p.id, req.user.id, title, description, proposed_fee, duration_days]
  );
  await notify(p.client_id, 'New design proposal', `${req.user.name} sent a design proposal for "${p.title}".`, 'design', '/client/projects');
  const [[row]] = await pool.query('SELECT * FROM design_proposals WHERE id = ?', [r.insertId]);
  res.status(201).json({ message: 'Design proposal submitted', proposal: row });
});

// GET /projects/:id/design-proposals  (owner client, admin)
exports.listProposalsForProject = asyncHandler(async (req, res) => {
  const [[p]] = await pool.query('SELECT id, client_id FROM projects WHERE id = ?', [req.params.id]);
  if (!p) throw new ApiError(404, 'Project not found');
  if (req.user.role !== 'admin' && p.client_id !== req.user.id) throw new ApiError(403, 'Only the project owner can view design proposals');
  const [rows] = await pool.query(
    `SELECT dp.*, u.name AS architect_name, u.city AS architect_city, ap.firm_name, ap.specialization, ap.experience_years
     FROM design_proposals dp JOIN users u ON u.id = dp.architect_id
     LEFT JOIN architect_profiles ap ON ap.user_id = dp.architect_id
     WHERE dp.project_id = ? ORDER BY dp.created_at DESC`,
    [p.id]
  );
  res.json({ proposals: rows });
});

// GET /design-proposals/mine  (architect)
exports.mineProposals = asyncHandler(async (req, res) => {
  const params = [req.user.id];
  let extra = '';
  if (['pending', 'accepted', 'rejected', 'withdrawn'].includes(req.query.status)) {
    extra = 'AND dp.status = ?';
    params.push(req.query.status);
  }
  const [rows] = await pool.query(
    `SELECT dp.*, p.title AS project_title, p.location AS project_location, p.status AS project_status
     FROM design_proposals dp JOIN projects p ON p.id = dp.project_id
     WHERE dp.architect_id = ? ${extra} ORDER BY dp.created_at DESC`,
    params
  );
  res.json({ proposals: rows });
});

// PATCH /design-proposals/:id/accept  (client owner)
// One transaction: accept this one, reject the other pending ones, assign the architect.
exports.acceptProposal = asyncHandler(async (req, res) => {
  const id = toInt(req.params.id);
  const { proposal, project, others } = await withTransaction(async (conn) => {
    const [[proposal]] = await conn.query('SELECT * FROM design_proposals WHERE id = ? FOR UPDATE', [id]);
    if (!proposal) throw new ApiError(404, 'Design proposal not found');
    const [[project]] = await conn.query('SELECT * FROM projects WHERE id = ? FOR UPDATE', [proposal.project_id]);
    if (project.client_id !== req.user.id) throw new ApiError(403, 'Only the project owner can accept design proposals');
    if (proposal.status !== 'pending') throw new ApiError(400, `This proposal is already ${proposal.status}`);
    if (project.architect_id) throw new ApiError(400, 'An architect has already been assigned to this project');

    const [others] = await conn.query(
      "SELECT architect_id FROM design_proposals WHERE project_id = ? AND id <> ? AND status = 'pending'",
      [project.id, id]
    );
    await conn.query("UPDATE design_proposals SET status = 'accepted' WHERE id = ?", [id]);
    await conn.query("UPDATE design_proposals SET status = 'rejected' WHERE project_id = ? AND id <> ? AND status = 'pending'", [project.id, id]);
    await conn.query('UPDATE projects SET architect_id = ? WHERE id = ?', [proposal.architect_id, project.id]);
    await conn.query("INSERT INTO project_assignments (project_id, user_id, role) VALUES (?, ?, 'architect')", [project.id, proposal.architect_id]);
    return { proposal, project, others };
  });

  await notify(proposal.architect_id, 'Design proposal accepted', `Your design proposal for "${project.title}" was accepted.`, 'design', '/architect/assigned');
  for (const o of others) {
    await notify(o.architect_id, 'Design proposal not selected', `Another architect was chosen for "${project.title}".`, 'design', '/architect/proposals');
  }
  res.json({ message: 'Design proposal accepted. Architect assigned.' });
});

// PATCH /design-proposals/:id/reject  (client owner)
exports.rejectProposal = asyncHandler(async (req, res) => {
  const [[row]] = await pool.query(
    `SELECT dp.*, p.client_id, p.title AS project_title FROM design_proposals dp
     JOIN projects p ON p.id = dp.project_id WHERE dp.id = ?`,
    [toInt(req.params.id)]
  );
  if (!row) throw new ApiError(404, 'Design proposal not found');
  if (row.client_id !== req.user.id) throw new ApiError(403, 'Only the project owner can reject design proposals');
  if (row.status !== 'pending') throw new ApiError(400, `This proposal is already ${row.status}`);
  await pool.query("UPDATE design_proposals SET status = 'rejected' WHERE id = ?", [row.id]);
  await notify(row.architect_id, 'Design proposal rejected', `Your design proposal for "${row.project_title}" was rejected.`, 'design', '/architect/proposals');
  res.json({ message: 'Design proposal rejected' });
});

// PATCH /design-proposals/:id/withdraw  (architect)
exports.withdrawProposal = asyncHandler(async (req, res) => {
  const [[row]] = await pool.query('SELECT * FROM design_proposals WHERE id = ?', [toInt(req.params.id)]);
  if (!row) throw new ApiError(404, 'Design proposal not found');
  if (row.architect_id !== req.user.id) throw new ApiError(403, 'This is not your proposal');
  if (row.status !== 'pending') throw new ApiError(400, `A ${row.status} proposal cannot be withdrawn`);
  await pool.query("UPDATE design_proposals SET status = 'withdrawn' WHERE id = ?", [row.id]);
  res.json({ message: 'Design proposal withdrawn' });
});

// GET /architect/clients  - clients of the projects assigned to this architect
exports.clients = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.city, cp.organization,
            COUNT(p.id) AS project_count, GROUP_CONCAT(p.title ORDER BY p.created_at SEPARATOR ', ') AS projects
     FROM projects p JOIN users u ON u.id = p.client_id
     LEFT JOIN client_profiles cp ON cp.user_id = u.id
     WHERE p.architect_id = ? GROUP BY u.id, u.name, u.email, u.phone, u.city, cp.organization ORDER BY u.name`,
    [req.user.id]
  );
  res.json({ clients: rows });
});
