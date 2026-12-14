const express = require('express');
const router = express.Router();
const item = require('../controllers/item.controller');
const media = require('../controllers/media.controller');
const admin = require('../controllers/admin.controller');
const { requireAuth, requireAdmin } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');

// 整个 /admin 都要求管理员：普通用户访问直接 403
router.use(requireAuth, requireAdmin);

// 项目管理
router.get('/heritage-items', item.adminList);
router.post('/heritage-items', item.adminCreate);
router.put('/heritage-items/:id', item.adminUpdate);
router.patch('/heritage-items/:id/status', item.adminSetStatus);
router.delete('/heritage-items/:id', item.adminRemove);

// 时间轴
router.get('/heritage-items/:id/timeline', item.adminTimeline);
router.post('/heritage-items/:id/timeline', item.adminTimelineCreate);
router.patch('/heritage-items/:id/timeline/sort', item.adminTimelineSort);
router.put('/timeline-nodes/:id', item.adminTimelineUpdate);
router.delete('/timeline-nodes/:id', item.adminTimelineRemove);

// 素材
router.get('/media-assets', media.list);
router.post('/media-assets', media.create);
router.put('/media-assets/:id', media.update);
router.delete('/media-assets/:id', media.remove);
router.post('/uploads', upload.single('file'), media.uploadFile);

// 评论审核与日志
router.get('/comments', admin.listComments);
router.patch('/comments/:id/audit', admin.auditComment);
router.get('/audit-logs', admin.listAuditLogs);

// 统计（P2）
router.get('/stats/overview', admin.statsOverview);
router.get('/stats/trend', admin.statsTrend);

module.exports = router;
