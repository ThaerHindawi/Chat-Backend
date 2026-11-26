# Report a Message

Allows any logged-in user to report a message in a chat room or direct conversation.

## Endpoint

```
POST /api/chat/reports/message
```

**Access:** Guest+ (any authenticated user)

## Request

### Headers

| Header        | Value            |
|---------------|------------------|
| Authorization | Bearer {token}   |
| Content-Type  | application/json |

### Body

| Field       | Type   | Required | Description                                      |
|-------------|--------|----------|--------------------------------------------------|
| messageId   | String | Yes      | The ID of the message being reported              |
| messageType | String | Yes      | `"ChatRoom"` for room messages, `"DirectChat"` for private messages |
| description | String | Yes      | Reason for reporting                              |

### Example

```json
{
  "messageId": "665f1a2b3c4d5e6f7a8b9c0d",
  "messageType": "ChatRoom",
  "description": "Inappropriate content"
}
```

## Response

### Success (200)

```json
{
  "success": "Message reported"
}
```

### Errors

**400 — Missing fields**

```json
{
  "error": "messageId, messageType, and description are required"
}
```

**400 — Invalid messageType**

```json
{
  "error": "messageType must be 'DirectChat' or 'ChatRoom'"
}
```

**404 — Message not found**

```json
{
  "error": "Message not found"
}
```

**400 — General error**

```json
{
  "error": "Could not report message"
}
```
