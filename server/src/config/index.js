require('dotenv').config();

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  apiPrefix: '/api/v1',
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-only-change-me',
    // 与需求说明一致：令牌有效期 7 天
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'feiyi',
    connectionLimit: Number(process.env.DB_POOL || 10)
  },
  upload: {
    dir: process.env.UPLOAD_DIR || 'uploads/heritage',
    maxSize: Number(process.env.UPLOAD_MAX_SIZE || 20 * 1024 * 1024),
    allowMime: [
      'image/jpeg', 'image/png', 'image/webp',
      'audio/mpeg', 'audio/mp3', 'audio/wav',
      'video/mp4'
    ]
  },
  limit: {
    globalPerMin: Number(process.env.GLOBAL_LIMIT || 300),
    loginPerMin: Number(process.env.LOGIN_LIMIT || 5)
  },
  // IP 只存哈希，用于日志追溯，避免落明文
  ipSalt: process.env.IP_SALT || 'feiyi-ip-salt'
};

if (config.env === 'production' && config.jwt.secret === 'dev-only-change-me') {
  throw new Error('生产环境必须设置 JWT_SECRET');
}

module.exports = config;
