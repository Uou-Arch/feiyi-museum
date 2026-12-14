const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const config = require('./config');
const { requestId } = require('./middlewares/requestId');
const { globalLimiter } = require('./middlewares/rateLimit');
const { notFound, errorHandler } = require('./middlewares/error');
const routes = require('./routes');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // 安全响应头；上传的图片/音视频允许被本地前端引用
  // 本地演示项目关掉 CSP：uni-app 的 H5 包有内联脚本、且会引用 cdn.dcloud.net.cn 的占位图
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
  }));
  app.use(cors({
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:8080').split(','),
    credentials: true,
    maxAge: 600
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(requestId);
  if (config.env !== 'test') app.use(morgan('tiny'));
  app.use(globalLimiter);

  // 静态资源：/uploads/heritage/H001/xxx.jpg
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads'), {
    maxAge: '7d',
    fallthrough: true
  }));

  // 前端生产包同源托管：server/public（H5 发行版，访问 http://IP:3000/ 即是移动端）
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { maxAge: '1h', index: 'index.html' }));
  }

  app.get('/health', (req, res) => res.json({ code: 0, message: 'ok', data: { uptime: process.uptime() }, requestId: res.locals.requestId }));
  app.use(config.apiPrefix, routes);

  // SPA 回退：非 API / 非上传文件的前端路由都交给 index.html
  if (fs.existsSync(publicDir)) {
    app.get(/^\/(?!api\/|uploads\/|health$).*/, (req, res, next) => {
      if (!req.accepts('html')) return next();
      res.sendFile(path.join(publicDir, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
