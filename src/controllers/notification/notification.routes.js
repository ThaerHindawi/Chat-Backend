const express = require('express');
const router = express.Router();
const notificationController = require('./notification.controller');
const accessControl = require('../../middleware/accessLevelsAPI');
const {
    isAuthorized
} = require('../../middleware/auth/passport.auth');
const fileUploads = require('../../middleware/fileUploads');

const uploadNotificationIcon = fileUploads('notifications').single('icon');

// Send notification to specific user (admin only)
router.post('/send-to-user/:userId', isAuthorized, accessControl.admin, uploadNotificationIcon, notificationController.sendToUser);

// Send notification to multiple users (admin only)
router.post('/send-to-users', isAuthorized, accessControl.admin, uploadNotificationIcon, notificationController.sendToUsers);

// Send broadcast notification to all users (super admin only)
router.post('/broadcast', isAuthorized, accessControl.superAdmin, uploadNotificationIcon, notificationController.broadcastToAll);

// Send notification to topic (admin only)
router.post('/send-to-topic/:topic', isAuthorized, accessControl.admin, uploadNotificationIcon, notificationController.sendToTopic);

// Update user's FCM token
router.post('/update-token', isAuthorized, notificationController.updateFCMToken);

// Subscribe user to topic
router.post('/subscribe-topic', isAuthorized, notificationController.subscribeToTopic);

// Unsubscribe user from topic
router.post('/unsubscribe-topic', isAuthorized, notificationController.unsubscribeFromTopic);

module.exports = router; 