const { pool } = require('../config/db');
const { ApiError, asyncHandler } = require('../utils/helpers');

const countMap = (rows, key = 'status') => Object.fromEntries(rows.map((r) => [r[key], r.count]));

async function badges(userId) {
  const [[n]] = await pool.query('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0', [userId]);
  const [[m]] = await pool.query('SELECT COUNT(*) AS c FROM messages WHERE receiver_id = ? AND is_read = 0', [userId]);
  return { unread_notifications: n.c, unread_messages: m.c };
}

const builders = {
  async client(id) {
    const [byStatus] = await pool.query('SELECT status, COUNT(*) AS count FROM projects WHERE client_id = ? GROUP BY status', [id]);
    const [[pend]] = await pool.query(
      "SELECT COUNT(*) AS n FROM proposals pr JOIN projects p ON p.id = pr.project_id WHERE p.client_id = ? AND pr.status = 'pending'",
      [id]
    );
    const [[b]] = await pool.query("SELECT COALESCE(SUM(budget),0) AS total FROM projects WHERE client_id = ? AND status <> 'Cancelled'", [id]);
    const [recent] = await pool.query(
      'SELECT id, title, status, progress, budget FROM projects WHERE client_id = ? ORDER BY created_at DESC LIMIT 5',
      [id]
    );
    const counts = countMap(byStatus);
    return {
      stats: {
        total_projects: Object.values(counts).reduce((a, c) => a + c, 0),
        active_projects: (counts['Approved'] || 0) + (counts['In Progress'] || 0),
        completed_projects: counts['Completed'] || 0,
        pending_proposals: pend.n,
        total_budget: b.total,
      },
      status_counts: counts,
      recent_projects: recent,
    };
  },

  async contractor(id) {
    const [prop] = await pool.query('SELECT status, COUNT(*) AS count FROM proposals WHERE contractor_id = ? GROUP BY status', [id]);
    const [[open]] = await pool.query("SELECT COUNT(*) AS n FROM projects WHERE status IN ('Pending','Proposal Received') AND contractor_id IS NULL");
    const [byStatus] = await pool.query('SELECT status, COUNT(*) AS count FROM projects WHERE contractor_id = ? GROUP BY status', [id]);
    const [active] = await pool.query(
      "SELECT id, title, status, progress, location FROM projects WHERE contractor_id = ? AND status IN ('Approved','In Progress') ORDER BY updated_at DESC LIMIT 5",
      [id]
    );
    const counts = countMap(byStatus);
    return {
      stats: {
        open_projects: open.n,
        proposals_sent: prop.reduce((a, r) => a + r.count, 0),
        proposals_accepted: countMap(prop).accepted || 0,
        active_projects: (counts['Approved'] || 0) + (counts['In Progress'] || 0),
        completed_projects: counts['Completed'] || 0,
      },
      proposal_counts: countMap(prop),
      active_projects: active,
    };
  },

  async government(id, user) {
    if (!user.is_verified) throw new ApiError(403, 'Your officer account is awaiting verification by the administrator.');
    return governmentOrAdminStats();
  },

  async admin() {
    const [roles] = await pool.query("SELECT role, COUNT(*) AS count FROM users WHERE role <> 'admin' GROUP BY role");
    const [byStatus] = await pool.query('SELECT status, COUNT(*) AS count FROM projects GROUP BY status');
    const [[pv]] = await pool.query("SELECT COUNT(*) AS n FROM users WHERE is_verified = 0 AND role <> 'admin'");
    const [[oc]] = await pool.query("SELECT COUNT(*) AS n FROM complaints WHERE status IN ('open','in_review')");
    const [recent] = await pool.query("SELECT id, name, role, is_verified, created_at FROM users WHERE role <> 'admin' ORDER BY id DESC LIMIT 6");
    const rc = countMap(roles, 'role');
    return {
      stats: {
        total_users: Object.values(rc).reduce((a, c) => a + c, 0),
        total_projects: byStatus.reduce((a, r) => a + r.count, 0),
        total_contractors: rc.contractor || 0,
        total_workers: rc.worker || 0,
        total_suppliers: rc.supplier || 0,
        total_architects: rc.architect || 0,
        pending_verifications: pv.n,
        open_complaints: oc.n,
      },
      role_counts: rc,
      status_counts: countMap(byStatus),
      recent_users: recent.map((u) => ({ ...u, is_verified: !!u.is_verified })),
    };
  },

  async architect(id) {
    const [[a]] = await pool.query('SELECT COUNT(*) AS n FROM projects WHERE architect_id = ?', [id]);
    const [[d]] = await pool.query('SELECT COUNT(*) AS n FROM design_documents WHERE architect_id = ?', [id]);
    const [[p]] = await pool.query('SELECT COUNT(*) AS n FROM design_proposals WHERE architect_id = ?', [id]);
    return { stats: { assigned_projects: a.n, documents: d.n, design_proposals: p.n } };
  },

  async worker(id) {
    const [apps] = await pool.query('SELECT status, COUNT(*) AS count FROM work_applications WHERE worker_id = ? GROUP BY status', [id]);
    const [[o]] = await pool.query("SELECT COUNT(*) AS n FROM work_openings WHERE status = 'open'");
    const c = countMap(apps);
    return { stats: { open_work: o.n, applications: apps.reduce((a, r) => a + r.count, 0), accepted: c.accepted || 0 }, application_counts: c };
  },

  async supplier(id) {
    const [[m]] = await pool.query('SELECT COUNT(*) AS n FROM materials WHERE supplier_id = ? AND is_active = 1', [id]);
    const [ord] = await pool.query('SELECT status, COUNT(*) AS count FROM orders WHERE supplier_id = ? GROUP BY status', [id]);
    const c = countMap(ord);
    return { stats: { products: m.n, orders: ord.reduce((a, r) => a + r.count, 0), new_requests: c.requested || 0 }, order_counts: c };
  },
};

async function governmentOrAdminStats() {
  const [byStatus] = await pool.query("SELECT status, COUNT(*) AS count FROM projects WHERE status <> 'Cancelled' GROUP BY status");
  const [[t]] = await pool.query("SELECT COALESCE(SUM(budget),0) AS budget, COALESCE(ROUND(AVG(progress)),0) AS avg_progress FROM projects WHERE status <> 'Cancelled'");
  const [[ins]] = await pool.query("SELECT COUNT(*) AS total, COALESCE(SUM(result <> 'passed'),0) AS flagged FROM inspection_records");
  const [[late]] = await pool.query(
    "SELECT COUNT(*) AS n FROM projects WHERE status IN ('Approved','In Progress') AND expected_end_date < CURDATE()"
  );
  const [recent] = await pool.query(
    "SELECT id, title, location, status, progress, budget FROM projects WHERE status <> 'Cancelled' ORDER BY updated_at DESC LIMIT 6"
  );
  const counts = countMap(byStatus);
  return {
    stats: {
      registered_projects: Object.values(counts).reduce((a, c) => a + c, 0),
      in_progress: counts['In Progress'] || 0,
      completed: counts['Completed'] || 0,
      delayed: late.n,
      total_budget: t.budget,
      average_progress: t.avg_progress,
      inspections: ins.total,
      flagged_inspections: Number(ins.flagged),
    },
    status_counts: counts,
    recent_projects: recent,
  };
}

// GET /dashboard - numbers for the logged-in user's role
exports.get = asyncHandler(async (req, res) => {
  const build = builders[req.user.role];
  const data = await build(req.user.id, req.user);
  res.json({ role: req.user.role, ...data, ...(await badges(req.user.id)) });
});
