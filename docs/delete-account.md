# Delete My Account

Allows any authenticated user to permanently delete their own account and all associated data.

## Endpoint

```
DELETE /api/v1/users/me
```

**Access:** Guest+ (any authenticated user)

## Request

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Body

None.

## Behavior by Role

| Role            | Action      | Details                                                                 |
|-----------------|-------------|-------------------------------------------------------------------------|
| Guest           | Hard delete | User record and all data permanently removed from the database          |
| Registered User | Soft delete | All data wiped, user record kept with `deleted: true`, icon reset to default |

### What Gets Deleted

- Room messages (ChatRoom) and their uploaded files (local + R2)
- Direct messages (DirectChat) and their uploaded files (local + R2)
- Confessions and confession photos
- Call permissions
- Contacts (Contact collection entries)
- Blocked-user relationships (both directions)
- User upload directory (`uploads/files/{userId}`)

## Response

### Success (200)

```json
{
  "message": "Your account has been deleted successfully."
}
```

### Errors

**500 — Server error**

```json
{
  "error": "Could not delete your account"
}
```

---

# Deleted Account — Login Behavior

After a registered user's account is soft-deleted, any attempt to log in with those credentials returns a **403**.

## POST /api/v1/login

**403 — Account deleted**

```json
{
  "error": "this account has been deleted"
}
```

## POST /api/v1/login/google

**403 — Account deleted**

```json
{
  "error": "this account has been deleted"
}
```
