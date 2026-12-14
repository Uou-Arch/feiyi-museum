const { query, transaction } = require('../config/db');
const { ok, AppError, CODES } = require('../utils/response');
const { toInt, parsePage, checkComment } = require('../utils/validate');

const UPLOAD_PREFIX = '/uploads/heritage/';

async function ensureItemPublished(id) {
  const rows = await query(
    'SELECT id FROM heritage_items WHERE id = ? AND status = 1 AND deleted_at IS NULL LIMIT 1',
    [id]
  );
  if (!rows.length) throw new AppError(CODES.NOT_FOUND, '项目不存在或已下架', 404);
  return rows[0];
}

/** POST /heritage-items/:id/favorite —— 幂等收藏 */
async function addFavorite(req, res, next) {
  return toggle(req, res, next, 'favorite', true);
}

/** DELETE /heritage-items/:id/favorite */
async function removeFavorite(req, res, next) {
  return toggle(req, res, next, 'favorite', false, false);
}

/** POST /heritage-items/:id/like */
async function addLike(req, res, next) {
  return toggle(req, res, next, 'like', true);
}

/** DELETE /heritage-items/:id/like */
async function removeLike(req, res, next) {
  return toggle(req, res, next, 'like', false, false);
}

async function toggle(req, res, next, actionType, wantAdd, needPublished = true) {
  try {
    const itemId = toInt(req.params.id, 'id');
    if (needPublished) await ensureItemPublished(itemId);

    const counter = actionType === 'favorite' ? 'favorite_count' : 'like_count';
    const result = await transaction(async (tx) => {
      if (wantAdd) {
        const inserted = await tx.execute(
          'INSERT IGNORE INTO favorites (user_id, item_id, action_type) VALUES (?, ?, ?)',
          [req.user.id, itemId, actionType]
        );
        if (inserted.affectedRows === 1) {
          await tx.execute(`UPDATE heritage_items SET ${counter} = ${counter} + 1 WHERE id = ?`, [itemId]);
        }
        return { active: true, changed: inserted.affectedRows === 1 };
      }
      const deleted = await tx.execute(
        'DELETE FROM favorites WHERE user_id = ? AND item_id = ? AND action_type = ?',
        [req.user.id, itemId, actionType]
      );
      if (deleted.affectedRows === 1) {
        await tx.execute(
          `UPDATE heritage_items SET ${counter} = GREATEST(${counter} - 1, 0) WHERE id = ?`,
          [itemId]
        );
      }
      return { active: false, changed: deleted.affectedRows === 1 };
    });

    const counts = await query(
      'SELECT favorite_count, like_count FROM heritage_items WHERE id = ? LIMIT 1',
      [itemId]
    );
    return ok(res, {
      itemId,
      actionType,
      active: result.active,
      changed: result.changed,
      favoriteCount: counts[0].favorite_count,
      likeCount: counts[0].like_count
    }, result.active ? '操作成功' : '已取消');
  } catch (err) {
    next(err);
  }
}

/** GET /me/favorites */
async function myFavorites(req, res, next) {
  try {
    const { page, pageSize, offset } = parsePage(req.query);
    const type = req.query.type === 'like' ? 'like' : 'favorite';
    const totalRows = await query(
      'SELECT COUNT(*) AS total FROM favorites f JOIN heritage_items i ON i.id = f.item_id AND i.deleted_at IS NULL WHERE f.user_id = ? AND f.action_type = ?',
      [req.user.id, type]
    );
    const rows = await query(
      `SELECT i.id, i.item_code, i.title, i.category, i.level, i.summary, i.cover_path,
              i.view_count, i.favorite_count, i.like_count, f.created_at AS favorited_at
       FROM favorites f JOIN heritage_items i ON i.id = f.item_id
       WHERE f.user_id = ? AND f.action_type = ? AND i.deleted_at IS NULL
       ORDER BY f.created_at DESC LIMIT ? OFFSET ?`,
      [req.user.id, type, pageSize, offset]
    );
    return ok(res, {
      list: rows.map((r) => ({ ...r, cover_url: r.cover_path ? UPLOAD_PREFIX + r.cover_path : '' })),
      total: totalRows[0].total,
      page,
      pageSize
    });
  } catch (err) {
    next(err);
  }
}

/** POST /heritage-items/:id/comments —— 提交即待审 */
async function createComment(req, res, next) {
  try {
    const itemId = toInt(req.params.id, 'id');
    await ensureItemPublished(itemId);
    const checked = checkComment(req.body.content);
    if (!checked.ok) throw new AppError(checked.code, checked.message, 400);

    const result = await query(
      'INSERT INTO comments (item_id, user_id, content, status) VALUES (?, ?, ?, 0)',
      [itemId, req.user.id, checked.text]
    );
    return ok(res, { id: result.insertId, status: 0 }, '评论已提交，审核通过后展示');
  } catch (err) {
    next(err);
  }
}

/** GET /heritage-items/:id/comments —— 只返回已通过 */
async function listComments(req, res, next) {
  try {
    const itemId = toInt(req.params.id, 'id');
    const { page, pageSize, offset } = parsePage(req.query);
    const totalRows = await query(
      'SELECT COUNT(*) AS total FROM comments WHERE item_id = ? AND status = 1',
      [itemId]
    );
    const rows = await query(
      `SELECT c.id, c.content, c.created_at, u.nickname
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.item_id = ? AND c.status = 1
       ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
      [itemId, pageSize, offset]
    );
    return ok(res, { list: rows, total: totalRows[0].total, page, pageSize });
  } catch (err) {
    next(err);
  }
}

/** GET /me/comments —— 含待审与驳回，带状态 */
async function myComments(req, res, next) {
  try {
    const { page, pageSize, offset } = parsePage(req.query);
    const totalRows = await query('SELECT COUNT(*) AS total FROM comments WHERE user_id = ?', [req.user.id]);
    const rows = await query(
      `SELECT c.id, c.item_id, c.content, c.status, c.audit_remark, c.created_at, i.title
       FROM comments c JOIN heritage_items i ON i.id = c.item_id
       WHERE c.user_id = ? ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
      [req.user.id, pageSize, offset]
    );
    return ok(res, { list: rows, total: totalRows[0].total, page, pageSize });
  } catch (err) {
    next(err);
  }
}

/** DELETE /me/comments/:id */
async function removeMyComment(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const rows = await query('SELECT id, item_id, status FROM comments WHERE id = ? AND user_id = ? LIMIT 1', [id, req.user.id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '评论不存在', 404);
    await query('DELETE FROM comments WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (rows[0].status === 1) {
      await query('UPDATE heritage_items SET comment_count = GREATEST(comment_count - 1, 0) WHERE id = ?', [rows[0].item_id]);
    }
    return ok(res, { id }, '已删除');
  } catch (err) {
    next(err);
  }
}

/** POST /heritage-items/:id/view —— 同一天同一项目只记一次 */
async function logView(req, res, next) {
  try {
    const itemId = toInt(req.params.id, 'id');
    await ensureItemPublished(itemId);
    const result = await query(
      'INSERT IGNORE INTO view_logs (user_id, item_id, view_date) VALUES (?, ?, CURDATE())',
      [req.user.id, itemId]
    );
    if (result.affectedRows === 1) {
      await query('UPDATE heritage_items SET view_count = view_count + 1 WHERE id = ?', [itemId]);
    }
    return ok(res, { itemId, counted: result.affectedRows === 1 }, 'ok');
  } catch (err) {
    next(err);
  }
}

/** GET /me/recent-views */
async function recentViews(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 20);
    const rows = await query(
      `SELECT DISTINCT i.id, i.title, i.category, i.cover_path, MAX(v.created_at) AS viewed_at
       FROM view_logs v JOIN heritage_items i ON i.id = v.item_id
       WHERE v.user_id = ? AND i.deleted_at IS NULL
       GROUP BY i.id, i.title, i.category, i.cover_path
       ORDER BY viewed_at DESC LIMIT ?`,
      [req.user.id, limit]
    );
    return ok(res, {
      list: rows.map((r) => ({ ...r, cover_url: r.cover_path ? UPLOAD_PREFIX + r.cover_path : '' }))
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  addFavorite, removeFavorite, addLike, removeLike,
  myFavorites, createComment, listComments, myComments, removeMyComment,
  logView, recentViews
};
