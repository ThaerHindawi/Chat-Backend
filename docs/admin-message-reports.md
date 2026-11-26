# Admin — Message Reports

Endpoints for admins to view, dismiss, or resolve message reports.

---

## Get Message Reports

Returns all pending message reports, newest first.

### Endpoint

```
GET /api/chat/reports/messages
```

**Access:** Admin only

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Response (200)

```json
[
  {
    "_id": "66a1b2c3d4e5f6a7b8c9d0e1",
    "reporter": {
      "_id": "660a1b2c3d4e5f6a7b8c9d01",
      "username": "john"
    },
    "against": {
      "_id": "660a1b2c3d4e5f6a7b8c9d02",
      "username": "spammer"
    },
    "reportType": "message",
    "messageId": {
      "_id": "665f1a2b3c4d5e6f7a8b9c0d",
      "body": "some inappropriate text or file URL",
      "text": "",
      "attachmentType": null,
      "createdAt": "2026-02-14T10:30:00.000Z",
      "sender": "660a1b2c3d4e5f6a7b8c9d02"
    },
    "messageType": "ChatRoom",
    "roomId": "6612a3b4c5d6e7f8a9b0c1d2",
    "status": "pending",
    "description": "Inappropriate content",
    "createdAt": "2026-02-14T11:00:00.000Z"
  }
]
```

---

## Dismiss a Report

Marks a report as dismissed (invalid/no action needed). The message stays.

### Endpoint

```
PATCH /api/chat/reports/:reportId/dismiss
```

**Access:** Admin only

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Parameters

| Param    | Type   | Description            |
|----------|--------|------------------------|
| reportId | String | The ID of the report   |

### Response

**Success (200)**

```json
{
  "success": "Report dismissed"
}
```

**404 — Report not found**

```json
{
  "error": "Report not found"
}
```

---

## Resolve a Report

Deletes the reported message and removes the report.

### Endpoint

```
POST /api/chat/reports/:reportId/resolve
```

**Access:** Admin only

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Parameters

| Param    | Type   | Description            |
|----------|--------|------------------------|
| reportId | String | The ID of the report   |

### Response

**Success (200)**

```json
{
  "success": "Message deleted and report resolved"
}
```

**404 — Report not found**

```json
{
  "error": "Report not found"
}
```

**400 — Not a message report**

```json
{
  "error": "This report does not have an associated message"
}
```
