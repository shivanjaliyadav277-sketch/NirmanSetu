const multer = require('multer');
const { NODE_ENV } = require('../config/env');
const { removeFiles } = require('./upload');

const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (req.files && req.files.length) removeFiles(req.files); // don't keep uploads from failed requests

  let status = err.status || 500;
  let message = err.message || 'Something went wrong';

  if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : `Upload error: ${err.message}`;
  } else if (err.code === 'ER_DUP_ENTRY') {
    status = 409;
    message = 'This record already exists';
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    status = 409;
    message = 'This record is linked to other data and cannot be changed this way';
  } else if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST') {
    status = 503;
    message = 'Database is unavailable. Please try again shortly.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body';
  }

  if (status >= 500) console.error('[error]', err);

  res.status(status).json({
    message: status >= 500 && NODE_ENV === 'production' ? 'Internal server error' : message,
    ...(err.errors ? { errors: err.errors } : {}),
  });
};

module.exports = { notFound, errorHandler };
