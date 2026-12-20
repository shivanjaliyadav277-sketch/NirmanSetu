class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const { pool } = require('../config/db');

/** Create a notification (never throws - notifications must not break the main action). */
async function notify(userId, title, message, type = 'info', link = null, conn = pool) {
  try {
    await conn.query(
      'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)',
      [userId, title.slice(0, 160), message.slice(0, 500), type, link]
    );
  } catch (err) {
    console.error('[notify] failed:', err.message);
  }
}

const PROJECT_STATUSES = ['Pending', 'Proposal Received', 'Approved', 'In Progress', 'Completed', 'Cancelled'];

const toInt = (v, def = null) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? def : n;
};

/** Escape % and _ for LIKE queries and wrap in wildcards. */
const like = (s) => `%${String(s).replace(/[\\%_]/g, '\\$&')}%`;

module.exports = { ApiError, asyncHandler, notify, PROJECT_STATUSES, toInt, like };
