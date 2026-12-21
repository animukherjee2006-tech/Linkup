const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const notificationController = require('../controller/notification.controller');

router.get('/', authMiddleware, notificationController.getMyNotifications);
router.patch('/read-all', authMiddleware, notificationController.markAllAsRead);
router.patch('/:notificationId/read', authMiddleware, notificationController.markAsRead);

module.exports = router;
