const { pool, withTransaction } = require('../config/db');
const { ApiError, asyncHandler, notify, toInt } = require('../utils/helpers');

const OPEN_STATUSES = ['Pending', 'Proposal Received'];

/** If no pending proposals are left, an open project goes back to "Pending". */
async function revertIfNoPending(conn, projectId) {
  const [[{ n }]] = await conn.query(
    "SELECT COUNT(*) AS n FROM proposals WHERE project_id = ? AND status = 'pending'",
    [projectId]
  );
  if (n === 0) {
    await conn.query("UPDATE projects SET status = 'Pending' WHERE id = ? AND status = 'Proposal Received'", [projectId]);
  }
}

// POST /projects/:id/proposals  (contractor)
exports.submit = asyncHandler(async (req, res) => {
  const { proposed_budget, duration_days, work_description, additional_details } = req.body;
  const projectId = toInt(req.params.id);

  const { project, proposalId } = await withTransaction(async (conn) => {
    const [[project]] = await conn.query(
      'SELECT id, client_id, title, status, contractor_id FROM projects WHERE id = ? FOR UPDATE',
      [projectId]
    );
    if (!project) throw new ApiError(404, 'Project not found');
    if (!OPEN_STATUSES.includes(project.status) || project.contractor_id) {
      throw new ApiError(400, 'This project is no longer accepting proposals');
    }

    const [existing] = await conn.query('SELECT id FROM proposals WHERE project_id = ? AND contractor_id = ?', [
      projectId,
      req.user.id,
    ]);
    if (existing.length) throw new ApiError(409, 'You have already submitted a proposal for this project');

    const [r] = await conn.query(
      `INSERT INTO proposals (project_id, contractor_id, proposed_budget, duration_days, work_description, additional_details)
       VALUES (?,?,?,?,?,?)`,
      [projectId, req.user.id, proposed_budget, duration_days, work_description, additional_details || null]
    );
    await conn.query("UPDATE projects SET status = 'Proposal Received' WHERE id = ? AND status = 'Pending'", [projectId]);
    return { project, proposalId: r.insertId };
  });

  await notify(
    project.client_id,
    'New proposal received',
    `${req.user.name} sent a proposal for "${project.title}".`,
    'proposal',
    '/client/proposals'
  );

  const [rows] = await pool.query('SELECT * FROM proposals WHERE id = ?', [proposalId]);
  res.status(201).json({ message: 'Proposal submitted successfully', proposal: rows[0] });
});

// GET /projects/:id/proposals  (client owner, admin)
exports.listForProject = asyncHandler(async (req, res) => {
  const [[project]] = await pool.query('SELECT id, client_id FROM projects WHERE id = ?', [req.params.id]);
  if (!project) throw new ApiError(404, 'Project not found');
  if (req.user.role !== 'admin' && project.client_id !== req.user.id) {
    throw new ApiError(403, 'Only the project owner can view its proposals');
  }

  const [rows] = await pool.query(
    `SELECT pr.*, u.name AS contractor_name, u.city AS contractor_city, u.is_verified AS contractor_verified,
            cp.company_name, cp.specialization, cp.experience_years
     FROM proposals pr
     JOIN users u ON u.id = pr.contractor_id
     LEFT JOIN contractor_profiles cp ON cp.user_id = u.id
     WHERE pr.project_id = ?
     ORDER BY pr.created_at DESC`,
    [project.id]
  );
  res.json({ proposals: rows.map((r) => ({ ...r, contractor_verified: !!r.contractor_verified })) });
});

// GET /proposals/mine  (contractor)  optional ?status=pending|accepted|rejected|withdrawn
exports.listMine = asyncHandler(async (req, res) => {
  const params = [req.user.id];
  let extra = '';
  if (['pending', 'accepted', 'rejected', 'withdrawn'].includes(req.query.status)) {
    extra = 'AND pr.status = ?';
    params.push(req.query.status);
  }
  const [rows] = await pool.query(
    `SELECT pr.*, p.title AS project_title, p.location AS project_location, p.budget AS project_budget,
            p.status AS project_status, p.progress AS project_progress
     FROM proposals pr JOIN projects p ON p.id = pr.project_id
     WHERE pr.contractor_id = ? ${extra}
     ORDER BY pr.created_at DESC`,
    params
  );
  res.json({ proposals: rows });
});

// PATCH /proposals/:id/accept  (client owner)
// One transaction: accept this proposal, reject the others, assign the contractor, approve the project.
exports.accept = asyncHandler(async (req, res) => {
  const id = toInt(req.params.id);

  const { proposal, project, others } = await withTransaction(async (conn) => {
    const [[proposal]] = await conn.query('SELECT * FROM proposals WHERE id = ? FOR UPDATE', [id]);
    if (!proposal) throw new ApiError(404, 'Proposal not found');
    const [[project]] = await conn.query('SELECT * FROM projects WHERE id = ? FOR UPDATE', [proposal.project_id]);

    if (project.client_id !== req.user.id) throw new ApiError(403, 'Only the project owner can accept proposals');
    if (proposal.status !== 'pending') throw new ApiError(400, `This proposal is already ${proposal.status}`);
    if (!OPEN_STATUSES.includes(project.status) || project.contractor_id) {
      throw new ApiError(400, 'A contractor has already been assigned to this project');
    }

    const [others] = await conn.query(
      "SELECT contractor_id FROM proposals WHERE project_id = ? AND id <> ? AND status = 'pending'",
      [project.id, id]
    );

    await conn.query("UPDATE proposals SET status = 'accepted' WHERE id = ?", [id]);
    await conn.query("UPDATE proposals SET status = 'rejected' WHERE project_id = ? AND id <> ? AND status = 'pending'", [
      project.id,
      id,
    ]);
    await conn.query(
      "UPDATE projects SET contractor_id = ?, agreed_budget = ?, status = 'Approved' WHERE id = ?",
      [proposal.contractor_id, proposal.proposed_budget, project.id]
    );
    await conn.query("INSERT INTO project_assignments (project_id, user_id, role) VALUES (?, ?, 'contractor')", [
      project.id,
      proposal.contractor_id,
    ]);
    return { proposal, project, others };
  });

  await notify(proposal.contractor_id, 'Proposal accepted', `Your proposal for "${project.title}" was accepted. You can start work.`, 'proposal', '/contractor/projects');
  await Promise.all(
    others.map((o) =>
      notify(o.contractor_id, 'Proposal not selected', `Another contractor was selected for "${project.title}".`, 'proposal', '/contractor/proposals')
    )
  );

  const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [project.id]);
  res.json({ message: 'Proposal accepted. Contractor assigned to the project.', project: rows[0] });
});

// PATCH /proposals/:id/reject  (client owner)
exports.reject = asyncHandler(async (req, res) => {
  const id = toInt(req.params.id);

  const { proposal, project } = await withTransaction(async (conn) => {
    const [[proposal]] = await conn.query('SELECT * FROM proposals WHERE id = ? FOR UPDATE', [id]);
    if (!proposal) throw new ApiError(404, 'Proposal not found');
    const [[project]] = await conn.query('SELECT * FROM projects WHERE id = ? FOR UPDATE', [proposal.project_id]);

    if (project.client_id !== req.user.id) throw new ApiError(403, 'Only the project owner can reject proposals');
    if (proposal.status !== 'pending') throw new ApiError(400, `This proposal is already ${proposal.status}`);

    await conn.query("UPDATE proposals SET status = 'rejected' WHERE id = ?", [id]);
    await revertIfNoPending(conn, project.id);
    return { proposal, project };
  });

  await notify(proposal.contractor_id, 'Proposal rejected', `Your proposal for "${project.title}" was not accepted.`, 'proposal', '/contractor/proposals');
  res.json({ message: 'Proposal rejected' });
});

// PATCH /proposals/:id/withdraw  (contractor who sent it)
exports.withdraw = asyncHandler(async (req, res) => {
  const id = toInt(req.params.id);

  const { project } = await withTransaction(async (conn) => {
    const [[proposal]] = await conn.query('SELECT * FROM proposals WHERE id = ? FOR UPDATE', [id]);
    if (!proposal) throw new ApiError(404, 'Proposal not found');
    if (proposal.contractor_id !== req.user.id) throw new ApiError(403, 'You can only withdraw your own proposals');
    if (proposal.status !== 'pending') throw new ApiError(400, `This proposal is already ${proposal.status}`);

    const [[project]] = await conn.query('SELECT id, client_id, title FROM projects WHERE id = ? FOR UPDATE', [proposal.project_id]);
    await conn.query("UPDATE proposals SET status = 'withdrawn' WHERE id = ?", [id]);
    await revertIfNoPending(conn, project.id);
    return { project };
  });

  await notify(project.client_id, 'Proposal withdrawn', `${req.user.name} withdrew their proposal for "${project.title}".`, 'proposal', '/client/proposals');
  res.json({ message: 'Proposal withdrawn' });
});
