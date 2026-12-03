'use strict';

const multer = require('multer');

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'application/pdf',
  'text/csv',
  'text/plain',
  'application/vnd.ms-excel',
  'application/octet-stream', // some browsers send CSV as this
]);

const MAX_FILE_MB = Number(process.env.MAX_FILE_MB) || 10;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_MB * 1024 * 1024,
    files: 1,
  },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error(`File type not allowed: ${file.mimetype}`));
    }
    return cb(null, true);
  },
});

module.exports = { upload, ALLOWED_MIME, MAX_FILE_MB };
