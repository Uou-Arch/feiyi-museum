const crypto = require('crypto');

/** 为每个请求生成 requestId，回传给前端便于对照日志 */
function requestId(req, res, next) {
  const id = crypto.randomUUID();
  req.requestId = id;
  res.locals.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
}

module.exports = { requestId };
