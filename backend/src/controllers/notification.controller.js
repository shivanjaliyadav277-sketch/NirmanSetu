const { pool } = require('../config/db');
const { ApiError, asyncHandler, toInt } = require('../utils/helpers');

// GET /notifications  (?unread=1)
exports.list = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unread === '1';
  const [rows] = await pool.query(
    `SELECT id, title, message, type, link, is_read, created_at FROM notifications
     WHERE user_id = ? ${unreadOnly ? 'AND is_read = 0' : ''} ORDER BY id DESC LIMIT 100`,
    [req.user.id]
  );
  const [[{ unread }]] = await pool.query('SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = 0', [
    req.user.id,
  ]);
  res.json({ notifications: rows.map((n) => ({ ...n, is_read: !!n.is_read })), unread });
});

// PATCH /notifications/:id/read
exports.markRead = asyncHandler(async (req, res) => {
  const [r] = await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [
    toInt(req.params.id),
    req.user.id,
  ]);
  if (!r.affectedRows) throw new ApiError(404, 'Notification not found');
  res.json({ message: 'Marked as read' });
});

// PATCH /notifications/read-all
exports.markAllRead = asyncHandler(async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [req.user.id]);
  res.json({ message: 'All notifications marked as read' });
});
