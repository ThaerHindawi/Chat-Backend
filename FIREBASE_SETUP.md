# Firebase Push Notifications Setup Guide

## 1. Install Firebase Admin SDK

```bash
npm install firebase-admin
```

## 2. Firebase Project Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing project
3. Go to Project Settings > Service Accounts
4. Click "Generate new private key"
5. Download the JSON file and save it as `config/firebase-service-account.json`

## 3. Firebase Configuration

Create a file `config/firebase-service-account.json` with your Firebase service account credentials:

```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "your-private-key-id",
  "private_key": "-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com",
  "client_id": "your-client-id",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40your-project-id.iam.gserviceaccount.com"
}
```

## 4. React Native Expo App Setup

### Install Firebase SDK in your React Native Expo app:

```bash
npx expo install expo-notifications firebase
```

### Configure Firebase in your React Native app:

```javascript
// firebase.js
import { initializeApp } from 'firebase/app';

const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};

const app = initializeApp(firebaseConfig);
export default app;
```

### Get FCM Token in React Native:

```javascript
// NotificationService.js
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

export async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      alert('Failed to get push token for push notification!');
      return;
    }
    token = (await Notifications.getExpoPushTokenAsync()).data;
    console.log(token);
  } else {
    alert('Must use physical device for Push Notifications');
  }

  return token;
}
```

### Send FCM token during login/register:

```javascript
// Login/Register API calls
import { registerForPushNotificationsAsync } from './NotificationService';

// During login
const login = async (email, password) => {
  const fcmToken = await registerForPushNotificationsAsync();
  
  const response = await fetch('/api/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password,
      fcmToken, // Send FCM token
    }),
  });
  
  return response.json();
};

// During registration
const register = async (userData) => {
  const fcmToken = await registerForPushNotificationsAsync();
  
  const response = await fetch('/api/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...userData,
      fcmToken, // Send FCM token
    }),
  });
  
  return response.json();
};
```

## 5. API Endpoints Available

### Authentication Endpoints (Updated)
- `POST /api/login` - Login with FCM token
- `POST /api/login/guest` - Guest login with FCM token
- `POST /api/users` - Register with FCM token

### Notification Endpoints
- `POST /api/notifications/send-to-user/:userId` - Send to specific user (Admin)
- `POST /api/notifications/send-to-users` - Send to multiple users (Admin)
- `POST /api/notifications/broadcast` - Broadcast to all users (Super Admin)
- `POST /api/notifications/send-to-topic/:topic` - Send to topic (Admin)
- `POST /api/notifications/update-token` - Update FCM token
- `POST /api/notifications/subscribe-topic` - Subscribe to topic
- `POST /api/notifications/unsubscribe-topic` - Unsubscribe from topic

> **Note:** The four notification sending endpoints (`send-to-user`, `send-to-users`, `broadcast`, `send-to-topic`) accept `multipart/form-data` to support an optional icon image upload. See section 6 for details.

## 6. Notification Icon Upload

Notification endpoints that send messages accept an optional `icon` image file via `multipart/form-data`. When provided, the uploaded image is stored on the server and its URL is automatically attached to the notification as the icon shown on the device.

- **Field name:** `icon`
- **Accepted types:** `image/jpeg`, `image/png`, `image/webp`, `image/jpg`, `image/gif`
- **Storage path:** `uploads/notifications/{userId}/{timestamp}_{filename}`
- **Served at:** `/api/v1/notifications/{userId}/{filename}`
- **Optional:** if the `icon` field is omitted, no icon is sent with the notification

### Sending a notification without an icon (JSON):
```json
Content-Type: application/json

{
  "title": "New Message",
  "body": "You have a new message!",
  "data": {
    "type": "message",
    "messageId": "123"
  }
}
```

### Sending a notification with an icon (multipart/form-data):
```
Content-Type: multipart/form-data

title:    New Message
body:     You have a new message!
data:     {"type":"message","messageId":"123"}
icon:     <image file>
```

## 7. Usage Examples

### Send notification to specific user (without icon):
```javascript
POST /api/notifications/send-to-user/USER_ID
Content-Type: application/json

{
  "title": "New Message",
  "body": "You have a new message!",
  "data": {
    "type": "message",
    "messageId": "123"
  }
}
```

### Send notification to specific user (with icon):
```javascript
POST /api/notifications/send-to-user/USER_ID
Content-Type: multipart/form-data

title:  New Message
body:   You have a new message!
data:   {"type":"message","messageId":"123"}
icon:   <image file>
```

### Broadcast to all users (without icon):
```javascript
POST /api/notifications/broadcast
Content-Type: application/json

{
  "title": "App Update",
  "body": "New version available!",
  "data": {
    "type": "update"
  }
}
```

### Broadcast to all users (with icon):
```javascript
POST /api/notifications/broadcast
Content-Type: multipart/form-data

title:  App Update
body:   New version available!
data:   {"type":"update"}
icon:   <image file>
```

### Update FCM token:
```javascript
POST /api/notifications/update-token
Content-Type: application/json

{
  "fcmToken": "new-fcm-token-here"
}
```

## 8. Environment Variables

Add to your `.env` file:
```
NODE_ENV=production
FIREBASE_PROJECT_ID=your-project-id
```

## 9. Security Notes

- Keep your Firebase service account key secure
- Never commit the service account JSON file to version control
- Add `config/firebase-service-account.json` to your `.gitignore`
- Use environment variables for sensitive configuration in production 