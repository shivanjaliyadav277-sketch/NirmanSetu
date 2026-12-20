const { ApiError } = require('../utils/helpers');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * validate({ field: { label, required, type, min, max, minLen, maxLen, in, pattern, message } })
 * type: 'string' | 'email' | 'number' | 'int' | 'date' | 'phone'
 * Trims strings, coerces numbers and rejects with a 400 + per-field error map.
 */
const validate = (rules) => (req, res, next) => {
  const errors = {};
  const body = req.body || {};

  for (const [field, rule] of Object.entries(rules)) {
    const label = rule.label || field;
    let value = body[field];
    if (typeof value === 'string') value = value.trim();
    const empty = value === undefined || value === null || value === '';

    if (empty) {
      if (rule.required) errors[field] = `${label} is required`;
      else if (rule.type === 'number' || rule.type === 'int') delete body[field];
      continue;
    }

    switch (rule.type) {
      case 'email':
        if (!EMAIL_RE.test(value)) errors[field] = 'Enter a valid email address';
        else value = value.toLowerCase();
        break;
      case 'phone':
        if (!/^[+0-9()\-\s]{7,20}$/.test(value)) errors[field] = 'Enter a valid phone number';
        break;
      case 'number':
      case 'int': {
        const n = Number(value);
        if (!Number.isFinite(n)) errors[field] = `${label} must be a number`;
        else if (rule.type === 'int' && !Number.isInteger(n)) errors[field] = `${label} must be a whole number`;
        else if (rule.min !== undefined && n < rule.min) errors[field] = `${label} must be at least ${rule.min}`;
        else if (rule.max !== undefined && n > rule.max) errors[field] = `${label} must be at most ${rule.max}`;
        else value = n;
        break;
      }
      case 'date':
        if (!DATE_RE.test(value) || Number.isNaN(Date.parse(value))) errors[field] = `${label} must be a valid date (YYYY-MM-DD)`;
        break;
      default:
        value = String(value);
    }

    if (!errors[field] && typeof value === 'string') {
      if (rule.minLen && value.length < rule.minLen) errors[field] = `${label} must be at least ${rule.minLen} characters`;
      else if (rule.maxLen && value.length > rule.maxLen) errors[field] = `${label} must be at most ${rule.maxLen} characters`;
      else if (rule.pattern && !rule.pattern.test(value)) errors[field] = rule.message || `${label} is invalid`;
    }
    if (!errors[field] && rule.in && !rule.in.includes(value)) {
      errors[field] = `${label} must be one of: ${rule.in.join(', ')}`;
    }
    if (!errors[field]) body[field] = value;
  }

  if (Object.keys(errors).length) {
    return next(new ApiError(400, Object.values(errors)[0], errors));
  }
  req.body = body;
  next();
};

module.exports = { validate };
