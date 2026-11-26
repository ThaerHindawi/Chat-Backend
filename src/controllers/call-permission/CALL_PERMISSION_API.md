# Call Permission API

Base URL: `/api/v1/call-permissions`

All endpoints require **authentication** and are accessible by **guest** role and above. Blocked users cannot interact with each other.

---

## 1. Send a Call Permission Request

**`POST /request`**

Sends a request to another user asking for permission to call them.

**Request Body:**

| Field      | Type   | Required | Description                        |
| ---------- | ------ | -------- | ---------------------------------- |
| `targetId` | string | Yes      | The ID of the user you want to call |

**Success Response (201):**

```json
{
  "message": "Request sent successfully",
  "permission": {
    "id": "permissionId",
    "status": "pending",
    "target": {
      "id": "userId",
      "username": "john",
      "icon": "icon_url"
    }
  }
}
```

**Error Responses:**

| Status | Reason                                          |
| ------ | ----------------------------------------------- |
| 400    | `targetId` is missing or you sent it to yourself |
| 403    | One of the users has blocked the other           |
| 404    | Target user not found                            |
| 409    | A request already exists between these users     |

**Socket Event Emitted:** `callPermissionRequest` sent to the target user, containing `permissionId` and requester info (`id`, `username`, `icon`).

---

## 2. Accept a Call Permission Request

**`POST /accept`**

Accepts an incoming call permission request. Only the **target** (the person who received the request) can accept it.

**Request Body:**

| Field          | Type   | Required | Description                     |
| -------------- | ------ | -------- | ------------------------------- |
| `permissionId` | string | Yes      | The ID of the permission request |

**Success Response (200):**

```json
{
  "message": "Request accepted",
  "permission": {
    "id": "permissionId",
    "status": "accepted",
    "requester": { ... },
    "target": { ... },
    "acceptedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Reason                                            |
| ------ | ------------------------------------------------- |
| 400    | `permissionId` missing, not found, or not pending |
| 403    | You are not authorized to accept this request      |

**Socket Event Emitted:** `callPermissionAccepted` sent to the original requester, containing `permissionId` and acceptedBy info (`id`, `username`, `icon`).

---

## 3. Reject a Call Permission Request

**`POST /reject`**

Rejects an incoming call permission request. Only the **target** can reject it.

**Request Body:**

| Field          | Type   | Required | Description                     |
| -------------- | ------ | -------- | ------------------------------- |
| `permissionId` | string | Yes      | The ID of the permission request |

**Success Response (200):**

```json
{
  "message": "Request rejected",
  "success": true
}
```

**Error Responses:**

| Status | Reason                                       |
| ------ | -------------------------------------------- |
| 400    | `permissionId` is missing                    |
| 403    | You are not authorized to reject this request |

**Socket Event Emitted:** `callPermissionRejected` sent to the original requester, containing `permissionId` and rejectedBy info (`id`, `username`).

---

## 4. Revoke Call Permission

**`DELETE /:userId`**

Removes an existing call permission between you and another user. Either side can revoke.

**URL Parameters:**

| Field    | Type   | Required | Description                                  |
| -------- | ------ | -------- | -------------------------------------------- |
| `userId` | string | Yes      | The ID of the user to revoke permission with |

**Success Response (200):**

```json
{
  "message": "Permission revoked",
  "success": true
}
```

**Error Responses:**

| Status | Reason                                       |
| ------ | -------------------------------------------- |
| 400    | `userId` is missing                          |
| 404    | No permission found between the two users    |

**Socket Event Emitted:** `callPermissionRevoked` sent to the other user, containing revokedBy info (`id`, `username`).

---

## 5. Get Pending Requests

**`GET /pending`**

Returns all pending call permission requests — both sent and received by the current user.

**Request:** No body or query params needed.

**Success Response (200):**

```json
{
  "received": [
    {
      "id": "permissionId",
      "requester": { "id": "...", "username": "...", "icon": "..." },
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "sent": [
    {
      "id": "permissionId",
      "target": { "id": "...", "username": "...", "icon": "..." },
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

---

## 6. Get Connected Users

**`GET /connected`**

Returns the list of users you have an accepted call permission with (users you can call).

**Query Parameters:**

| Field   | Type   | Required | Default | Description                 |
| ------- | ------ | -------- | ------- | --------------------------- |
| `limit` | number | No       | 50      | Max number of users to return |
| `skip`  | number | No       | 0       | Number of users to skip (for pagination) |

**Success Response (200):**

```json
{
  "users": [ { ... }, { ... } ],
  "total": 25,
  "limit": 50,
  "skip": 0
}
```

---

## 7. Get Permission Status with a User

**`GET /status/:userId`**

Checks the current call permission status between you and a specific user. Useful for showing the correct UI button (send request / pending / connected / re-request).

**URL Parameters:**

| Field    | Type   | Required | Description          |
| -------- | ------ | -------- | -------------------- |
| `userId` | string | Yes      | The other user's ID  |

**Success Response (200) — No permission exists:**

```json
{
  "hasPermission": false,
  "status": null,
  "canSendRequest": true
}
```

**Success Response (200) — Permission exists:**

```json
{
  "hasPermission": true,
  "status": "accepted",
  "permissionId": "permissionId",
  "canSendRequest": false,
  "isRequester": true
}
```

| Field            | Type    | Description                                                    |
| ---------------- | ------- | -------------------------------------------------------------- |
| `hasPermission`  | boolean | `true` if status is `accepted` (you can call this user)        |
| `status`         | string  | `"pending"`, `"accepted"`, or `"rejected"` (or `null`)        |
| `permissionId`   | string  | The permission record ID (if exists)                           |
| `canSendRequest` | boolean | `true` if no permission exists or previous request was rejected |
| `isRequester`    | boolean | `true` if you are the one who sent the original request        |

---

## Socket Events Summary

| Event                      | Sent To           | When                   | Payload                                        |
| -------------------------- | ----------------- | ---------------------- | ---------------------------------------------- |
| `callPermissionRequest`    | Target user       | New request sent       | `permissionId`, `requester { id, username, icon }` |
| `callPermissionAccepted`   | Original requester | Request accepted      | `permissionId`, `acceptedBy { id, username, icon }` |
| `callPermissionRejected`   | Original requester | Request rejected      | `permissionId`, `rejectedBy { id, username }`      |
| `callPermissionRevoked`    | The other user     | Permission revoked    | `revokedBy { id, username }`                       |
