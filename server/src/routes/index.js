const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const itemRoutes = require('./item.routes');
const meRoutes = require('./me.routes');
const adminRoutes = require('./admin.routes');

router.get('/', (req, res) => res.json({
  code: 0,
  message: '非遗数字馆 API v1',
  data: {
    auth: ['POST /auth/register', 'POST /auth/login', 'GET /auth/me'],
    public: ['GET /heritage-items', 'GET /heritage-items/:id', 'GET /heritage-items/:id/timeline', 'GET /heritage-items/:id/media'],
    admin: ['/admin/heritage-items', '/admin/comments', '/admin/stats/overview']
  },
  requestId: res.locals.requestId
}));

router.use('/auth', authRoutes);
router.use('/', itemRoutes);
router.use('/me', meRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
