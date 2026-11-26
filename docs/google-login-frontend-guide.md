# Google Login — Frontend Integration Guide

## Overview

The backend exposes `POST /api/login/google` which accepts a Google **ID token**. The frontend is responsible for handling the Google Sign-In UI, obtaining the ID token, and sending it to this endpoint.

---

## Step 1: Google Cloud Console Setup

1. Go to Google Cloud Console > APIs & Credentials
2. Create an OAuth 2.0 Client ID (type: Web application or Android/iOS depending on your platform)
3. Note the **Client ID** — this must match the `GOOGLE_CLIENT_ID` in the backend `.env`
4. For web apps: add your frontend origin to "Authorized JavaScript origins"

---

## Step 2: Trigger Google Sign-In on the Client

### Web (Google Identity Services)

- Load the Google Identity Services library
- Render the Google Sign-In button or trigger the One Tap prompt
- When the user completes sign-in, Google returns a **credential** object containing the ID token

### Android

- Use the Google Sign-In SDK (Credential Manager API on newer versions)
- Request the `id_token` server auth option using your web client ID
- After the user picks their Google account, extract the ID token from the credential

### iOS

- Use the Google Sign-In SDK for iOS
- Configure it with your client ID
- After sign-in, retrieve the ID token from `GIDGoogleUser.idToken.tokenString`

---

## Step 3: Collect Additional Info (First-Time Users)

Before calling the API, the frontend should collect from the user:

| Field      | Required | Description                                      |
|------------|----------|--------------------------------------------------|
| `gender`   | Optional | `0` = Male, `1` = Female, `2` = Other. Defaults to `0` if omitted |
| `birthday` | Optional | Format: `YYYY-MM-DD`. Defaults to `2000-01-01` if omitted |
| `fcmToken` | Optional | Firebase Cloud Messaging token for push notifications |

**Note:** `username`, `email`, and profile photo are extracted automatically from the Google account. The `country` is detected by the backend via IP lookup.

You can show a short registration form after Google Sign-In for gender/birthday, or skip it and let the defaults apply.

---

## Step 4: Call the Backend API

**Endpoint:** `POST /api/login/google`

**Request body (JSON):**

```
{
  "idToken": "<the ID token from Google Sign-In>",
  "gender": 0,
  "birthday": "2000-05-15",
  "fcmToken": "<optional FCM token>"
}
```

**On success (200):**

- The response **header** `token` contains the JWT auth token — store this for all subsequent authenticated requests
- The response **body** contains the user profile:

```
{
  "id": "...",
  "username": "John Doe",
  "email": "john@gmail.com",
  "gender": 0,
  "birthday": "2000/5/15",
  "role": "USER",
  "country": "US",
  "icon": "/images/abc123/1707763200000_John_Doe.jpg",
  "online": false
}
```

**On error:**

| Status | Meaning |
|--------|---------|
| `400`  | Missing `idToken` or Google account has no email |
| `401`  | Invalid or expired Google token — user should sign in again |
| `403`  | Account is blocked |

---

## Step 5: Handle the Response

- **Store the JWT** from the `token` response header (same as regular login)
- **Navigate** to the main app screen
- The endpoint works for both **new and returning users** — no need to differentiate on the frontend. The backend creates the account on first login and simply authenticates on subsequent logins.

---

## Flow Summary

```
User taps "Sign in with Google"
        |
Google Sign-In UI appears
        |
User picks their Google account
        |
Client receives ID token
        |
(Optional) Show gender/birthday form
        |
POST /api/login/google { idToken, gender?, birthday?, fcmToken? }
        |
Backend verifies token, creates or finds user, returns profile + JWT
        |
Store JWT, navigate to app
```
