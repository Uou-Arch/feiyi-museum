const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * 令牌只放三个字段：用户编号、角色、昵称。
 * 不放手机号、密码、身份证明文，避免泄露即失效。
 */
function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, name: user.nickname || user.username },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn, issuer: 'feiyi' }
  );
}

function verifyToken(token) {
  return jwt.verify(token, config.jwt.secret, { issuer: 'feiyi' });
}

module.exports = { signToken, verifyToken };
