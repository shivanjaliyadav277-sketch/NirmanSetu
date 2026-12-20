const fs = require('fs');
const path = require('path');
const { pool, withTransaction } = require('../config/db');
const { ApiError, asyncHandler, notify, PROJECT_STATUSES, toInt, like } = require('../utils/helpers');
const { removeFiles, UPLOAD_DIR } = require('../middleware/upload');

const BASE_SELECT = `
  SELECT p.*,
    cl.name AS client_name, cl.email AS client_email,
    co.name AS contractor_name, cp.company_name AS contractor_company,
    ar.name AS architect_name,
    (SELECT COUNT(*) FROM proposals pr WHERE pr.project_id = p.id) AS proposal_count
  FROM projects p
  JOIN users cl ON cl.id = p.client_id
  LEFT JOIN users co ON co.id = p.contractor_id
  LEFT JOIN contractor_profiles cp ON cp.user_id = p.contractor_id
  LEFT JOIN users ar ON ar.id = p.architect_id`;

async function attachImages(projects) {
  if (!projects.length) return projects;
  const ids = projects.map((p) => p.id);
  const [imgs] = await pool.query('SELECT project_id, image_path FROM project_images WHERE project_id IN (?)', [ids]);
  const map = {};
  imgs.forEach((i) => (map[i.project_id] ||= []).push(`/uploads/${i.image_path}`));
  return projects.map((p) => ({ ...p, images: map[p.id] || [] }));
}

/** Can this user see this project? */
async function canView(user, project) {
  if (user.role === 'admin') return true;
  if (user.role === 'government') return user.is_verified;
  if (user.role === 'client') return project.client_id === user.id;
  if (user.role === 'contractor') {
    if (project.contractor_id === user.id) return true;
    if (project.status === 'Pending' || project.status === 'Proposal Received') return true; // open for bidding
    const [r] = await pool.query('SELECT 1 FROM proposals WHERE project_id=? AND contractor_id=?', [project.id, user.id]);
    return r.length > 0;
  }
  if (user.role === 'worker' || user.role === 'supplier') return ['Approved', 'In Progress'].includes(project.status);
  if (user.role === 'architect') return project.architect_id === user.id || ['Pending', 'Proposal Received', 'Approved', 'In Progress'].includes(project.status);
  return false;
}

async function getProjectOrFail(id) {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE p.id = ?`, [id]);
  if (!rows[0]) throw new ApiError(404, 'Project not found');
  return rows[0];
}

// GET /projects  — role-aware list with filters
// query: scope=mine|open|assigned|all, status, type, q, page, limit
exports.list = asyncHandler(async (req, res) => {
  const { role, id, is_verified } = req.user;
  const { scope, status, type, q } = req.query;
  const where = [];
  const params = [];

  if (role === 'client') {
    where.push('p.client_id = ?');
    params.push(id);
  } else if (role === 'contractor') {
    if (scope === 'open') {
      where.push("p.status IN ('Pending','Proposal Received')");
      where.push('p.contractor_id IS NULL');
    } else {
      where.push('p.contractor_id = ?');
      params.push(id);
    }
  } else if (role === 'architect') {
    if (scope === 'assigned') {
      where.push('p.architect_id = ?');
      params.push(id);
    } else {
      where.push("p.status IN ('Pending','Proposal Received','Approved','In Progress')");
    }
  } else if (role === 'government') {
    if (!is_verified) throw new ApiError(403, 'Your officer account is awaiting verification by the administrator.');
  } else if (role === 'worker' || role === 'supplier') {
    // Workers/suppliers only see projects that have an assigned contractor and are underway
    where.push("p.status IN ('Approved','In Progress')");
  }

  if (status && PROJECT_STATUSES.includes(status)) {
    where.push('p.status = ?');
    params.push(status);
  }
  if (type) {
    where.push('p.project_type = ?');
    params.push(type);
  }
  if (q) {
    where.push('(p.title LIKE ? OR p.location LIKE ? OR p.description LIKE ?)');
    params.push(like(q), like(q), like(q));
  }

  const limit = Math.min(toInt(req.query.limit, 50), 100);
  const page = Math.max(toInt(req.query.page, 1), 1);
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM projects p ${clause}`, params);
  const [rows] = await pool.query(`${BASE_SELECT} ${clause} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`, [
    ...params,
    limit,
    (page - 1) * limit,
  ]);

  res.json({ projects: await attachImages(rows), total, page, limit });
});

// GET /projects/:id
exports.get = asyncHandler(async (req, res) => {
  const project = await getProjectOrFail(req.params.id);
  if (!(await canView(req.user, project))) throw new ApiError(403, 'You do not have access to this project');
  const [withImages] = await attachImages([project]);

  const [progress] = await pool.query(
    `SELECT pp.id, pp.progress_percent, pp.note, pp.created_at, u.name AS updated_by_name
     FROM project_progress pp JOIN users u ON u.id = pp.updated_by
     WHERE pp.project_id = ? ORDER BY pp.created_at DESC, pp.id DESC`,
    [project.id]
  );

  let myProposal = null;
  if (req.user.role === 'contractor') {
    const [r] = await pool.query('SELECT * FROM proposals WHERE project_id=? AND contractor_id=?', [project.id, req.user.id]);
    myProposal = r[0] || null;
  }

  res.json({ project: withImages, progress_history: progress, my_proposal: myProposal });
});

// POST /projects  (client)
exports.create = asyncHandler(async (req, res) => {
  const { title, project_type, location, budget, description, start_date, expected_end_date } = req.body;
  if (expected_end_date < start_date) {
    removeFiles(req.files);
    throw new ApiError(400, 'Expected completion date cannot be before the start date', {
      expected_end_date: 'Must be on or after the start date',
    });
  }

  const id = await withTransaction(async (conn) => {
    const [r] = await conn.query(
      `INSERT INTO projects (client_id, title, project_type, location, budget, description, start_date, expected_end_date)
       VALUES (?,?,?,?,?,?,?,?)`,
      [req.user.id, title, project_type, location, budget, description, start_date, expected_end_date]
    );
    for (const f of req.files || []) {
      await conn.query('INSERT INTO project_images (project_id, image_path) VALUES (?,?)', [r.insertId, f.filename]);
    }
    return r.insertId;
  }).catch((e) => {
    removeFiles(req.files);
    throw e;
  });

  const project = await getProjectOrFail(id);
  const [withImages] = await attachImages([project]);
  res.status(201).json({ message: 'Project posted successfully', project: withImages });
});

// PUT /projects/:id  (client owner, only before work starts)
exports.update = asyncHandler(async (req, res) => {
  const project = await getProjectOrFail(req.params.id);
  if (project.client_id !== req.user.id) throw new ApiError(403, 'Only the project owner can edit this project');
  if (!['Pending', 'Proposal Received'].includes(project.status)) {
    removeFiles(req.files);
    throw new ApiError(400, 'Projects can only be edited before a contractor is approved');
  }
  const { title, project_type, location, budget, description, start_date, expected_end_date } = req.body;
  if (expected_end_date < start_date) {
    removeFiles(req.files);
    throw new ApiError(400, 'Expected completion date cannot be before the start date');
  }

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE projects SET title=?, project_type=?, location=?, budget=?, description=?, start_date=?, expected_end_date=? WHERE id=?`,
      [title, project_type, location, budget, description, start_date, expected_end_date, project.id]
    );
    for (const f of req.files || []) {
      await conn.query('INSERT INTO project_images (project_id, image_path) VALUES (?,?)', [project.id, f.filename]);
    }
  });
  const [withImages] = await attachImages([await getProjectOrFail(project.id)]);
  res.json({ message: 'Project updated', project: withImages });
});

// PATCH /projects/:id/status  (client: cancel; admin: any)
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const project = await getProjectOrFail(req.params.id);
  const isOwner = project.client_id === req.user.id;

  if (req.user.role === 'client') {
    if (!isOwner) throw new ApiError(403, 'Only the project owner can change its status');
    if (status !== 'Cancelled') throw new ApiError(403, 'Clients can only cancel a project. Progress is updated by the contractor.');
    if (['Completed', 'Cancelled'].includes(project.status)) throw new ApiError(400, `Project is already ${project.status}`);
  } else if (req.user.role !== 'admin') {
    throw new ApiError(403, 'Not allowed');
  }

  await withTransaction(async (conn) => {
    await conn.query('UPDATE projects SET status = ? WHERE id = ?', [status, project.id]);
    if (status === 'Cancelled') {
      await conn.query("UPDATE proposals SET status='rejected' WHERE project_id=? AND status='pending'", [project.id]);
    }
  });

  if (project.contractor_id) {
    await notify(project.contractor_id, 'Project status changed', `"${project.title}" is now ${status}.`, 'project', `/contractor/projects`);
  }
  if (!isOwner) await notify(project.client_id, 'Project status changed', `"${project.title}" is now ${status}.`, 'project', '/client/projects');

  res.json({ message: `Project marked as ${status}`, project: await getProjectOrFail(project.id) });
});

// DELETE /projects/:id  (client owner, or admin)
exports.remove = asyncHandler(async (req, res) => {
  const project = await getProjectOrFail(req.params.id);
  if (req.user.role !== 'admin' && project.client_id !== req.user.id) {
    throw new ApiError(403, 'Only the project owner can delete this project');
  }
  if (req.user.role !== 'admin' && !['Pending', 'Proposal Received', 'Cancelled'].includes(project.status)) {
    throw new ApiError(400, 'Active or completed projects cannot be deleted. Cancel the project instead.');
  }
  const [imgs] = await pool.query('SELECT image_path FROM project_images WHERE project_id = ?', [project.id]);
  await pool.query('DELETE FROM projects WHERE id = ?', [project.id]);
  imgs.forEach((i) => fs.unlink(path.join(UPLOAD_DIR, i.image_path), () => {}));
  res.json({ message: 'Project deleted' });
});

// DELETE /projects/:id/images/:imageId (client owner)
exports.removeImage = asyncHandler(async (req, res) => {
  const project = await getProjectOrFail(req.params.id);
  if (project.client_id !== req.user.id) throw new ApiError(403, 'Not allowed');
  const [rows] = await pool.query('SELECT * FROM project_images WHERE id=? AND project_id=?', [req.params.imageId, project.id]);
  if (!rows[0]) throw new ApiError(404, 'Image not found');
  await pool.query('DELETE FROM project_images WHERE id = ?', [rows[0].id]);
  fs.unlink(path.join(UPLOAD_DIR, rows[0].image_path), () => {});
  res.json({ message: 'Image removed' });
});

exports.getProjectOrFail = getProjectOrFail;
exports.canView = canView;
exports.BASE_SELECT = BASE_SELECT;
exports.attachImages = attachImages;
