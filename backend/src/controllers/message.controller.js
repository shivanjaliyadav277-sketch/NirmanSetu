const { pool } = require('../config/db');
const { ApiError, asyncHandler, notify, toInt } = require('../utils/helpers');

// GET /messages/conversations - one row per person you have chatted with, newest first
exports.conversations = asyncHandler(async (req, res) => {
  const me = req.user.id;
  const [rows] = await pool.query(
    `SELECT u.id AS user_id, u.name, u.role, m.content AS last_message, m.created_at AS last_at,
            (SELECT COUNT(*) FROM messages x WHERE x.sender_id = u.id AND x.receiver_id = ? AND x.is_read = 0) AS unread
     FROM users u
     JOIN messages m ON m.id = (
       SELECT MAX(id) FROM messages
       WHERE (sender_id = ? AND receiver_id = u.id) OR (sender_id = u.id AND receiver_id = ?))
     WHERE u.id <> ?
     ORDER BY m.id DESC`,
    [me, me, me, me]
  );
  res.json({ conversations: rows });
});

// GET /messages/:userId - full thread with one person (marks their messages as read)
exports.thread = asyncHandler(async (req, res) => {
  const me = req.user.id;
  const other = toInt(req.params.userId);
  const [[user]] = await pool.query('SELECT id, name, role FROM users WHERE id = ?', [other]);
  if (!user) throw new ApiError(404, 'User not found');

  await pool.query('UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0', [other, me]);
  const [rows] = await pool.query(
    `SELECT id, sender_id, receiver_id, content, created_at FROM messages
     WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
     ORDER BY id ASC LIMIT 500`,
    [me, other, other, me]
  );
  res.json({ user, messages: rows });
});

// POST /messages  { receiver_id, content }
exports.send = asyncHandler(async (req, res) => {
  const { receiver_id, content } = req.body;
  if (receiver_id === req.user.id) throw new ApiError(400, 'You cannot message yourself');
  const [[receiver]] = await pool.query('SELECT id, is_active FROM users WHERE id = ?', [receiver_id]);
  if (!receiver || !receiver.is_active) throw new ApiError(404, 'Recipient not found');

  const [r] = await pool.query('INSERT INTO messages (sender_id, receiver_id, content) VALUES (?,?,?)', [
    req.user.id,
    receiver_id,
    content,
  ]);
  await notify(receiver_id, 'New message', `${req.user.name} sent you a message.`, 'message', '/messages');
  const [rows] = await pool.query('SELECT id, sender_id, receiver_id, content, created_at FROM messages WHERE id = ?', [r.insertId]);
  res.status(201).json({ message: 'Message sent', data: rows[0] });
});
