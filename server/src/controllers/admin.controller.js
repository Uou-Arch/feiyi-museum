const { query, transaction } = require('../config/db');
const { ok, AppError, CODES } = require('../utils/response');
const { toInt, parsePage, requireString } = require('../utils/validate');
const { writeAuditLog } = require('../utils/audit');
const { maskName } = require('../utils/mask');

/** GET /admin/comments —— 审核队列，默认待审 */
async function listComments(req, res, next) {
  try {
    const { page, pageSize, offset } = parsePage(req.query, { defaultSize: 20 });
    const status = req.query.status === undefined || req.query.status === ''
      ? 0
      : toInt(req.query.status, 'status', { min: 0, max: 2, def: 0 });
    const totalRows = await query('SELECT COUNT(*) AS total FROM comments WHERE status = ?', [status]);
    const rows = await query(
      `SELECT c.id, c.item_id, c.content, c.status, c.audit_remark, c.created_at, c.audited_at,
              i.title AS item_title, u.username, u.nickname
       FROM comments c
       JOIN heritage_items i ON i.id = c.item_id
       JOIN users u ON u.id = c.user_id
       WHERE c.status = ?
       ORDER BY c.created_at ASC LIMIT ? OFFSET ?`,
      [status, pageSize, offset]
    );
    return ok(res, { list: rows, total: totalRows[0].total, page, pageSize, status });
  } catch (err) {
    next(err);
  }
}

/** PATCH /admin/comments/:id/audit —— 通过或驳回，驳回必须填原因 */
async function auditComment(req, res, next) {
  try {
    const id = toInt(req.params.id, 'id');
    const status = toInt(req.body.status, 'status', { min: 1, max: 2, def: null });
    const remark = (req.body.remark || '').toString().trim().slice(0, 200);
    if (status === 2 && remark.length < 2) {
      throw new AppError(CODES.COMMENT_REMARK_REQUIRED, '驳回时必须填写原因（至少 2 个字）', 400);
    }

    const rows = await query('SELECT id, item_id, status FROM comments WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '评论不存在', 404);
    if (rows[0].status !== 0) throw new AppError(CODES.COMMENT_AUDITED, '该评论已审核，不能重复操作', 409);

    await transaction(async (tx) => {
      await tx.execute(
        'UPDATE comments SET status = ?, audit_remark = ?, audited_by = ?, audited_at = NOW() WHERE id = ? AND status = 0',
        [status, remark, req.user.id, id]
      );
      if (status === 1) {
        await tx.execute('UPDATE heritage_items SET comment_count = comment_count + 1 WHERE id = ?', [rows[0].item_id]);
      }
    });
    await writeAuditLog(req, 'comment.audit', 'comment', id, status === 1 ? '通过' : `驳回：${remark}`);
    return ok(res, { id, status }, status === 1 ? '已通过，前台可见' : '已驳回');
  } catch (err) {
    next(err);
  }
}

/** GET /admin/audit-logs */
async function listAuditLogs(req, res, next) {
  try {
    const { page, pageSize, offset } = parsePage(req.query, { defaultSize: 20 });
    const where = ['1 = 1'];
    const params = [];
    if (req.query.action) {
      where.push('a.action = ?');
      params.push(String(req.query.action).slice(0, 40));
    }
    if (req.query.adminId) {
      where.push('a.admin_id = ?');
      params.push(toInt(req.query.adminId, 'adminId'));
    }
    const whereSql = where.join(' AND ');
    const totalRows = await query(`SELECT COUNT(*) AS total FROM audit_logs a WHERE ${whereSql}`, params);
    const rows = await query(
      `SELECT a.id, a.action, a.target_type, a.target_id, a.detail, a.created_at, u.nickname
       FROM audit_logs a LEFT JOIN users u ON u.id = a.admin_id
       WHERE ${whereSql} ORDER BY a.id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );
    return ok(res, { list: rows, total: totalRows[0].total, page, pageSize });
  } catch (err) {
    next(err);
  }
}

/** GET /admin/stats/overview */
async function statsOverview(req, res, next) {
  try {
    const [items] = await query(
      `SELECT COUNT(*) AS total,
              SUM(status = 1) AS published,
              SUM(deleted_at IS NOT NULL) AS deleted,
              COALESCE(SUM(view_count), 0) AS views,
              COALESCE(SUM(favorite_count), 0) AS favorites,
              COALESCE(SUM(comment_count), 0) AS comments
       FROM heritage_items`
    );
    const [users] = await query('SELECT COUNT(*) AS total FROM users');
    const [pending] = await query('SELECT COUNT(*) AS total FROM comments WHERE status = 0');
    return ok(res, {
      items: {
        total: Number(items.total),
        published: Number(items.published || 0),
        deleted: Number(items.deleted || 0)
      },
      users: Number(users.total),
      pendingComments: Number(pending.total),
      totals: {
        views: Number(items.views),
        favorites: Number(items.favorites),
        comments: Number(items.comments)
      }
    });
  } catch (err) {
    next(err);
  }
}

/** GET /admin/stats/trend?days=7 */
async function statsTrend(req, res, next) {
  try {
    const days = toInt(req.query.days === undefined ? 7 : req.query.days, 'days', { min: 7, max: 30, def: 7 });
    const views = await query(
      `SELECT view_date AS date, COUNT(*) AS count
       FROM view_logs WHERE view_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY view_date ORDER BY view_date ASC`,
      [days - 1]
    );
    const comments = await query(
      `SELECT DATE(created_at) AS date, COUNT(*) AS count
       FROM comments WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(created_at) ORDER BY date ASC`,
      [days - 1]
    );
    const favorites = await query(
      `SELECT DATE(created_at) AS date, COUNT(*) AS count
       FROM favorites WHERE action_type = 'favorite' AND created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(created_at) ORDER BY date ASC`,
      [days - 1]
    );
    return ok(res, { days, views, comments, favorites });
  } catch (err) {
    next(err);
  }
}

module.exports = { listComments, auditComment, listAuditLogs, statsOverview, statsTrend };
