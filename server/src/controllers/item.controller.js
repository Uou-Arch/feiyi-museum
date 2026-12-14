const { query, transaction } = require('../config/db');
const { ok, AppError, CODES } = require('../utils/response');
const { requireString, toInt, parsePage, assert } = require('../utils/validate');
const { writeAuditLog } = require('../utils/audit');

const UPLOAD_PREFIX = '/uploads/heritage/';

function withUrl(row) {
  if (!row) return null;
  return {
    ...row,
    cover_url: row.cover_path ? UPLOAD_PREFIX + row.cover_path : '',
    audio_url: row.audio_path ? UPLOAD_PREFIX + row.audio_path : ''
  };
}

function escapeLike(s) {
  return String(s).replace(/[\\%_]/g, (m) => '\\' + m);
}

const PUBLIC_FIELDS = `id, item_code, title, category, level, region, summary,
  cover_path, audio_path, view_count, favorite_count, like_count, comment_count, sort_no, created_at`;

/** GET /heritage-items —— 只返回已上架、未删除 */
async function listPublic(req, res, next) {
  try {
    const { page, pageSize, offset } = parsePage(req.query);
    const keyword = (req.query.keyword || '').trim().slice(0, 32);
    const category = (req.query.category || '').trim().slice(0, 20);

    const where = ['status = 1', 'deleted_at IS NULL'];
    const params = [];
    if (keyword) {
      where.push('(title LIKE ? OR summary LIKE ?)');
      const like = `%${escapeLike(keyword)}%`;
      params.push(like, like);
    }
    if (category) {
      where.push('category = ?');
      params.push(category);
    }
    const whereSql = where.join(' AND ');

    const totalRows = await query(`SELECT COUNT(*) AS total FROM heritage_items WHERE ${whereSql}`, params);
    const rows = await query(
      `SELECT ${PUBLIC_FIELDS} FROM heritage_items WHERE ${whereSql}
       ORDER BY sort_no ASC, id ASC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    return ok(res, {
      list: rows.map(withUrl),
      total: totalRows[0].total,
      page,
      pageSize,
      pageSizeLimit: 50
    });
  } catch (err) {
    next(err);
  }
}

/** GET /heritage-items/:id */
async function detailPublic(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query(
      `SELECT ${PUBLIC_FIELDS}, source_note FROM heritage_items
       WHERE id = ? AND status = 1 AND deleted_at IS NULL LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '项目不存在或已下架', 404);

    let hasFavorite = false;
    let hasLike = false;
    if (req.user) {
      const fav = await query(
        `SELECT action_type FROM favorites WHERE user_id = ? AND item_id = ?`,
        [req.user.id, id]
      );
      hasFavorite = fav.some((r) => r.action_type === 'favorite');
      hasLike = fav.some((r) => r.action_type === 'like');
    }
    return ok(res, { ...withUrl(rows[0]), hasFavorite, hasLike });
  } catch (err) {
    next(err);
  }
}

/** GET /heritage-items/:id/timeline */
async function timelinePublic(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const items = await query(
      'SELECT id FROM heritage_items WHERE id = ? AND status = 1 AND deleted_at IS NULL LIMIT 1',
      [id]
    );
    if (!items.length) throw new AppError(CODES.NOT_FOUND, '项目不存在或已下架', 404);

    const rows = await query(
      `SELECT id, year_label, title, description, media_path, sort_no
       FROM timeline_nodes WHERE item_id = ? ORDER BY sort_no ASC, id ASC`,
      [id]
    );
    return ok(res, {
      itemId: id,
      list: rows.map((r) => ({ ...r, media_url: r.media_path ? UPLOAD_PREFIX + r.media_path : '' }))
    });
  } catch (err) {
    next(err);
  }
}

/** GET /heritage-items/:id/media */
async function mediaPublic(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query(
      `SELECT id, file_path, file_type, media_role, is_ai, ai_platform, width, height, duration, sort_no
       FROM media_assets WHERE item_id = ?
       AND media_role IN ('cover','gallery','narration','avatar_frame','avatar_video')
       ORDER BY sort_no ASC, id ASC`,
      [id]
    );
    return ok(res, {
      itemId: id,
      list: rows.map((r) => ({
        ...r,
        url: UPLOAD_PREFIX + r.file_path,
        aiLabel: r.is_ai === 1 ? 'AI 生成' : ''
      }))
    });
  } catch (err) {
    next(err);
  }
}

/** GET /admin/heritage-items —— 含草稿与下架 */
async function adminList(req, res, next) {
  try {
    const { page, pageSize, offset } = parsePage(req.query);
    const keyword = (req.query.keyword || '').trim().slice(0, 32);
    const statusRaw = req.query.status;

    const where = ['deleted_at IS NULL'];
    const params = [];
    if (keyword) {
      where.push('(title LIKE ? OR item_code LIKE ?)');
      params.push(`%${escapeLike(keyword)}%`, `%${escapeLike(keyword)}%`);
    }
    if (statusRaw !== undefined && statusRaw !== '') {
      where.push('status = ?');
      params.push(toInt(statusRaw, 'status', { min: 0, max: 1, def: 0 }));
    }
    const whereSql = where.join(' AND ');
    const totalRows = await query(`SELECT COUNT(*) AS total FROM heritage_items WHERE ${whereSql}`, params);
    const rows = await query(
      `SELECT ${PUBLIC_FIELDS}, source_note, status, updated_at FROM heritage_items
       WHERE ${whereSql} ORDER BY sort_no ASC, id ASC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );
    return ok(res, { list: rows.map(withUrl), total: totalRows[0].total, page, pageSize, pageSizeLimit: 50 });
  } catch (err) {
    next(err);
  }
}

/** POST /admin/heritage-items */
async function adminCreate(req, res, next) {
  try {
    const itemCode = requireString(req.body.item_code, '项目编号', 4, 16).toUpperCase();
    assert(/^H\d{3}$/.test(itemCode), '项目编号格式应为 H001 这类形式');
    const title = requireString(req.body.title, '项目名称', 2, 80);
    const category = requireString(req.body.category, '类别', 2, 20);
    const level = (req.body.level || '待核实').toString().slice(0, 20);
    const region = (req.body.region || '广东中山').toString().slice(0, 60);
    const summary = (req.body.summary || '').toString().slice(0, 600);
    const sourceNote = (req.body.source_note || '').toString().slice(0, 600);
    const coverPath = (req.body.cover_path || '').toString().slice(0, 255);
    const sortNo = req.body.sort_no === undefined ? 100 : toInt(req.body.sort_no, 'sort_no', { min: 0, max: 9999 });

    const exists = await query('SELECT id FROM heritage_items WHERE item_code = ? LIMIT 1', [itemCode]);
    if (exists.length) throw new AppError(CODES.CONFLICT, '项目编号已存在', 409);

    const result = await query(
      `INSERT INTO heritage_items
       (item_code, title, category, level, region, summary, cover_path, source_note, status, sort_no, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [itemCode, title, category, level, region, summary, coverPath, sourceNote, sortNo, req.user.id]
    );
    await writeAuditLog(req, 'item.create', 'heritage_item', result.insertId, `新建项目 ${title}`);
    return ok(res, { id: result.insertId, item_code: itemCode }, '已创建，默认为草稿');
  } catch (err) {
    next(err);
  }
}

/** PUT /admin/heritage-items/:id */
async function adminUpdate(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query('SELECT id FROM heritage_items WHERE id = ? AND deleted_at IS NULL LIMIT 1', [id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '项目不存在', 404);

    const fields = [];
    const params = [];
    const map = {
      title: ['项目名称', 2, 80],
      category: ['类别', 2, 20],
      level: ['级别', 1, 20],
      region: ['地区', 1, 60],
      summary: ['简介', 0, 600],
      source_note: ['来源说明', 0, 600],
      cover_path: ['封面', 0, 255],
      audio_path: ['讲解音频', 0, 255]
    };
    for (const [key, [label, min, max]] of Object.entries(map)) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        params.push(requireString(String(req.body[key] ?? ''), label, min, max));
      }
    }
    if (req.body.sort_no !== undefined) {
      fields.push('sort_no = ?');
      params.push(toInt(req.body.sort_no, 'sort_no', { min: 0, max: 9999 }));
    }
    if (!fields.length) throw new AppError(CODES.PARAM_INVALID, '没有需要更新的字段');

    params.push(id);
    await query(`UPDATE heritage_items SET ${fields.join(', ')} WHERE id = ?`, params);
    await writeAuditLog(req, 'item.update', 'heritage_item', id, `更新字段：${fields.map((f) => f.split(' ')[0]).join(',')}`);
    return ok(res, { id }, '已保存');
  } catch (err) {
    next(err);
  }
}

/** PATCH /admin/heritage-items/:id/status —— 上下架 */
async function adminSetStatus(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const status = toInt(req.body.status, 'status', { min: 0, max: 1, def: null });
    const rows = await query('SELECT title, status FROM heritage_items WHERE id = ? AND deleted_at IS NULL LIMIT 1', [id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '项目不存在', 404);
    if (status === 1 && !rows[0].title) throw new AppError(CODES.PARAM_INVALID, '项目信息不完整，不能上架');

    await query('UPDATE heritage_items SET status = ? WHERE id = ?', [status, id]);
    await writeAuditLog(req, 'item.status', 'heritage_item', id, status === 1 ? '上架' : '下架');
    return ok(res, { id, status }, status === 1 ? '已上架' : '已下架');
  } catch (err) {
    next(err);
  }
}

/** DELETE /admin/heritage-items/:id —— 软删除 */
async function adminRemove(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query('SELECT title FROM heritage_items WHERE id = ? AND deleted_at IS NULL LIMIT 1', [id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '项目不存在或已删除', 404);
    await query('UPDATE heritage_items SET status = 0, deleted_at = NOW() WHERE id = ?', [id]);
    await writeAuditLog(req, 'item.remove', 'heritage_item', id, `软删除：${rows[0].title}`);
    return ok(res, { id }, '已删除（可恢复）');
  } catch (err) {
    next(err);
  }
}

/** GET /admin/heritage-items/:id/timeline */
async function adminTimeline(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query(
      'SELECT id, year_label, title, description, media_path, sort_no FROM timeline_nodes WHERE item_id = ? ORDER BY sort_no ASC, id ASC',
      [id]
    );
    return ok(res, { itemId: id, list: rows });
  } catch (err) {
    next(err);
  }
}

/** POST /admin/heritage-items/:id/timeline */
async function adminTimelineCreate(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const yearLabel = requireString(req.body.year_label, '年代', 1, 40);
    const title = requireString(req.body.title, '节点标题', 1, 80);
    const description = (req.body.description || '').toString().slice(0, 600);
    const mediaPath = (req.body.media_path || '').toString().slice(0, 255);
    const sortNo = req.body.sort_no === undefined ? 10 : toInt(req.body.sort_no, 'sort_no', { min: 0, max: 9999 });

    const items = await query('SELECT id FROM heritage_items WHERE id = ? AND deleted_at IS NULL LIMIT 1', [id]);
    if (!items.length) throw new AppError(CODES.NOT_FOUND, '项目不存在', 404);

    const result = await query(
      'INSERT INTO timeline_nodes (item_id, year_label, title, description, media_path, sort_no) VALUES (?, ?, ?, ?, ?, ?)',
      [id, yearLabel, title, description, mediaPath, sortNo]
    );
    await writeAuditLog(req, 'timeline.create', 'timeline_node', result.insertId, `${yearLabel} ${title}`);
    return ok(res, { id: result.insertId }, '已新增时间节点');
  } catch (err) {
    next(err);
  }
}

/** PUT /admin/timeline-nodes/:id */
async function adminTimelineUpdate(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query('SELECT id, item_id FROM timeline_nodes WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '时间节点不存在', 404);

    const fields = [];
    const params = [];
    if (req.body.year_label !== undefined) { fields.push('year_label = ?'); params.push(requireString(req.body.year_label, '年代', 1, 40)); }
    if (req.body.title !== undefined) { fields.push('title = ?'); params.push(requireString(req.body.title, '节点标题', 1, 80)); }
    if (req.body.description !== undefined) { fields.push('description = ?'); params.push(String(req.body.description).slice(0, 600)); }
    if (req.body.media_path !== undefined) { fields.push('media_path = ?'); params.push(String(req.body.media_path).slice(0, 255)); }
    if (req.body.sort_no !== undefined) { fields.push('sort_no = ?'); params.push(toInt(req.body.sort_no, 'sort_no', { min: 0, max: 9999 })); }
    if (!fields.length) throw new AppError(CODES.PARAM_INVALID, '没有需要更新的字段');

    params.push(id);
    await query(`UPDATE timeline_nodes SET ${fields.join(', ')} WHERE id = ?`, params);
    await writeAuditLog(req, 'timeline.update', 'timeline_node', id, `更新 ${fields.length} 个字段`);
    return ok(res, { id }, '已保存');
  } catch (err) {
    next(err);
  }
}

/** DELETE /admin/timeline-nodes/:id */
async function adminTimelineRemove(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query('SELECT id FROM timeline_nodes WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '时间节点不存在', 404);
    await query('DELETE FROM timeline_nodes WHERE id = ?', [id]);
    await writeAuditLog(req, 'timeline.remove', 'timeline_node', id, '删除节点');
    return ok(res, { id }, '已删除');
  } catch (err) {
    next(err);
  }
}

/** PATCH /admin/heritage-items/:id/timeline/sort —— 拖拽后整体提交顺序 */
async function adminTimelineSort(req, res, next) {
  try {
    const itemId = toInt(req.params.id, 'id');
    const ids = req.body.ids;
    assert(Array.isArray(ids) && ids.length > 0 && ids.length <= 100, 'ids 需为 1-100 个节点编号的数组');

    await transaction(async (tx) => {
      for (let i = 0; i < ids.length; i += 1) {
        const nodeId = toInt(ids[i], 'ids 元素', { min: 1 });
        await tx.execute('UPDATE timeline_nodes SET sort_no = ? WHERE id = ? AND item_id = ?', [(i + 1) * 10, nodeId, itemId]);
      }
    });
    await writeAuditLog(req, 'timeline.sort', 'heritage_item', itemId, `重排 ${ids.length} 个节点`);
    return ok(res, { itemId, count: ids.length }, '排序已保存');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPublic, detailPublic, timelinePublic, mediaPublic,
  adminList, adminCreate, adminUpdate, adminSetStatus, adminRemove,
  adminTimeline, adminTimelineCreate, adminTimelineUpdate, adminTimelineRemove, adminTimelineSort
};
