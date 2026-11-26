const admin = require('firebase-admin');

class FirebaseNotificationService {
  constructor() {
    this.initializeFirebase();
  }

  initializeFirebase() {
    // Check if Firebase has already been initialized
    if (admin.apps.length === 0) {
      try {
        // Initialize Firebase Admin SDK
        // You'll need to add your service account key file
        const serviceAccount = require('../../config/firebase-service-account.json');
        
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
        
        console.log('Firebase Admin SDK initialized successfully');
      } catch (error) {
        console.error('Error initializing Firebase Admin SDK:', error);
        // Initialize without credentials for development
        if (process.env.NODE_ENV === 'development') {
          console.log('Initializing Firebase in development mode without credentials');
        }
      }
    }
  }

  // Send notification to a single device
  async sendToDevice(fcmToken, notification, data = {}) {
    try {
      if (!fcmToken) {
        throw new Error('FCM token is required');
      }

      const message = {
        token: fcmToken,
        notification: {
          title: notification.title,
          body: notification.body,
        },
        webpush: notification.icon ? {
          notification: { icon: notification.icon },
        } : undefined,
        data: {
          ...data,
          timestamp: Date.now().toString(),
        },
        android: {
          notification: {
            icon: 'ic_notification',
            color: '#2196F3',
            sound: 'default',
            priority: 'high',
          },
        },
      };

      const response = await admin.messaging().send(message);
      console.log('Successfully sent message:', response);
      return response;
    } catch (error) {
      console.error('Error sending notification to device:', error);
      throw error;
    }
  }

  // Send notification to multiple devices
  async sendToMultipleDevices(fcmTokens, notification, data = {}) {
    try {
      if (!fcmTokens || fcmTokens.length === 0) {
        throw new Error('FCM tokens array is required');
      }

      // Filter out empty or invalid tokens
      const validTokens = fcmTokens.filter(token => token && token.trim() !== '');
      
      if (validTokens.length === 0) {
        throw new Error('No valid FCM tokens provided');
      }

      const message = {
        tokens: validTokens,
        notification: {
          title: notification.title,
          body: notification.body,
        },
        webpush: notification.icon ? {
          notification: { icon: notification.icon },
        } : undefined,
        data: {
          ...data,
          timestamp: Date.now().toString(),
        },
        android: {
          notification: {
            icon: 'ic_notification',
            color: '#2196F3',
            sound: 'default',
            priority: 'high',
          },
        },
      };

      const response = await admin.messaging().sendEachForMulticast(message);
      console.log('Successfully sent message to multiple devices:', response);
      
      // Handle failed tokens (remove invalid ones)
      if (response.failureCount > 0) {
        const failedTokens = [];
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            failedTokens.push(validTokens[idx]);
            console.error('Failed to send to token:', validTokens[idx], resp.error);
          }
        });
        
        return {
          success: response.successCount,
          failure: response.failureCount,
          failedTokens,
        };
      }

      return {
        success: response.successCount,
        failure: response.failureCount,
        failedTokens: [],
      };
    } catch (error) {
      console.error('Error sending notification to multiple devices:', error);
      throw error;
    }
  }

  // Send notification to a topic (for broadcast messages)
  async sendToTopic(topic, notification, data = {}) {
    try {
      if (!topic) {
        throw new Error('Topic is required');
      }

      const message = {
        topic: topic,
        notification: {
          title: notification.title,
          body: notification.body,
        },
        webpush: notification.icon ? {
          notification: { icon: notification.icon },
        } : undefined,
        data: {
          ...data,
          timestamp: Date.now().toString(),
        },
        android: {
          notification: {
            icon: 'ic_notification',
            color: '#2196F3',
            sound: 'default',
            priority: 'high',
          },
        },
      };

      const response = await admin.messaging().send(message);
      console.log('Successfully sent message to topic:', response);
      return response;
    } catch (error) {
      console.error('Error sending notification to topic:', error);
      throw error;
    }
  }

  // Subscribe tokens to a topic
  async subscribeToTopic(fcmTokens, topic) {
    try {
      if (!fcmTokens || fcmTokens.length === 0) {
        throw new Error('FCM tokens array is required');
      }

      if (!topic) {
        throw new Error('Topic is required');
      }

      const validTokens = fcmTokens.filter(token => token && token.trim() !== '');
      
      if (validTokens.length === 0) {
        throw new Error('No valid FCM tokens provided');
      }

      const response = await admin.messaging().subscribeToTopic(validTokens, topic);
      console.log('Successfully subscribed to topic:', response);
      return response;
    } catch (error) {
      console.error('Error subscribing to topic:', error);
      throw error;
    }
  }

  // Unsubscribe tokens from a topic
  async unsubscribeFromTopic(fcmTokens, topic) {
    try {
      if (!fcmTokens || fcmTokens.length === 0) {
        throw new Error('FCM tokens array is required');
      }

      if (!topic) {
        throw new Error('Topic is required');
      }

      const validTokens = fcmTokens.filter(token => token && token.trim() !== '');
      
      if (validTokens.length === 0) {
        throw new Error('No valid FCM tokens provided');
      }

      const response = await admin.messaging().unsubscribeFromTopic(validTokens, topic);
      console.log('Successfully unsubscribed from topic:', response);
      return response;
    } catch (error) {
      console.error('Error unsubscribing from topic:', error);
      throw error;
    }
  }

  // Validate FCM token
  async validateToken(fcmToken) {
    try {
      if (!fcmToken) {
        return false;
      }

      // Try to send a dry run message to validate the token
      const message = {
        token: fcmToken,
        notification: {
          title: 'Test',
          body: 'Test message',
        },
      };

      await admin.messaging().send(message);
      return true;
    } catch (error) {
      console.error('Invalid FCM token:', error);
      return false;
    }
  }
}

module.exports = FirebaseNotificationService; 