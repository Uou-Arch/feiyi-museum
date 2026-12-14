const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth');
const { loginLimiter } = require('../middlewares/rateLimit');

router.post('/register', loginLimiter, ctrl.register);
router.post('/login', loginLimiter, ctrl.login);
router.get('/me', requireAuth, ctrl.me);
router.post('/logout', requireAuth, ctrl.logout);

module.exports = router;
