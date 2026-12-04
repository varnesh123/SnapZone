# SnapZone

SnapZone is a creative image upload, preview and gallery management platform.
It is developed as two independent parts by two teammates:

- **Frontend** (`feature/frontend` branch): HTML5, CSS3, vanilla JavaScript,
  Editorial Darkroom aesthetic.
- **Backend** (`feature/backend` branch): Python, FastAPI, SQLite, SQLAlchemy,
  Pillow.

The two parts integrate through a documented REST API contract
(`docs/API_CONTRACT.md`). The backend must be running for the frontend to
communicate with it in real-backend mode.

---

## Repository Structure

```
/SnapZone
├── Blueprint.md              # Project vision and requirements
├── README.md                 # This file
├── docs/
│   └── API_CONTRACT.md       # Backend API integration contract
├── frontend/                 # Phase 1 - Frontend (complete)
│   ├── index.html
│   ├── css/
│   │   ├── style.css
│   │   ├── components.css
│   │   └── responsive.css
│   ├── js/
│   │   ├── api.js            # API layer (mock + real backend modes)
│   │   ├── upload.js         # FileReader previews, validation, upload
│   │   ├── gallery.js        # Gallery rendering, search, sorting
│   │   ├── viewer.js         # Image viewer interactions
│   │   └── app.js            # Initialization, UI coordination
│   └── assets/
│       └── images/           # Bundled sample images
└── backend/                  # Phase 2 - Backend (complete)
    ├── app/
    │   ├── main.py           # FastAPI app, CORS, health, startup
    │   ├── config.py         # Pydantic settings from .env
    │   ├── database.py       # SQLAlchemy engine, session, tables
    │   ├── models.py         # Image SQLAlchemy model
    │   ├── schemas.py        # Pydantic request/response schemas
    │   ├── routes/
    │   │   └── images.py     # Upload, gallery, details, file, delete
    │   └── services/
    │       └── image_service.py  # Pillow validation, file storage, DB ops
    ├── storage/uploads/      # Image file storage (created at runtime)
    ├── tests/
    │   ├── conftest.py       # Isolated temp DB + storage fixtures
    │   ├── test_health.py
    │   ├── test_upload.py
    │   ├── test_gallery.py
    │   └── test_delete.py
    ├── .env.example
    ├── .gitignore
    └── requirements.txt
```

---

## Technology Stack

**Frontend:**
- HTML5, CSS3 (CSS Grid, Flexbox, CSS variables)
- Vanilla JavaScript
- JavaScript FileReader API (local image previews)
- Fetch API (backend communication)

**Backend:**
- Python 3.12+
- FastAPI
- Uvicorn
- SQLite + SQLAlchemy
- Pillow (image validation)
- Pydantic
- python-multipart
- pytest + httpx (testing)

---

## Prerequisites (macOS)

- Python 3.12 or later
- A modern web browser
- `pip` and `venv` (included with Python)

---

## Backend Installation

### 1. Navigate to the backend directory

```bash
cd backend
```

### 2. Create and activate a virtual environment

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment (optional)

```bash
cp .env.example .env
```

Key settings in `.env`:
- `BACKEND_CORS_ORIGINS=http://localhost:8766` — frontend dev server origin
- `DATABASE_URL=sqlite:///./snapzone.db` — SQLite database path
- `STORAGE_DIR=./storage/uploads` — uploaded image storage directory
- `MAX_FILE_SIZE=10485760` — 10 MB max per image

### 5. Run the backend server

```bash
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://127.0.0.1:8000`.

### 6. Swagger documentation

Interactive API documentation:

```
http://127.0.0.1:8000/docs
```

Alternative ReDoc documentation:

```
http://127.0.0.1:8000/redoc
```

---

## Frontend Execution

The frontend is static HTML/CSS/JS — no build step required.

```bash
cd frontend
python3 -m http.server 8766
```

Open `http://localhost:8766` in a browser.

### Mock mode vs real backend mode

The frontend has a configurable API layer in `frontend/js/api.js`:

```js
const CONFIG = {
  mock: true,      // true = IndexedDB mock (no backend needed)
  mock: false,     // false = real FastAPI backend
  baseURL: "http://localhost:8000",
  ...
};
```

- **Mock mode (default):** The frontend works independently using an
  IndexedDB-backed mock API. Bundled sample images seed the gallery.
  No backend required.
- **Real backend mode:** Set `mock: false` and point `baseURL` at the
  running FastAPI backend (port 8000). The frontend communicates with
  the real backend via `api.js` — no structural changes required.

**The backend must remain running while the frontend communicates with it
in real-backend mode.**

---

## How to Start the Complete Application

### Terminal 1 — Backend

```bash
cd /Users/varun/SnapZone/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Terminal 2 — Frontend

```bash
cd /Users/varun/SnapZone/frontend
python3 -m http.server 8766
```

### Browser

Open `http://localhost:8766`.

In `frontend/js/api.js`, set `mock: false` to use the real backend.
With `mock: true` (default), the frontend runs independently using its
mock API.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check with DB/storage status |
| POST | `/api/images` | Upload a single image (multipart, field `file`) |
| GET | `/api/images` | Gallery list with `sort=newest\|oldest` |
| GET | `/api/images/{id}` | Image metadata |
| GET | `/api/images/{id}/file` | Serve the actual image file |
| DELETE | `/api/images/{id}` | Delete image file and metadata |

Full contract: `docs/API_CONTRACT.md`.

---

## Image Validation Rules

- Allowed formats: JPEG, PNG, WebP (verified by Pillow content inspection)
- Maximum file size: 10 MB per image
- Maximum dimensions: 10,000 × 10,000 pixels
- Empty and corrupted images are rejected
- Stored filenames are server-generated UUIDs
- Original filenames are preserved as metadata only

---

## Storage Architecture

- **Metadata:** Stored in SQLite (`snapzone.db` by default)
- **Image files:** Stored separately in the uploads directory
  (`storage/uploads/` by default)
- No binary image contents are stored inside SQLite

---

## Testing

### Backend tests

From the `backend` directory with the virtual environment activated:

```bash
python -m pytest tests/ -v
```

Tests use an isolated temporary SQLite database and temporary storage
directory — they never touch the development database or uploaded files.

### Frontend testing

The frontend can be tested by opening `index.html` in a browser and
exercising the upload, gallery, viewer, and delete workflows manually.

---

## Git Collaboration

- `main` — shared baseline (Blueprint.md only)
- `feature/frontend` — frontend work (Phase 1, complete)
- `feature/backend` — backend work (Phase 2, complete)
- `feature/integration` — integrated application (this branch)

Preserve all feature branches. Integrate through pull requests. Do not
force-push or rewrite shared history.
