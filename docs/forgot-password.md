# Forgot Password

Allows users to reset their password via a 6-character code sent to their email. This is a 3-step flow that does not require authentication.

## Flow

```
1. POST /login/forgot-password       -->  sends reset code to email
2. POST /login/request-reset-password -->  submit code, receive reset token
3. POST /login/reset-new-password     -->  submit token + new password
```

---

## API Endpoints

### Step 1: Request Password Reset

```
POST /api/v1/login/forgot-password
```

**Access:** Public (no auth required)

**Request Body:**

```json
{
  "email": "john@example.com"
}
```

**Success (200):**

```json
{
  "msg": "Please check your email for a message with your code. Your code is 6 numbers long."
}
```

A password reset email with a 6-character code is sent. Any previous codes for this email are deleted first. The code expires after **10 minutes**.

**Errors:**

| Status | Body | Reason |
|--------|------|--------|
| 400 | `{ "error": "this email doesn't exists" }` | No user found with that email |

---

### Step 2: Verify Reset Code

```
POST /api/v1/login/request-reset-password
```

**Access:** Public (no auth required)

**Request Body:**

```json
{
  "code": "a1b2c3"
}
```

**Success (200):**

```json
{
  "resetToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

The `resetToken` is a short-lived JWT. Save it — you'll need it for Step 3. The OTP code is deleted after successful verification.

**Errors:**

| Status | Body | Reason |
|--------|------|--------|
| 400 | `{ "error": "your cade is wrong your code is wrong please try again" }` | Code is invalid or expired |

---

### Step 3: Set New Password

```
POST /api/v1/login/reset-new-password
```

**Access:** Public (no auth required)

**Request Body:**

```json
{
  "resetToken": "eyJhbGciOiJIUzI1NiIs...",
  "newPassword": "mynewpassword",
  "confirmPassword": "mynewpassword"
}
```

**Success (200):**

```json
{
  "success": "You have reset your password"
}
```

**Errors:**

| Status | Body | Reason |
|--------|------|--------|
| 400 | `{ "error": "You must enter the the new password and confirm password an must be equals" }` | Passwords don't match or reset token is invalid/expired |

---

## Frontend Implementation Notes

### Suggested UI Flow

1. **Forgot Password Screen** — email input + "Send Code" button (calls Step 1)
2. **Enter Code Screen** — 6-character code input + "Verify" button (calls Step 2)
3. **New Password Screen** — new password + confirm password + "Reset" button (calls Step 3)
4. **Success** — redirect to login screen

### Error Handling

| Scenario | What to do |
|----------|------------|
| Step 1 returns 400 | Show "Email not found" |
| Step 2 returns 400 | Show "Invalid or expired code. Please request a new one." |
| Step 3 returns 400 | Show "Passwords must match" or "Reset link expired, start over" |
| Code expired (10 min) | User must go back to Step 1 and request a new code |

### Storage

- After Step 2, store the `resetToken` in memory (not localStorage) — it's short-lived and sensitive
- Clear it after Step 3 completes or if the user navigates away
