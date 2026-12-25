import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { env } from '../config/env.js';
import { badRequest } from '../utils/errors.js';

const dir = env.UPLOAD_DIR;
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

// L'extension vient du type MIME verifie, jamais du nom envoye par le client
// (sinon un fichier .html serait servi tel quel depuis /uploads).
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, dir),
  filename: (_req, file, cb) => {
    cb(null, `${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype in EXTENSIONS) cb(null, true);
    else cb(badRequest('Format non pris en charge (JPEG, PNG ou WebP).', 'UNSUPPORTED_FILE'));
  },
});