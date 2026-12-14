const crypto = require('crypto');
const config = require('../config');

/** 手机号脱敏：保留前 3 后 4 */
function maskPhone(phone) {
  if (typeof phone !== 'string') return '';
  const s = phone.trim();
  if (!/^\d{7,}$/.test(s)) return s;          // 长度不足或含非数字，原样返回但不做任何补位
  return s.slice(0, 3) + '****' + s.slice(-4);
}

/** 身份证脱敏：保留前 6 后 4 */
function maskIdCard(id) {
  if (typeof id !== 'string') return '';
  const s = id.trim();
  if (s.length < 11) return s;
  return s.slice(0, 6) + '********' + s.slice(-4);
}

/** 姓名脱敏：张三 → 张* */
function maskName(name) {
  if (typeof name !== 'string' || !name) return '';
  if (name.length === 1) return name;
  return name[0] + '*'.repeat(name.length - 1);
}

/** IP 加盐哈希，日志只存哈希值 */
function hashIp(ip) {
  return crypto.createHash('sha256').update(String(ip) + config.ipSalt).digest('hex');
}

module.exports = { maskPhone, maskIdCard, maskName, hashIp };
