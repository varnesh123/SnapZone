# SnapZone API Contract

This document describes the REST API implemented by the SnapZone backend
(FastAPI). It is the integration contract between the backend and the
frontend (`frontend/js/api.js`).

Base URL (development): `http://localhost:8000`

---

## Endpoints

### GET /api/health

Health check. Indicates whether the API and its dependencies are running.

**Request:** None

**Response (200):**
```json
{
  "status": "ok",
  "service": "SnapZone",
  "database": "ok",
  "storage": "ok"
}
```

- `status`: `"ok"` when both database and storage are healthy, otherwise `"degraded"`.
- `database`: `"ok"` or an error message.
- `storage`: `"ok"` or an error message.

---

### POST /api/images

Upload a single image file. The frontend uploads one file per request using
`multipart/form-data` with the field name `file`.

**Request:**
- `Content-Type: multipart/form-data`
- Field `file`: the image file (JPEG, PNG, or WebP). Max 10 MB.

**Response (201 Created):**
```json
{
  "id": 1,
  "original_name": "photo.jpg",
  "stored_name": "a4e5ee415d604724a6e26dc80d91889d.jpg",
  "mime_type": "image/jpeg",
  "file_size": 1149,
  "width": 200,
  "height": 150,
  "created_at": "2026-12-04T14:48:27.566664",
  "preview": "http://localhost:8000/api/images/1/file"
}
```

- `id`: server-assigned integer primary key.
- `original_name`: the client-provided filename (metadata only, not trusted).
- `stored_name`: server-generated unique filename.
- `mime_type`: verified MIME type from Pillow content inspection.
- `file_size`: size in bytes.
- `width` / `height`: image dimensions in pixels.
- `created_at`: ISO 8601 timestamp.
- `preview`: absolute URL usable directly in an `` `` tag. Points at
  `GET /api/images/{id}/file`.

**Error responses:**
- `400 Bad Request`: invalid file, unsupported format, corrupted image,
  empty file, oversized file, or dimensions exceeded. Body:
  `{"detail": "<error message>"}`.
- `422 Unprocessable Entity`: missing `file` field.

---

### GET /api/images

List all uploaded images with metadata.

**Request:**
- Query `sort`: `"newest"` (default) or `"oldest"`.

**Response (200):**
```json
{
  "images": [
    {
      "id": 1,
      "original_name": "photo.jpg",
      "stored_name": "a4e5ee415d604724a6e26dc80d91889d.jpg",
      "mime_type": "image/jpeg",
      "file_size": 1149,
      "width": 200,
      "height": 150,
      "created_at": "2026-12-04T14:48:27.566664",
      "preview": "http://localhost:8000/api/images/1/file"
    }
  ],
  "total": 1
}
```

---

### GET /api/images/{id}

Return metadata for a single image.

**Response (200):** Same object as a single entry in the gallery list.

**Error responses:**
- `404 Not Found`: image ID does not exist. Body: `{"detail": "Image not found."}`

---

### GET /api/images/{id}/file

Serve the actual image file with the correct media type.

**Response (200):** Raw image bytes with `Content-Type` set to the stored
MIME type (e.g. `image/jpeg`). Includes `Content-Disposition: inline`.

**Error responses:**
- `404 Not Found`: image ID not in database, or physical file missing on disk.

---

### DELETE /api/images/{id}

Delete an image: removes the physical file and the database record.

**Response (200):**
```json
{
  "id": 1,
  "deleted": true
}
```

**Error responses:**
- `404 Not Found`: image ID does not exist. Body: `{"detail": "Image not found."}`

---

## Integration Notes for the Frontend

The frontend (`frontend/js/api.js`) calls these endpoints:

| Frontend method | Endpoint | Request | Expected response |
|-----------------|----------|---------|-------------------|
| `realHealth()` | `GET /api/health` | none | JSON `{ status, ... }` |
| `realUpload(file)` | `POST /api/images` | `FormData` field `file` | JSON image object (201) |
| `realList()` | `GET /api/images` | none | JSON array of image objects |
| `realGet(id)` | `GET /api/images/{id}` | none | JSON image object |
| `realGetFile(id)` | `GET /api/images/{id}/file` | none | Image binary |
| `realDelete(id)` | `DELETE /api/images/{id}` | none | JSON `{ id, deleted: true }` |

The frontend expects each image object to include a `preview` field
containing an absolute URL that works directly as an image source.

---

## Image Validation Rules

- Allowed formats: JPEG, PNG, WebP (verified by Pillow content inspection,
  not client MIME type or extension).
- Maximum file size: 10 MB per image.
- Maximum dimensions: 10,000 x 10,000 pixels.
- Empty files are rejected.
- Corrupted images are rejected.
- Stored filenames are server-generated UUIDs (original names preserved as
  metadata only).
- Path traversal and double extensions are prevented.

---

## CORS

Allowed origins (configurable via `BACKEND_CORS_ORIGINS`):
- `http://localhost:8766` (frontend development server)

Credentials are enabled; no wildcard origins are used.
