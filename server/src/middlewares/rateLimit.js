const rateLimit = require('express-rate-limit');
const config = require('../config');
const { CODES } = require('../utils/response');

function build(limit, message) {
  return rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        code: CODES.RATE_LIMITED,
        message,
        data: null,
        requestId: res.locals.requestId || ''
      });
    }
  });
}

// 全局：每 IP 每分钟 300 次
const globalLimiter = build(config.limit.globalPerMin, '请求过于频繁，请稍后再试');
// 登录/注册：每 IP 每分钟 5 次，防撞库
const loginLimiter = build(config.limit.loginPerMin, '尝试次数过多，请 1 分钟后再试');

module.exports = { globalLimiter, loginLimiter };
