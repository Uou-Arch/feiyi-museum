const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { signToken } = require('../utils/jwt');
const { ok, AppError, CODES } = require('../utils/response');
const { requireString, assert, isUsername, isPassword } = require('../utils/validate');
const { maskPhone } = require('../utils/mask');

const DUMMY_HASH = bcrypt.hashSync('dummy-password-2026', 10);

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    role: row.role,
    phone: maskPhone(row.phone || ''),
    permissions: row.role === 'admin' ? ['item:write', 'comment:audit', 'media:write', 'stats:read'] : ['favorite:write', 'comment:write']
  };
}

/** POST /auth/register */
async function register(req, res, next) {
  try {
    const username = requireString(req.body.username, '用户名', 4, 20);
    const password = requireString(req.body.password, '密码', 8, 20);
    const nickname = (req.body.nickname ? String(req.body.nickname).trim() : '').slice(0, 32);

    assert(isUsername(username), '用户名只能是 4-20 位字母、数字或下划线');
    assert(isPassword(password), '密码 8-20 位，且必须同时包含字母和数字');

    const exists = await query('SELECT id FROM users WHERE username = ? LIMIT 1', [username]);
    if (exists.length) throw new AppError(CODES.USER_EXISTS, '用户名已被占用', 409);

    const hash = await bcrypt.hash(password, 10);
    const result = await query(
      'INSERT INTO users (username, password_hash, nickname, role, status) VALUES (?, ?, ?, ?, 1)',
      [username, hash, nickname || username, 'user']
    );
    return ok(res, { id: result.insertId, username }, '注册成功');
  } catch (err) {
    next(err);
  }
}

/** POST /auth/login */
async function login(req, res, next) {
  try {
    const username = requireString(req.body.username, '用户名', 1, 32);
    const password = requireString(req.body.password, '密码', 1, 32);

    const rows = await query(
      'SELECT id, username, password_hash, nickname, role, status, phone FROM users WHERE username = ? LIMIT 1',
      [username]
    );
    const user = rows[0];
    // 用户不存在也做一次哈希比对，避免用响应时间判断账号是否存在
    const matched = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
    if (!user || !matched) throw new AppError(CODES.LOGIN_FAILED, '用户名或密码错误', 401);
    if (user.status !== 1) throw new AppError(CODES.USER_DISABLED, '账号已被禁用，请联系管理员', 403);

    const token = signToken(user);
    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
    return ok(res, { token, user: publicUser(user) }, '登录成功');
  } catch (err) {
    next(err);
  }
}

/** GET /auth/me */
async function me(req, res, next) {
  try {
    const rows = await query(
      'SELECT id, username, nickname, role, status, phone, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    if (!rows.length) throw new AppError(CODES.NOT_FOUND, '用户不存在', 404);
    return ok(res, publicUser(rows[0]));
  } catch (err) {
    next(err);
  }
}

/** POST /auth/logout —— 无状态令牌，前端清本地即可；此处只作语义化收尾 */
async function logout(req, res, next) {
  try {
    return ok(res, null, '已退出登录');
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me, logout, publicUser };
