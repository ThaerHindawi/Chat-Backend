# Backup & Restore

Endpoints for creating, listing, downloading, restoring, and deleting server backups. All endpoints are restricted to **Super Admin** only.

A backup is a `.zip` archive containing the full MongoDB database dump and the `uploads/` folder.

---

## Create Backup

Creates a new backup of the database and all uploaded files.

### Endpoint

```
POST /api/v1/backup
```

**Access:** Super Admin only

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Body

None.

### Response

**Success (200)**

```json
{
  "success": true,
  "message": "Backup created successfully",
  "backup": {
    "fileName": "backup_2026-02-28T12-00-00.zip",
    "size": 5242880,
    "sizeFormatted": "5 MB"
  }
}
```

**500 — Creation failed**

```json
{
  "error": "Failed to create backup",
  "details": "..."
}
```

---

## List Backups

Returns all backup files currently stored on the server.

### Endpoint

```
GET /api/v1/backup
```

**Access:** Super Admin only

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Body

None.

### Response

**Success (200)**

```json
{
  "total": 2,
  "backups": [
    {
      "fileName": "backup_2026-02-28T12-00-00.zip",
      "size": 5242880,
      "sizeFormatted": "5 MB",
      "createdAt": "2026-02-28T12:00:00.000Z"
    },
    {
      "fileName": "backup_2026-02-27T08-00-00.zip",
      "size": 4194304,
      "sizeFormatted": "4 MB",
      "createdAt": "2026-02-27T08:00:00.000Z"
    }
  ]
}
```

**500 — Listing failed**

```json
{
  "error": "Failed to list backups",
  "details": "..."
}
```

---

## Download Backup

Downloads a specific backup file as a `.zip` archive.

### Endpoint

```
GET /api/v1/backup/download/:fileName
```

**Access:** Super Admin only

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Parameters

| Param    | Type   | Description                        |
|----------|--------|------------------------------------|
| fileName | String | The backup file name (must end in `.zip`) |

### Response

**Success (200)** — Returns the `.zip` file as a download.

**400 — Invalid file name**

```json
{
  "error": "Invalid backup file name"
}
```

**404 — File not found**

```json
{
  "error": "Backup file not found"
}
```

**500 — Download failed**

```json
{
  "error": "Failed to download backup",
  "details": "..."
}
```

---

## Restore from Existing Backup

Restores the database and uploads folder from a backup file already stored on the server.

### Endpoint

```
POST /api/v1/backup/restore/:fileName
```

**Access:** Super Admin only

> **Warning:** This will overwrite the current database and uploads folder with the contents of the backup. This action cannot be undone.

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Parameters

| Param    | Type   | Description                        |
|----------|--------|------------------------------------|
| fileName | String | The backup file name (must end in `.zip`) |

### Body

None.

### Response

**Success (200)**

```json
{
  "success": true,
  "message": "Backup restored successfully",
  "results": {
    "database": { "success": true, "message": "Database restored successfully" },
    "uploads": { "success": true, "message": "Uploads folder restored successfully" }
  }
}
```

**400 — Invalid file name**

```json
{
  "error": "Invalid backup file name"
}
```

**404 — File not found**

```json
{
  "error": "Backup file not found"
}
```

**500 — Restore failed**

```json
{
  "error": "Failed to restore backup",
  "details": "..."
}
```

---

## Upload and Restore

Uploads a `.zip` backup file from your machine and immediately restores from it.

### Endpoint

```
POST /api/v1/backup/upload-restore
```

**Access:** Super Admin only

> **Warning:** This will overwrite the current database and uploads folder with the contents of the uploaded backup. This action cannot be undone.

### Headers

| Header        | Value               |
|---------------|---------------------|
| Authorization | Bearer {token}      |
| Content-Type  | multipart/form-data |

### Body (multipart/form-data)

| Field  | Type | Required | Description                        |
|--------|------|----------|------------------------------------|
| backup | File | Yes      | The `.zip` backup file to restore from |

### Response

**Success (200)**

```json
{
  "success": true,
  "message": "Backup uploaded and restored successfully",
  "results": {
    "database": { "success": true, "message": "Database restored successfully" },
    "uploads": { "success": true, "message": "Uploads folder restored successfully" }
  }
}
```

**400 — No file uploaded**

```json
{
  "error": "No backup file uploaded"
}
```

**400 — Wrong file format**

```json
{
  "error": "Invalid file format. Please upload a .zip backup file"
}
```

**500 — Restore failed**

```json
{
  "error": "Failed to restore from uploaded backup",
  "details": "..."
}
```

---

## Delete Backup

Permanently deletes a backup file from the server.

### Endpoint

```
DELETE /api/v1/backup/:fileName
```

**Access:** Super Admin only

### Headers

| Header        | Value          |
|---------------|----------------|
| Authorization | Bearer {token} |

### Parameters

| Param    | Type   | Description                        |
|----------|--------|------------------------------------|
| fileName | String | The backup file name (must end in `.zip`) |

### Response

**Success (200)**

```json
{
  "success": true,
  "message": "Backup deleted successfully"
}
```

**400 — Invalid file name**

```json
{
  "error": "Invalid backup file name"
}
```

**500 — Deletion failed**

```json
{
  "error": "Failed to delete backup",
  "details": "..."
}
```
