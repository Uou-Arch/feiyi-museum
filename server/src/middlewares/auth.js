const { verifyToken } = require('../utils/jwt');
const { AppError, CODES } = require('../utils/response');
const { query } = require('../config/db');

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

/** 必须登录 */
async function requireAuth(req, res, next) {
  try {
    const token = readToken(req);
    if (!token) throw new AppError(CODES.UNAUTHORIZED, '请先登录', 401);
    let payload;
    try {
      payload = verifyToken(token);
    } catch (e) {
      throw new AppError(CODES.TOKEN_INVALID, '登录状态已失效，请重新登录', 401);
    }
    // 每次校验都回查用户状态，禁用账号的旧令牌立即失效
    const rows = await query('SELECT id, username, nickname, role, status FROM users WHERE id = ? LIMIT 1', [payload.id]);
    const user = rows[0];
    if (!user) throw new AppError(CODES.TOKEN_INVALID, '用户不存在', 401);
    if (user.status !== 1) throw new AppError(CODES.USER_DISABLED, '账号已被禁用', 403);
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/** 可选登录：有令牌就解析，没有也放行 */
async function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = verifyToken(token);
    req.user = { id: payload.id, role: payload.role, name: payload.name };
  } catch (e) {
    req.user = null;
  }
  next();
}

/** 管理员：非 admin 一律 403 */
function requireAdmin(req, res, next) {
  if (!req.user) return next(new AppError(CODES.UNAUTHORIZED, '请先登录', 401));
  if (req.user.role !== 'admin') return next(new AppError(CODES.FORBIDDEN, '没有权限访问该资源', 403));
  next();
}

module.exports = { requireAuth, optionalAuth, requireAdmin };
