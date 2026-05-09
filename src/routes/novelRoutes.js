const express = require('express');
const router = express.Router();
const novelController = require('../controllers/novelController');

router.post('/refine', novelController.refineNovel);
router.post('/analyze', novelController.analyzeNovel);
router.get('/models', novelController.getAvailableModels);
router.post('/count', novelController.countWords);

module.exports = router;