const { query } = require('../config/db');
const { hashIp } = require('./mask');

/** 管理员操作留痕：不写敏感内容，只记动作与目标 */
async function writeAuditLog(req, action, targetType, targetId, detail = '') {
  try {
    await query(
      `INSERT INTO audit_logs (admin_id, action, target_type, target_id, detail, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user ? req.user.id : 0, action, targetType, String(targetId), String(detail).slice(0, 500), hashIp(req.ip)]
    );
  } catch (e) {
    // 日志失败不影响主流程
    console.warn('[audit] write failed:', e.message);
  }
}

module.exports = { writeAuditLog };
