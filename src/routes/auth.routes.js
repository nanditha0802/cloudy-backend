const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');

router.post('/register', ctrl.register);
router.post('/login', ctrl.login);
router.post('/verify-otp', ctrl.verifyLoginOtp);
router.post('/resend-otp', ctrl.resendOtp);
router.get('/me', requireAuth, ctrl.me);

module.exports = router;