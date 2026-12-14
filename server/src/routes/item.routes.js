const express = require('express');
const router = express.Router();
const item = require('../controllers/item.controller');
const interaction = require('../controllers/interaction.controller');
const { optionalAuth, requireAuth } = require('../middlewares/auth');

// 公开浏览：未登录也能看，登录后额外返回是否已收藏
router.get('/heritage-items', optionalAuth, item.listPublic);
router.get('/heritage-items/:id', optionalAuth, item.detailPublic);
router.get('/heritage-items/:id/timeline', item.timelinePublic);
router.get('/heritage-items/:id/media', item.mediaPublic);
router.get('/heritage-items/:id/comments', interaction.listComments);

// 互动需要登录
router.post('/heritage-items/:id/view', requireAuth, interaction.logView);
router.post('/heritage-items/:id/favorite', requireAuth, interaction.addFavorite);
router.delete('/heritage-items/:id/favorite', requireAuth, interaction.removeFavorite);
router.post('/heritage-items/:id/like', requireAuth, interaction.addLike);
router.delete('/heritage-items/:id/like', requireAuth, interaction.removeLike);
router.post('/heritage-items/:id/comments', requireAuth, interaction.createComment);

module.exports = router;
