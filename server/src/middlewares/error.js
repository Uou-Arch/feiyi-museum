const { AppError, CODES, fail } = require('../utils/response');
const config = require('../config');

function notFound(req, res, next) {
  next(new AppError(CODES.NOT_FOUND, `接口不存在：${req.method} ${req.originalUrl}`, 404));
}

/**
 * 统一错误出口：
 * 业务错误回传 code + 提示；非预期错误只回 5000，绝不把 SQL、堆栈、驱动报错抛给前端。
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return fail(res, err.code, err.message, err.httpStatus, err.details);
  }

  // multer 的文件体积 / 类型错误
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return fail(res, CODES.UPLOAD_SIZE, '文件超过大小限制', 413);
  }
  if (err && err.code === 'LIMIT_UNEXPECTED_FILE') {
    return fail(res, CODES.PARAM_INVALID, '上传字段名不正确', 400);
  }
  // 数据库唯一键冲突
  if (err && err.code === 'ER_DUP_ENTRY') {
    return fail(res, CODES.CONFLICT, '数据已存在，请勿重复提交', 409);
  }

  console.error(`[error] ${req.method} ${req.originalUrl}`, err && err.message);
  if (config.env !== 'production' && err && err.stack) console.error(err.stack);

  return fail(res, CODES.SERVER_ERROR, '服务器开小差了，请稍后再试', 500);
}

module.exports = { notFound, errorHandler };
