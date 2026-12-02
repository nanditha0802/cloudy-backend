const router = require('express').Router();
const upload = require('../middleware/upload');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/files.controller');

router.use(requireAuth);

router.post('/', upload.single('file'), ctrl.uploadFile);
router.get('/', ctrl.listFiles);
router.get('/storage', ctrl.storageStats);
router.delete('/:id', ctrl.deleteFile);

module.exports = router;