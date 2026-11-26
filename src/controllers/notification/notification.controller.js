const FirebaseNotificationService = require('../../services/FirebaseNotification.service');
const UserService = require('../../services/User.service');

const firebaseNotification = new FirebaseNotificationService();
const userService = new UserService();

function buildIconUrl(req) {
  if (!req.file) return undefined;
  const relativePath = req.file.path.replace(/\\/g, '/').replace(/^.*uploads\//, '');
  return `${req.protocol}://${req.get('host')}/api/v1/${relativePath}`;
}

// Send notification to a specific user
exports.sendToUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { title, body, data } = req.body;

    if (!title || !body) {
      return res.status(400).send({
        error: 'Title and body are required'
      });
    }

    // Find user and get their FCM token
    const user = await userService.findUserById(userId);
    if (!user) {
      return res.status(404).send({
        error: 'User not found'
      });
    }

    if (!user.fcmToken) {
      return res.status(400).send({
        error: 'User does not have an FCM token'
      });
    }

    const notification = { title, body, icon: buildIconUrl(req) };
    const response = await firebaseNotification.sendToDevice(user.fcmToken, notification, data);

    return res.send({
      success: true,
      message: 'Notification sent successfully',
      response
    });
  } catch (error) {
    console.error('Error sending notification to user:', error);
    return res.status(500).send({
      error: 'Failed to send notification'
    });
  }
};

// Send notification to multiple users
exports.sendToUsers = async (req, res) => {
  try {
    const { userIds, title, body, data } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).send({
        error: 'User IDs array is required'
      });
    }

    if (!title || !body) {
      return res.status(400).send({
        error: 'Title and body are required'
      });
    }

    // Find users and get their FCM tokens
    const users = await userService.findUsersByIds(userIds);
    const fcmTokens = users
      .filter(user => user.fcmToken)
      .map(user => user.fcmToken);

    if (fcmTokens.length === 0) {
      return res.status(400).send({
        error: 'No users with valid FCM tokens found'
      });
    }

    const notification = { title, body, icon: buildIconUrl(req) };
    const response = await firebaseNotification.sendToMultipleDevices(fcmTokens, notification, data);

    return res.send({
      success: true,
      message: 'Notifications sent successfully',
      sentTo: fcmTokens.length,
      response
    });
  } catch (error) {
    console.error('Error sending notifications to users:', error);
    return res.status(500).send({
      error: 'Failed to send notifications'
    });
  }
};

// Broadcast notification to all users
exports.broadcastToAll = async (req, res) => {
  try {
    const { title, body, data } = req.body;

    if (!title || !body) {
      return res.status(400).send({
        error: 'Title and body are required'
      });
    }

    // Get all users with FCM tokens
    const users = await userService.getAllUsersWithFCMTokens();
    const fcmTokens = users
      .filter(user => user.fcmToken)
      .map(user => user.fcmToken);

    if (fcmTokens.length === 0) {
      return res.status(400).send({
        error: 'No users with valid FCM tokens found'
      });
    }

    const notification = { title, body, icon: buildIconUrl(req) };
    const response = await firebaseNotification.sendToMultipleDevices(fcmTokens, notification, data);

    return res.send({
      success: true,
      message: 'Broadcast notification sent successfully',
      sentTo: fcmTokens.length,
      response
    });
  } catch (error) {
    console.error('Error broadcasting notification:', error);
    return res.status(500).send({
      error: 'Failed to broadcast notification'
    });
  }
};

// Send notification to a topic
exports.sendToTopic = async (req, res) => {
  try {
    const { topic } = req.params;
    const { title, body, data } = req.body;

    if (!title || !body) {
      return res.status(400).send({
        error: 'Title and body are required'
      });
    }

    const notification = { title, body, icon: buildIconUrl(req) };
    const response = await firebaseNotification.sendToTopic(topic, notification, data);

    return res.send({
      success: true,
      message: `Notification sent to topic: ${topic}`,
      response
    });
  } catch (error) {
    console.error('Error sending notification to topic:', error);
    return res.status(500).send({
      error: 'Failed to send notification to topic'
    });
  }
};

// Update user's FCM token
exports.updateFCMToken = async (req, res) => {
  try {
    const { fcmToken } = req.body;
    const userId = req.user._id;

    if (!fcmToken) {
      return res.status(400).send({
        error: 'FCM token is required'
      });
    }

    console.log(fcmToken);

    // Validate the FCM token
    // const isValidToken = await firebaseNotification.validateToken(fcmToken);
    // if (!isValidToken) {
    //   return res.status(400).send({
    //     error: 'Invalid FCM token'
    //   });
    // }

    // Update user's FCM token
    await userService.updateUser(userId, {
      fcmToken: fcmToken,
      $addToSet: { fcmTokens: fcmToken }
    });

    return res.send({
      success: true,
      message: 'FCM token updated successfully'
    });
  } catch (error) {
    console.error('Error updating FCM token:', error);
    return res.status(500).send({
      error: 'Failed to update FCM token'
    });
  }
};

// Subscribe user to topic
exports.subscribeToTopic = async (req, res) => {
  try {
    const { topic } = req.body;
    const userId = req.user._id;

    if (!topic) {
      return res.status(400).send({
        error: 'Topic is required'
      });
    }

    const user = await userService.findUserById(userId);
    if (!user || !user.fcmToken) {
      return res.status(400).send({
        error: 'User does not have a valid FCM token'
      });
    }

    const response = await firebaseNotification.subscribeToTopic([user.fcmToken], topic);

    return res.send({
      success: true,
      message: `Successfully subscribed to topic: ${topic}`,
      response
    });
  } catch (error) {
    console.error('Error subscribing to topic:', error);
    return res.status(500).send({
      error: 'Failed to subscribe to topic'
    });
  }
};

// Unsubscribe user from topic
exports.unsubscribeFromTopic = async (req, res) => {
  try {
    const { topic } = req.body;
    const userId = req.user._id;

    if (!topic) {
      return res.status(400).send({
        error: 'Topic is required'
      });
    }

    const user = await userService.findUserById(userId);
    if (!user || !user.fcmToken) {
      return res.status(400).send({
        error: 'User does not have a valid FCM token'
      });
    }

    const response = await firebaseNotification.unsubscribeFromTopic([user.fcmToken], topic);

    return res.send({
      success: true,
      message: `Successfully unsubscribed from topic: ${topic}`,
      response
    });
  } catch (error) {
    console.error('Error unsubscribing from topic:', error);
    return res.status(500).send({
      error: 'Failed to unsubscribe from topic'
    });
  }
}; 