/**
 * 统一业务错误码。
 * 0 成功；1xxx 认证与权限；2xxx 资源；6xxx 评论；9xxx 上传；5000 服务器异常。
 */
const CODES = {
  OK: 0,
  PARAM_INVALID: 1001,
  UNAUTHORIZED: 1002,
  TOKEN_INVALID: 1003,
  FORBIDDEN: 1004,
  LOGIN_FAILED: 1005,
  USER_EXISTS: 1006,
  USER_DISABLED: 1007,
  RATE_LIMITED: 1008,
  PAGE_LIMIT: 1009,
  NOT_FOUND: 2001,
  CONFLICT: 2002,
  COMMENT_INVALID: 6001,
  COMMENT_SENSITIVE: 6002,
  COMMENT_AUDITED: 6003,
  COMMENT_REMARK_REQUIRED: 6004,
  UPLOAD_TYPE: 9001,
  UPLOAD_SIZE: 9002,
  SERVER_ERROR: 5000
};

class AppError extends Error {
  constructor(code, message, httpStatus = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
  }
}

function ok(res, data = null, message = 'ok') {
  return res.json({
    code: CODES.OK,
    message,
    data,
    requestId: res.locals.requestId || ''
  });
}

function fail(res, code, message, httpStatus = 400, details = null) {
  return res.status(httpStatus).json({
    code,
    message,
    data: details,
    requestId: res.locals.requestId || ''
  });
}

module.exports = { CODES, AppError, ok, fail };
