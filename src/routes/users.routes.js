const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/users.controller');

router.use(requireAuth);

router.patch('/me', ctrl.updateMe);
router.post('/change-password', ctrl.changePassword);

module.exports = router;
