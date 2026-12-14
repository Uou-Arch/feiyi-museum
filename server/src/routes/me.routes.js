const express = require('express');
const router = express.Router();
const interaction = require('../controllers/interaction.controller');
const { requireAuth } = require('../middlewares/auth');

router.use(requireAuth);

router.get('/favorites', interaction.myFavorites);
router.get('/comments', interaction.myComments);
router.delete('/comments/:id', interaction.removeMyComment);
router.get('/recent-views', interaction.recentViews);

module.exports = router;
