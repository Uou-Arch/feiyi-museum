const createApp = require('./app');
const config = require('./config');
const { ping } = require('./config/db');

const app = createApp();

const server = app.listen(config.port, async () => {
  console.log(`[feiyi] http://localhost:${config.port}${config.apiPrefix}  env=${config.env}`);
  try {
    await ping();
    console.log('[feiyi] MySQL 连接正常');
  } catch (e) {
    console.warn('[feiyi] MySQL 连接失败，接口会返回 5000，请先执行 db/schema.sql 并检查 .env：', e.message);
  }
});

function shutdown(signal) {
  console.log(`[feiyi] 收到 ${signal}，正在关闭...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => console.error('[unhandledRejection]', reason));
