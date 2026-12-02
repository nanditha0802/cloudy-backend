const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/share.controller');

router.use(requireAuth);

router.post('/', ctrl.createShare);
router.get('/received', ctrl.receivedShares);
router.delete('/:id', ctrl.deleteShare);

module.exports = router;