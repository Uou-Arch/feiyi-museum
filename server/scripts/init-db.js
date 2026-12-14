/**
 * 初始化数据库：建表 + 导入种子数据（管理员账号 + 5 个非遗项目）。
 * 用法：npm run db:init
 * 依赖 .env 中的数据库配置；种子数据来自 ../db/seed.sql（可重复执行，使用 INSERT IGNORE）。
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const config = require('../src/config');

async function run() {
  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
    charset: 'utf8mb4'
  });

  console.log('[db:init] 执行 schema.sql');
  const schema = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8');
  await conn.query(schema);

  await conn.changeUser({ database: config.db.database });

  const seedPath = path.join(__dirname, '../db/seed.sql');
  if (fs.existsSync(seedPath)) {
    console.log('[db:init] 执行 seed.sql');
    await conn.query(fs.readFileSync(seedPath, 'utf8'));
  }

  // 管理员账号：admin / Admin@2026
  const hash = bcrypt.hashSync('Admin@2026', 10);
  await conn.execute(
    `INSERT INTO users (username, password_hash, nickname, role, status)
     VALUES (?, ?, ?, 'admin', 1)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'admin', status = 1`,
    ['admin', hash, '管理员']
  );
  // 演示用户：demo / Demo@2026
  const demoHash = bcrypt.hashSync('Demo@2026', 10);
  await conn.execute(
    `INSERT INTO users (username, password_hash, nickname, role, status)
     VALUES (?, ?, ?, 'user', 1)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), status = 1`,
    ['demo', demoHash, '演示用户']
  );

  console.log('[db:init] 完成：admin / Admin@2026，demo / Demo@2026');
  await conn.end();
}

run().catch((e) => {
  console.error('[db:init] 失败：', e.message);
  process.exit(1);
});
