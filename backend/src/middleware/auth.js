const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const { pool } = require('../config/db');
const { ApiError, asyncHandler } = require('../utils/helpers');

/** Verifies the Bearer token and loads the *current* user from MySQL. */
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Authentication required. Please log in.');

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (e) {
    throw new ApiError(401, 'Session expired or invalid. Please log in again.');
  }

  const [rows] = await pool.query(
    'SELECT id, name, email, role, is_active, is_verified FROM users WHERE id = ?',
    [payload.id]
  );
  const user = rows[0];
  if (!user) throw new ApiError(401, 'Account no longer exists.');
  if (!user.is_active) throw new ApiError(403, 'Your account has been deactivated. Contact the administrator.');

  req.user = { ...user, is_active: !!user.is_active, is_verified: !!user.is_verified };
  next();
});

/** Restrict a route to one or more roles. */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new ApiError(401, 'Authentication required.'));
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  next();
};

/** Government officers must be verified by an admin before accessing monitoring data. */
const requireVerifiedOfficer = (req, res, next) => {
  if (req.user.role === 'admin') return next();
  if (!req.user.is_verified) {
    return next(new ApiError(403, 'Your officer account is awaiting verification by the administrator.'));
  }
  next();
};

module.exports = { authenticate, authorize, requireVerifiedOfficer };
