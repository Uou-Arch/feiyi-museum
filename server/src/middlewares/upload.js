const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config');
const { AppError, CODES } = require('../utils/response');

const ROOT = path.resolve(process.cwd(), config.upload.dir);
const ITEM_CODE_RE = /^H\d{3}$/;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const code = ITEM_CODE_RE.test(req.body.itemCode || req.query.itemCode || '')
      ? (req.body.itemCode || req.query.itemCode)
      : 'misc';
    try {
      cb(null, ensureDir(path.join(ROOT, code)));
    } catch (e) {
      cb(e);
    }
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxSize, files: 1 },
  fileFilter(req, file, cb) {
    if (!config.upload.allowMime.includes(file.mimetype)) {
      return cb(new AppError(CODES.UPLOAD_TYPE, '仅支持 jpg/png/webp 图片、mp3/wav 音频、mp4 视频', 415));
    }
    cb(null, true);
  }
});

/** 绝对路径 → 存库用的相对路径 */
function toRelative(absPath) {
  return path.relative(ROOT, absPath).split(path.sep).join('/');
}

module.exports = { upload, ROOT, toRelative, ensureDir };
