const { pool, withTransaction } = require('../config/db');
const { ApiError, asyncHandler, notify, toInt } = require('../utils/helpers');

// POST /projects/:id/progress  (assigned contractor)
// Saves a progress log entry and updates the project, so the client sees the new % immediately.
//   0 < progress < 100  -> status "In Progress"
//   progress = 100      -> status "Completed"
exports.update = asyncHandler(async (req, res) => {
  const { progress_percent, note } = req.body;
  const projectId = toInt(req.params.id);

  const { project, status } = await withTransaction(async (conn) => {
    const [[project]] = await conn.query('SELECT * FROM projects WHERE id = ? FOR UPDATE', [projectId]);
    if (!project) throw new ApiError(404, 'Project not found');
    if (project.contractor_id !== req.user.id) {
      throw new ApiError(403, 'Only the assigned contractor can update progress');
    }
    if (!['Approved', 'In Progress'].includes(project.status)) {
      throw new ApiError(400, `Progress cannot be updated while the project is ${project.status}`);
    }
    if (progress_percent < project.progress) {
      throw new ApiError(400, `Progress cannot go below the current ${project.progress}%`, {
        progress_percent: `Must be at least ${project.progress}`,
      });
    }

    const status = progress_percent >= 100 ? 'Completed' : progress_percent > 0 ? 'In Progress' : project.status;
    await conn.query('INSERT INTO project_progress (project_id, updated_by, progress_percent, note) VALUES (?,?,?,?)', [
      projectId,
      req.user.id,
      progress_percent,
      note || null,
    ]);
    await conn.query('UPDATE projects SET progress = ?, status = ? WHERE id = ?', [progress_percent, status, projectId]);
    return { project, status };
  });

  await notify(
    project.client_id,
    status === 'Completed' ? 'Project completed' : 'Progress updated',
    `"${project.title}" is now ${progress_percent}% complete.`,
    'progress',
    '/client/projects'
  );

  const [rows] = await pool.query('SELECT id, title, status, progress FROM projects WHERE id = ?', [projectId]);
  res.status(201).json({ message: 'Progress updated', project: rows[0] });
});
