# Email Verification

Users who register with email/password must verify their email before accessing chat features. Google login users are auto-verified. Guest users skip verification entirely.

## Overview

| Login Method | emailVerified | Verification Required |
|--------------|---------------|----------------------|
| Email/Password (POST /users) | `false` | Yes — verification email sent on registration |
| Google (POST /login/google) | `true` | No — Google already verified the email |
| Guest (POST /login/guest) | `true` | No — guests have no email |

Unverified users receive `emailVerified: false` in login/me responses and get **403** on protected routes (chat, contacts, confessions, etc.). Read-only routes (GET /me, GET /contact/list, GET /user/:id) still work.

---

## Flow

```
1. User registers  -->  receives emailVerified: false + verification email
2. User calls POST /login/verify-email with the 6-character code
3. On success  -->  emailVerified becomes true, all features unlocked
```

If the code expires (10 minutes) or the email wasn't received, use the resend endpoint.

---

## API Endpoints

### 1. Register (existing endpoint)

```
POST /api/v1/users
```

**Request Body:**

```json
{
  "username": "john",
  "email": "john@example.com",
  "password": "mypassword",
  "gender": 0,
  "birthday": "2000-01-15",
  "country": "US"
}
```

**Response (200):**

```json
{
  "id": "abc123",
  "username": "john",
  "email": "john@example.com",
  "gender": 0,
  "birthday": "2000/1/15",
  "role": "USER",
  "country": "US",
  "icon": "/assets/img/default.webp",
  "emailVerified": false
}
```

A verification email with a 6-character code is sent automatically. The token is returned in the `token` response header.

---

### 2. Verify Email

```
POST /api/v1/login/verify-email
```

**Access:** Authenticated (any user with a token)

**Headers:**

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

**Request Body:**

```json
{
  "code": "a1b2c3"
}
```

**Success (200):**

```json
{
  "success": true
}
```

**Errors:**

| Status | Body | Reason |
|--------|------|--------|
| 400 | `{ "error": "code is required" }` | No code in request body |
| 400 | `{ "error": "invalid or expired code" }` | Code not found (wrong or expired after 10 min) |
| 400 | `{ "error": "code does not match your email" }` | OTP was generated for a different email |
| 500 | `{ "error": "verification failed" }` | Server error |

---

### 3. Resend Verification Email

```
POST /api/v1/login/resend-verification
```

**Access:** Authenticated (any user with a token)

**Headers:**

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

**Request Body:** None

**Success (200):**

```json
{
  "msg": "Verification email sent"
}
```

Old OTP codes for this email are deleted before generating a new one.

**Errors:**

| Status | Body | Reason |
|--------|------|--------|
| 400 | `{ "error": "no email on this account" }` | Guest account (no email) |
| 400 | `{ "error": "email already verified" }` | User is already verified |
| 500 | `{ "error": "failed to send verification email" }` | Server/Plunk error |

---

### 4. Check Verification Status

```
GET /api/v1/users/me
```

**Headers:**

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

**Response (200):**

```json
{
  "id": "abc123",
  "username": "john",
  "email": "john@example.com",
  "icon": "/assets/img/default.webp",
  "country": "US",
  "gender": 0,
  "birthday": "2000-01-15",
  "role": "USER",
  "online": false,
  "description": null,
  "emailVerified": false
}
```

Use `emailVerified` to decide whether to show a verification prompt in the UI.

---

## Protected Route Behavior

When an unverified USER tries to access a protected route:

**403:**

```json
{
  "error": "email_not_verified"
}
```

The frontend should catch this error and redirect to a verification screen.

---

## OTP Expiry

Codes auto-expire after **10 minutes** (MongoDB TTL). After expiry, the user must request a new code via the resend endpoint.
