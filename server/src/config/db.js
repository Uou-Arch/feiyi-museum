const mysql = require('mysql2/promise');
const config = require('./index');

/**
 * 全局连接池。
 * 约定：业务代码只能通过 query(sql, params) 访问数据库，
 * 所有外部输入一律走占位符 ?，禁止字符串拼接（防 SQL 注入）。
 */
const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  waitForConnections: true,
  connectionLimit: config.db.connectionLimit,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+08:00',
  dateStrings: true,
  namedPlaceholders: false,
  // MySQL 8 默认 caching_sha2_password：不提供公钥时驱动会拒绝握手。
  // 仅本地 127.0.0.1 直连，允许向服务端索取公钥；跨公网部署应改用 TLS。
  allowPublicKeyRetrieval: true
});

async function query(sql, params = []) {
  const started = Date.now();
  const [rows] = await pool.execute(sql, params);
  const cost = Date.now() - started;
  if (config.env !== 'production' && cost > 200) {
    console.warn(`[slow-sql] ${cost}ms ${sql.replace(/\s+/g, ' ').slice(0, 160)}`);
  }
  return rows;
}

/** 事务：回调内的 conn 同样只接受占位符参数 */
async function transaction(handler) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await handler({
      execute: async (sql, params = []) => {
        const [rows] = await conn.execute(sql, params);
        return rows;
      }
    });
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function ping() {
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
  return true;
}

module.exports = { pool, query, transaction, ping };
