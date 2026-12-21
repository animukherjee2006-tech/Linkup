const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const discoveryController = require('../controller/discovery.controller');

router.get('/interests', authMiddleware, discoveryController.getInterests);
router.put('/interests', authMiddleware, discoveryController.updateInterests);
router.get('/people', authMiddleware, discoveryController.discoverPeople);
router.get('/trending', authMiddleware, discoveryController.getTrendingPosts);
router.get('/recommended', authMiddleware, discoveryController.getRecommendedPosts);
router.get('/search', authMiddleware, discoveryController.semanticSearchPosts);

module.exports = router;
