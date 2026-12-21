const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const aiRateLimit = require('../middleware/aiRateLimit');
const aiController = require('../controller/aiAssistant.controller');

router.post('/chat', authMiddleware, aiRateLimit, aiController.chat);
router.post('/generate-post', authMiddleware, aiRateLimit, aiController.generatePost);
router.post('/generate-caption', authMiddleware, aiRateLimit, aiController.generateCaption);
router.post('/generate-hashtags', authMiddleware, aiRateLimit, aiController.generateHashtags);
router.post('/improve-content', authMiddleware, aiRateLimit, aiController.improveContent);
router.post('/generate-comment', authMiddleware, aiRateLimit, aiController.generateComment);

module.exports = router;
