const { query } = require('../config/db');
const { ok, AppError, CODES } = require('../utils/response');
const { requireString, toInt, parsePage } = require('../utils/validate');
const { writeAuditLog } = require('../utils/audit');
const { toRelative } = require('../middlewares/upload');

const UPLOAD_PREFIX = '/uploads/heritage/';
const ROLES = ['cover', 'gallery', 'narration', 'avatar_frame', 'avatar_video'];

/** GET /admin/media-assets */
async function list(req, res, next) {
  try {
    const { page, pageSize, offset } = parsePage(req.query, { defaultSize: 20 });
    const where = ['1 = 1'];
    const params = [];
    if (req.query.itemId) {
      where.push('item_id = ?');
      params.push(toInt(req.query.itemId, 'itemId'));
    }
    if (req.query.role && ROLES.includes(req.query.role)) {
      where.push('media_role = ?');
      params.push(req.query.role);
    }
    const whereSql = where.join(' AND ');
    const totalRows = await query(`SELECT COUNT(*) AS total FROM media_assets WHERE ${whereSql}`, params);
    const rows = await query(
      `SELECT id, item_id, file_path, file_type, media_role, is_ai, ai_platform, prompt_id,
              width, height, duration, sort_no, remark
       FROM media_assets WHERE ${whereSql} ORDER BY item_id ASC, sort_no ASC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );
    return ok(res, {
      list: rows.map((r) => ({ ...r, url: UPLOAD_PREFIX + r.file_path })),
      total: totalRows[0].total,
      page,
      pageSize
    });
  } catch (err) {
    next(err);
  }
}

/** POST /admin/media-assets */
async function create(req, res, next) {
  try {
    const itemId = toInt(req.body.item_id, 'item_id');
    const filePath = requireString(req.body.file_path, '文件路径', 1, 255);
    const fileType = requireString(req.body.file_type, '文件类型', 3, 10);
    const mediaRole = requireString(req.body.media_role, '素材角色', 3, 20);
    if (!['image', 'audio', 'video'].includes(fileType)) throw new AppError(CODES.PARAM_INVALID, 'file_type 只能是 image/audio/video');
    if (!ROLES.includes(mediaRole)) throw new AppError(CODES.PARAM_INVALID, `media_role 只能是 ${ROLES.join('/')}`);

    const isAi = req.body.is_ai === undefined ? 1 : toInt(req.body.is_ai, 'is_ai', { min: 0, max: 1 });
    const promptId = (req.body.prompt_id || '').toString().slice(0, 40) || null;
    // AI 素材必须能追溯到提示词，这是合规留痕的硬要求
    if (isAi === 1 && !promptId) throw new AppError(CODES.PARAM_INVALID, 'AI 素材必须填写 prompt_id（提示词台账编号）');

    const items = await query('SELECT id FROM heritage_items WHERE id = ? AND deleted_at IS NULL LIMIT 1', [itemId]);
    if (!items.length) throw new AppError(CODES.NOT_FOUND, '项目不存在', 404);
    if (promptId) {
      const p = await query('SELECT prompt_key FROM ai_prompts WHERE prompt_key = ? LIMIT 1', [promptId]);
      if (!p.length) throw new AppError(CODES.NOT_FOUND, '提示词台账中没有该编号', 404);
    }

    const result = await query(
      `INSERT INTO media_assets
       (item_id, file_path, file_type, media_role, is_ai, ai_platform, prompt_id, width, height, duration, sort_no, remark)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        itemId, filePath, fileType, mediaRole, isAi,
        (req.body.ai_platform || '').toString().slice(0, 60) || null,
        promptId,
        req.body.width ? toInt(req.body.width, 'width', { min: 1, max: 10000 }) : null,
        req.body.height ? toInt(req.body.height, 'height', { min: 1, max: 10000 }) : null,
        (req.body.duration || '').toString().slice(0, 16) || null,
        req.body.sort_no === undefined ? 10 : toInt(req.body.sort_no, 'sort_no', { min: 0, max: 9999 }),
        (req.body.remark || '').toString().slice(0, 200)
      ]
    );
    await writeAuditLog(req, 'media.create', 'media_asset', result.insertId, `${mediaRole} ${filePath}`);
    return ok(res, { id: result.insertId }, '素材已登记');
  } catch (err) {
    next(err);
  }
}

/** PUT /admin/media-assets/:id */
async function update(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query('SELECT id FROM media_assets WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '素材不存在', 404);

    const fields = [];
    const params = [];
    if (req.body.media_role !== undefined) {
      if (!ROLES.includes(req.body.media_role)) throw new AppError(CODES.PARAM_INVALID, 'media_role 不合法');
      fields.push('media_role = ?'); params.push(req.body.media_role);
    }
    if (req.body.sort_no !== undefined) { fields.push('sort_no = ?'); params.push(toInt(req.body.sort_no, 'sort_no', { min: 0, max: 9999 })); }
    if (req.body.is_ai !== undefined) { fields.push('is_ai = ?'); params.push(toInt(req.body.is_ai, 'is_ai', { min: 0, max: 1 })); }
    if (req.body.prompt_id !== undefined) { fields.push('prompt_id = ?'); params.push(String(req.body.prompt_id).slice(0, 40) || null); }
    if (req.body.remark !== undefined) { fields.push('remark = ?'); params.push(String(req.body.remark).slice(0, 200)); }
    if (!fields.length) throw new AppError(CODES.PARAM_INVALID, '没有需要更新的字段');

    params.push(id);
    await query(`UPDATE media_assets SET ${fields.join(', ')} WHERE id = ?`, params);
    await writeAuditLog(req, 'media.update', 'media_asset', id, `更新 ${fields.length} 个字段`);
    return ok(res, { id }, '已保存');
  } catch (err) {
    next(err);
  }
}

/** DELETE /admin/media-assets/:id */
async function remove(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query('SELECT id FROM media_assets WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '素材不存在', 404);
    await query('DELETE FROM media_assets WHERE id = ?', [id]);
    await writeAuditLog(req, 'media.remove', 'media_asset', id, '删除素材登记记录');
    return ok(res, { id }, '已删除');
  } catch (err) {
    next(err);
  }
}

/** POST /admin/uploads —— 只落文件，登记信息走 media-assets */
async function uploadFile(req, res, next) {
  try {
    if (!req.file) throw new AppError(CODES.PARAM_INVALID, '没有收到文件');
    const rel = toRelative(req.file.path);
    return ok(res, {
      file_path: rel,
      url: UPLOAD_PREFIX + rel,
      size: req.file.size,
      mime: req.file.mimetype
    }, '上传成功，请调用素材登记接口写入数据库');
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove, uploadFile };
