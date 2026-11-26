# Ban a User

Bans a user account by setting their status to `0`, preventing them from logging in. Optionally deletes their public messages, private messages, and/or profile picture in the same request.

## Endpoint

```
POST /api/v1/users/banned-user
```

**Access:** Admin / Super Admin only

## Request

### Headers

| Header        | Value            |
|---------------|------------------|
| Authorization | Bearer {token}   |
| Content-Type  | application/json |

### Body

| Field                 | Type    | Required | Description                                                    |
|-----------------------|---------|----------|----------------------------------------------------------------|
| userId                | String  | Yes      | The ID of the user to ban                                      |
| deletePublicMessages  | Boolean | No       | If `true`, deletes all the user's room (public) messages and their file attachments. Defaults to `false` |
| deletePrivateMessages | Boolean | No       | If `true`, deletes all the user's direct (private) messages and their file attachments. Defaults to `false` |
| deleteIcon            | Boolean | No       | If `true`, deletes the user's custom profile picture and resets it to the default avatar. Defaults to `false` |

### Example — ban only

```json
{
  "userId": "65e337b4cb62b63327013e2e"
}
```

### Example — ban and clean up everything

```json
{
  "userId": "65e337b4cb62b63327013e2e",
  "deletePublicMessages": true,
  "deletePrivateMessages": true,
  "deleteIcon": true
}
```

## Response

### Success (200)

The `deleted` object reflects exactly which optional actions were performed. Fields that were not requested will be `false`.

```json
{
  "success": "ok",
  "deleted": {
    "publicMessages": true,
    "privateMessages": true,
    "icon": true
  }
}
```

### Errors

**400 — Ban failed**

```json
{
  "error": "error_in_ban_User"
}
```

---

## What is NOT affected

Banning a user (even with all cleanup flags enabled) does **not** delete or modify:

- Email, username, password, role, country, or any other profile field
- Contact list entries or blocked-user relationships
- Confessions posted by the user
- The user record itself — the account remains in the database, only access is revoked (`status: 0`)

---

## Remove a Ban

```
DELETE /api/v1/users/banned-user
```

**Access:** Admin / Super Admin only

### Headers

| Header        | Value            |
|---------------|------------------|
| Authorization | Bearer {token}   |
| Content-Type  | application/json |

### Body

| Field  | Type   | Required | Description                  |
|--------|--------|----------|------------------------------|
| userId | String | Yes      | The ID of the user to unban  |

### Example

```json
{
  "userId": "65e337b4cb62b63327013e2e"
}
```

### Response

**Success (200)**

```json
{
  "success": "ok"
}
```

**400 — Unban failed**

```json
{
  "error": "error_in_remove_ban_User"
}
```

---

## View All Banned Users

```
GET /api/v1/users/banned-users
```

**Access:** Admin / Super Admin only

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Response (200)

Returns an array of banned user objects.

```json
[
  {
    "_id": "65e337b4cb62b63327013e2e",
    "username": "john",
    "role": "USER",
    "gender": "Male",
    "icon": "/assets/img/default.webp",
    "country": "US"
  }
]
```
