# Delete Conversation

Permanently deletes all direct messages between you and another user on both sides, including file attachments.

---

## API

`DELETE /api/v1/chat/private/conversation/:otherUserId`

**Access:** Guest+

**Headers:**
| Header | Value |
|---|---|
| Authorization | Bearer `<token>` |

**URL Params:**
| Param | Type | Description |
|---|---|---|
| otherUserId | string | The ID of the other user in the conversation |

---

### Success Response

**Status:** `200`

```json
{
  "msg": "Conversation deleted successfully",
  "deletedCount": 42
}
```

| Field | Type | Description |
|---|---|---|
| msg | string | Confirmation message |
| deletedCount | number | Total messages deleted |

---

### Error Responses

| Status | Body | When |
|---|---|---|
| 400 | `{ "error": "otherUserId is required" }` | Missing param |
| 400 | `{ "error": "Could not delete conversation" }` | Server/DB error |
| 404 | `{ "error": "User not found" }` | otherUserId doesn't exist |

---

## Socket Event

**Event name:** `conversationDeleted`

**Emitted to:** both users (private room + other user's personal room)

**Payload:**

```json
{
  "deletedBy": "6612f...",
  "otherUserId": "6609a..."
}
```

| Field | Type | Description |
|---|---|---|
| deletedBy | string | ID of the user who deleted the conversation |
| otherUserId | string | ID of the other user in the conversation |

---

## What happens on delete

- All messages between the two users are permanently removed from DB
- All file attachments (local + R2) are deleted
- Contact entries are kept, but `last_message`, `lastMessageAt`, and `unread_messages` are reset to null/0
- Both users receive the `conversationDeleted` socket event in real time
