const { AppError, CODES } = require('./response');

const USERNAME_RE = /^[a-zA-Z0-9_]{4,20}$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d)[\x21-\x7e]{8,20}$/;

function assert(cond, message, code = CODES.PARAM_INVALID) {
  if (!cond) throw new AppError(code, message, 400);
}

function requireString(value, field, min = 1, max = 255) {
  assert(typeof value === 'string', `${field} 必须是字符串`);
  const s = value.trim();
  assert(s.length >= min, `${field} 至少 ${min} 个字符`);
  assert(s.length <= max, `${field} 最多 ${max} 个字符`);
  return s;
}

function toInt(value, field, { min = 1, max = 2147483647, def = null } = {}) {
  if (value === undefined || value === null || value === '') {
    assert(def !== null, `${field} 不能为空`);
    return def;
  }
  const n = Number(value);
  assert(Number.isInteger(n), `${field} 必须是整数`);
  assert(n >= min && n <= max, `${field} 超出范围`);
  return n;
}

/** 分页：pageSize 上限 50，超出直接按 50 截断（并回传上限值） */
function parsePage(query, { defaultSize = 10, maxSize = 50 } = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  let pageSize = Number(query.pageSize) || defaultSize;
  if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = defaultSize;
  const limited = pageSize > maxSize;
  if (limited) pageSize = maxSize;
  return { page, pageSize, offset: (page - 1) * pageSize, limited, maxSize };
}

function isUsername(v) { return typeof v === 'string' && USERNAME_RE.test(v); }
function isPassword(v) { return typeof v === 'string' && PASSWORD_RE.test(v); }

/** 评论预检：外部链接、明显广告、敏感词 */
const BANNED_WORDS = ['代开发票', '博彩', '赌场', '加微信', '私聊我', '刷单', '贷款'];
const LINK_RE = /(https?:\/\/|www\.|\.com|\.cn|\.net|\.top|@[a-zA-Z0-9_-]{3,})/i;

function checkComment(content) {
  const text = String(content || '').trim();
  if (text.length < 2) return { ok: false, code: CODES.COMMENT_INVALID, message: '评论至少 2 个字' };
  if (text.length > 300) return { ok: false, code: CODES.COMMENT_INVALID, message: '评论最多 300 个字' };
  if (LINK_RE.test(text)) return { ok: false, code: CODES.COMMENT_SENSITIVE, message: '评论不能包含链接或联系方式' };
  const hit = BANNED_WORDS.find((w) => text.includes(w));
  if (hit) return { ok: false, code: CODES.COMMENT_SENSITIVE, message: '评论包含不适宜内容' };
  return { ok: true, text };
}

module.exports = {
  assert, requireString, toInt, parsePage,
  isUsername, isPassword, checkComment, BANNED_WORDS
};
