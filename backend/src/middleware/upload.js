const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { ApiError } = require('../utils/helpers');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOC_TYPES = [
  ...IMAGE_TYPES,
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream', // .dwg and similar CAD files
];

const make = (types, maxMb, message) =>
  multer({
    storage,
    limits: { fileSize: maxMb * 1024 * 1024, files: 6 },
    fileFilter: (req, file, cb) =>
      types.includes(file.mimetype) ? cb(null, true) : cb(new ApiError(400, message)),
  });

const imageUpload = make(IMAGE_TYPES, 5, 'Only JPG, PNG or WEBP images up to 5 MB are allowed');
const documentUpload = make(DOC_TYPES, 15, 'Unsupported file type. Upload images, PDF, Word, ZIP or CAD files up to 15 MB');

/** Remove uploaded files (used when a request fails after upload). */
const removeFiles = (files = []) =>
  files.forEach((f) => fs.unlink(f.path, () => {}));

module.exports = { imageUpload, documentUpload, removeFiles, UPLOAD_DIR };
