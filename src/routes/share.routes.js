const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/share.controller');

router.use(requireAuth);

router.post('/', ctrl.createShare);
router.get('/received', ctrl.receivedShares);
router.get('/sent', ctrl.sentShares);
router.delete('/:id', ctrl.deleteShare);

module.exports = router;